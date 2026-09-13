import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { CATEGORIES, type Category } from "@/types/database";

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

// GET /api/tips            -> list all tips, newest first
// GET /api/tips?category=X -> list tips filtered by category
export async function GET(request: NextRequest) {
  let supabase;
  try {
    supabase = getSupabase();
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  const category = request.nextUrl.searchParams.get("category");

  let query = supabase
    .from("tips")
    .select("*")
    .order("created_at", { ascending: false });

  if (category) {
    if (!isCategory(category)) {
      return NextResponse.json({ error: `Invalid category: ${category}` }, { status: 400 });
    }
    query = query.eq("category", category);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tips: data });
}

// POST /api/tips -> create a tip
// body: { title, content, category, location?, submitted_by? }
export async function POST(request: NextRequest) {
  let supabase;
  try {
    supabase = getSupabase();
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

  const { title, content, category, location, submitted_by } = body;

  if (!isCategory(category)) {
    return NextResponse.json({ error: `Invalid category: ${category}` }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("tips")
    .insert({
      title,
      content,
      category,
      location: location ?? null,
      submitted_by: submitted_by ?? null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tip: data }, { status: 201 });
}
