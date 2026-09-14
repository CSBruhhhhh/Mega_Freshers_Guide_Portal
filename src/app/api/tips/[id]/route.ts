import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import type { TipStatus } from "@/types/database";

// Moderators only ever move a tip to approved or rejected — "pending" is the
// insert-time default and isn't something the dashboard sets.
const SETTABLE: readonly TipStatus[] = ["approved", "rejected"];

// PATCH /api/tips/:id -> approve or reject a tip
// body: { status: "approved" | "rejected" }
export async function PATCH(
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
  const status = body?.status;

  if (!status || !(SETTABLE as readonly string[]).includes(status)) {
    return NextResponse.json(
      { error: `status must be one of: ${SETTABLE.join(", ")}` },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("tips")
    .update({ status: status as TipStatus })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    // PostgREST returns PGRST116 when .single() matches no rows.
    const missing = error.code === "PGRST116";
    return NextResponse.json(
      { error: missing ? `No tip with id ${id}` : error.message },
      { status: missing ? 404 : 500 },
    );
  }

  return NextResponse.json({ tip: data });
}
