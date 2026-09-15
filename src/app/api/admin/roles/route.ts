import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase, getViewer } from "@/lib/supabase-server";
import type { Role } from "@/types/database";

const ASSIGNABLE: readonly Role[] = [
  "fresher",
  "senior",
  "moderator",
  "head_developer",
];

/**
 * Role administration. Head developers only.
 *
 * Both handlers delegate to security-definer SQL functions that re-check the
 * caller's role internally, so this route returning a tidy 403 is a
 * convenience — the database refuses regardless of what reaches it.
 */

// GET /api/admin/roles -> every account with its role
export async function GET() {
  const viewer = await getViewer();
  if (!viewer?.isHeadDeveloper) {
    return NextResponse.json(
      { error: "Head developer access required." },
      { status: viewer ? 403 : 401 },
    );
  }

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("list_accounts");

  if (error) {
    const needsMigration = error.message?.includes("list_accounts");
    return NextResponse.json(
      {
        error: needsMigration
          ? "Run supabase/009_head_developer.sql first."
          : error.message,
      },
      { status: 500 },
    );
  }

  return NextResponse.json({ accounts: data ?? [] });
}

// POST /api/admin/roles  { email, role }
export async function POST(request: NextRequest) {
  const viewer = await getViewer();
  if (!viewer?.isHeadDeveloper) {
    return NextResponse.json(
      { error: "Head developer access required." },
      { status: viewer ? 403 : 401 },
    );
  }

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const role = body?.role;

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "A valid email address is required." },
      { status: 400 },
    );
  }

  if (!ASSIGNABLE.includes(role)) {
    return NextResponse.json(
      { error: `role must be one of: ${ASSIGNABLE.join(", ")}` },
      { status: 400 },
    );
  }

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("set_user_role", {
    target_email: email,
    new_role: role,
  });

  if (error) {
    // The SQL function raises readable messages ("No account found for ...",
    // "You are the only head developer"), so pass them straight through.
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const updated = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({ account: updated });
}
