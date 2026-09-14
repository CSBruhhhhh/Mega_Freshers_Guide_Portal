import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase, getViewer } from "@/lib/supabase-server";
import type { Moderation, Tip, TipStatus } from "@/types/database";

const STATUSES: readonly TipStatus[] = ["pending", "approved", "rejected"];

export type ModerationQueueItem = {
  tip: Tip;
  moderation: Moderation | null;
};

// PostgREST returns an embedded one-to-one as an object, but falls back to an
// array shape in some versions — normalise both to `Moderation | null`.
function firstModeration(value: unknown): Moderation | null {
  if (Array.isArray(value)) return (value[0] as Moderation) ?? null;
  return (value as Moderation) ?? null;
}

// GET /api/moderation                -> pending tips with their AI verdicts
// GET /api/moderation?status=X       -> filter by tip status (default: pending)
// GET /api/moderation?status=all     -> every tip regardless of status
// GET /api/moderation?flagged=true   -> only tips flagged duplicate or conflict
export async function GET(request: NextRequest) {
  const viewer = await getViewer();
  if (!viewer?.isModerator) {
    return NextResponse.json(
      { error: "Moderator access required." },
      { status: viewer ? 403 : 401 },
    );
  }

  let supabase;
  try {
    supabase = await getServerSupabase();
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  const status = request.nextUrl.searchParams.get("status") ?? "pending";
  const flaggedOnly = request.nextUrl.searchParams.get("flagged") === "true";

  if (status !== "all" && !(STATUSES as readonly string[]).includes(status)) {
    return NextResponse.json({ error: `Invalid status: ${status}` }, { status: 400 });
  }

  let query = supabase
    .from("tips")
    .select("*, moderation(*)")
    .order("created_at", { ascending: false });

  if (status !== "all") {
    query = query.eq("status", status as TipStatus);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let items: ModerationQueueItem[] = (data ?? []).map((row) => {
    const { moderation, ...tip } = row as Tip & { moderation: unknown };
    return { tip: tip as Tip, moderation: firstModeration(moderation) };
  });

  if (flaggedOnly) {
    items = items.filter((i) => i.moderation?.duplicate || i.moderation?.conflict);
  }

  return NextResponse.json({ items });
}
