import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase, getViewer } from "@/lib/supabase-server";
import type { TipStatus } from "@/types/database";

// "pending" is the insert-time default and isn't something the dashboard sets.
// "removed" takes down a tip that was already live and later turned out wrong.
const SETTABLE: readonly TipStatus[] = ["approved", "rejected", "removed"];

// Rejecting or taking something down without saying why is the behaviour this
// app exists to replace, so a reason is mandatory for those two.
const NEEDS_REASON: readonly TipStatus[] = ["rejected", "removed"];
const MIN_REASON = 8;
const MAX_REASON = 500;

// PATCH /api/tips/:id -> approve, reject, or take down a tip
// body: { status: "approved" | "rejected" | "removed", note?: string }
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  // Checked here so the caller gets a clear 401/403 instead of an empty
  // result. The real enforcement is the "tips moderate" RLS policy — this
  // check is a courtesy, not the security boundary.
  const viewer = await getViewer();
  if (!viewer) {
    return NextResponse.json({ error: "Sign in to moderate." }, { status: 401 });
  }
  if (!viewer.isModerator) {
    return NextResponse.json(
      { error: "Only moderators can change a tip's status." },
      { status: 403 },
    );
  }

  let supabase;
  try {
    supabase = await getServerSupabase();
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const status = body?.status;
  const note = typeof body?.note === "string" ? body.note.trim() : "";

  if (!status || !(SETTABLE as readonly string[]).includes(status)) {
    return NextResponse.json(
      { error: `status must be one of: ${SETTABLE.join(", ")}` },
      { status: 400 },
    );
  }

  if ((NEEDS_REASON as readonly string[]).includes(status)) {
    if (note.length < MIN_REASON) {
      return NextResponse.json(
        {
          error: `A reason of at least ${MIN_REASON} characters is required to ${
            status === "removed" ? "take down" : "reject"
          } a tip.`,
        },
        { status: 400 },
      );
    }
    if (note.length > MAX_REASON) {
      return NextResponse.json(
        { error: `Reason must be ${MAX_REASON} characters or fewer.` },
        { status: 400 },
      );
    }
  }

  const { data, error } = await supabase
    .from("tips")
    .update({
      status: status as TipStatus,
      // Approving clears any previous rejection reason so stale text doesn't
      // linger on a tip that's now live.
      moderator_note: (NEEDS_REASON as readonly string[]).includes(status)
        ? note
        : null,
      moderated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    // PostgREST returns PGRST116 when .single() matches no rows.
    const missing = error.code === "PGRST116";
    const needsMigration = error.message
      ?.toLowerCase()
      .includes("moderator_note");

    return NextResponse.json(
      {
        error: missing
          ? `No tip with id ${id}`
          : needsMigration
            ? "Missing moderation columns — run supabase/004_moderation_notes.sql first."
            : error.message,
      },
      { status: missing ? 404 : 500 },
    );
  }

  return NextResponse.json({ tip: data });
}
