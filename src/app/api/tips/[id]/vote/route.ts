import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase, getViewer } from "@/lib/supabase-server";

// POST /api/tips/:id/vote
// body: { value: 1 | -1 | 0 }   (0 clears an existing vote)
// returns: { score: number, value: -1 | 0 | 1 }
//
// Identity comes from the session, never from the request body — otherwise a
// caller could vote as somebody else by sending their key.
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const viewer = await getViewer();
  if (!viewer) {
    return NextResponse.json(
      { error: "Sign in to vote." },
      { status: 401 },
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
  const value = body?.value;

  if (value !== 1 && value !== -1 && value !== 0) {
    return NextResponse.json({ error: "value must be 1, -1 or 0" }, { status: 400 });
  }

  // The RLS policy on `votes` requires voter_key = auth.uid(), so this is the
  // only value that will be accepted anyway.
  const voterKey = viewer.userId;

  if (value === 0) {
    const { error } = await supabase
      .from("votes")
      .delete()
      .eq("tip_id", id)
      .eq("voter_key", voterKey);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const { error } = await supabase
      .from("votes")
      .upsert(
        { tip_id: id, voter_key: voterKey, value },
        { onConflict: "tip_id,voter_key" },
      );

    if (error) {
      const missing = error.message.toLowerCase().includes("votes");
      return NextResponse.json(
        {
          error: missing
            ? "Votes table missing — run supabase/003_votes.sql first."
            : error.message,
        },
        { status: 500 },
      );
    }
  }

  // Read back the trigger-maintained score.
  const { data, error: readError } = await supabase
    .from("tips")
    .select("vote_score")
    .eq("id", id)
    .single();

  if (readError) {
    return NextResponse.json({ error: readError.message }, { status: 500 });
  }

  return NextResponse.json({ score: data.vote_score ?? 0, value });
}
