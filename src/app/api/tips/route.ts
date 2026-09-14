import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase, getViewer } from "@/lib/supabase-server";
import { moderateTip } from "@/lib/moderation";
import { CATEGORIES, type Category, type TipStatus } from "@/types/database";

const STATUSES: readonly TipStatus[] = [
  "pending",
  "approved",
  "rejected",
  "removed",
];

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

function isStatus(value: string): value is TipStatus {
  return (STATUSES as readonly string[]).includes(value);
}

// GET /api/tips            -> list all tips, newest first
// GET /api/tips?category=X -> filter by category
// GET /api/tips?status=X   -> filter by moderation status (pending/approved/rejected)
export async function GET(request: NextRequest) {
  let supabase;
  try {
    supabase = await getServerSupabase();
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  const category = request.nextUrl.searchParams.get("category");
  const status = request.nextUrl.searchParams.get("status");

  // Embed the author profile so the feed can show attribution and
  // reputation without an extra request per tip.
  let query = supabase
    .from("tips")
    .select("*, author:profiles(id, name, approved_count, karma)")
    .order("created_at", { ascending: false });

  if (category) {
    if (!isCategory(category)) {
      return NextResponse.json({ error: `Invalid category: ${category}` }, { status: 400 });
    }
    query = query.eq("category", category);
  }

  if (status) {
    if (!isStatus(status)) {
      return NextResponse.json({ error: `Invalid status: ${status}` }, { status: 400 });
    }
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tips: data });
}

// POST /api/tips -> create a tip, then run AI moderation on it
// body: { title, content, category, location?, submitted_by? }
// returns: { tip, moderation, moderation_error? }
export async function POST(request: NextRequest) {
  const viewer = await getViewer();
  if (!viewer) {
    return NextResponse.json(
      { error: "Sign in to post a tip." },
      { status: 401 },
    );
  }

  let supabase;
  try {
    supabase = await getServerSupabase();
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  const body = await request.json().catch(() => null);

  if (!body || !body.title || !body.content || !body.category) {
    return NextResponse.json(
      { error: "title, content, and category are required" },
      { status: 400 },
    );
  }

  const {
    title,
    content,
    category,
    location,
    media_url,
    media_type,
  } = body;

  if (!isCategory(category)) {
    return NextResponse.json({ error: `Invalid category: ${category}` }, { status: 400 });
  }

  if (media_type && media_type !== "image" && media_type !== "video") {
    return NextResponse.json(
      { error: `Invalid media_type: ${media_type}` },
      { status: 400 },
    );
  }

  // The signed-in profile is the author. The RLS policy "tips insert own"
  // also requires submitted_by = current_profile_id(), so a forged value in
  // the request body would be rejected by Postgres regardless.
  const authorId = viewer.profileId;

  const { data: tip, error } = await supabase
    .from("tips")
    .insert({
      title,
      content,
      category,
      location: location ?? null,
      submitted_by: authorId,
      media_url: media_url ?? null,
      media_type: media_url ? (media_type ?? "image") : null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // ── AI moderation ──
  // Deliberately best-effort: the tip is already saved, so a Gemini outage,
  // an exhausted free-tier quota, or a missing key must not fail the request.
  // The tip just stays "pending" with no moderation row for a human to handle.
  let moderation = null;
  let moderationError: string | undefined;

  try {
    const { data: existing } = await supabase
      .from("tips")
      .select("id, title, content, location")
      .eq("category", category)
      .neq("id", tip.id)
      .order("created_at", { ascending: false })
      .limit(25);

    const verdict = await moderateTip(tip, existing ?? []);

    const { data: saved, error: moderationInsertError } = await supabase
      .from("moderation")
      .insert({ tip_id: tip.id, ...verdict })
      .select()
      .single();

    if (moderationInsertError) throw new Error(moderationInsertError.message);
    moderation = saved;
  } catch (err) {
    moderationError = (err as Error).message;
    console.warn(`[moderation] skipped for tip ${tip.id}: ${moderationError}`);
  }

  return NextResponse.json({ tip, moderation, moderation_error: moderationError }, { status: 201 });
}
