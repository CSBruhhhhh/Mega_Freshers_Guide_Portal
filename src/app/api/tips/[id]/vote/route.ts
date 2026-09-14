import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

// POST /api/tips/:id/vote
// body: { voter_key: string, value: 1 | -1 | 0 }   (0 clears an existing vote)
// returns: { score: number, value: -1 | 0 | 1 }
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  let supabase;
  try {
    supabase = getSupabase();
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const voterKey = body?.voter_key;
  const value = body?.value;

  if (typeof voterKey !== "string" || voterKey.length < 8) {
    return NextResponse.json({ error: "voter_key is required" }, { status: 400 });
  }

  if (value !== 1 && value !== -1 && value !== 0) {
    return NextResponse.json({ error: "value must be 1, -1 or 0" }, { status: 400 });
  }

  if (value === 0) {
    // Clearing a vote — removing the row lets the trigger recompute the score.
    const { error } = await supabase
      .from("votes")
      .delete()
      .eq("tip_id", id)
      .eq("voter_key", voterKey);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    // One vote per (tip, voter): upsert flips an existing vote rather than
    // stacking a second one.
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
