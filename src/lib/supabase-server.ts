import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import type { Role } from "@/types/database";

/**
 * Supabase client for route handlers and server components.
 *
 * Reads the session from the request's cookies, so queries run as the
 * signed-in user and Postgres can evaluate `auth.uid()` in RLS policies.
 * Without this, an API route would query as the anonymous role and every
 * moderator-only rule would reject it.
 */
export async function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase env vars. Copy .env.local.example to .env.local.",
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(toSet) {
        try {
          for (const { name, value, options } of toSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies. Harmless here: the browser
          // client refreshes the session on its own, and route handlers (which
          // can write cookies) are where mutations happen.
        }
      },
    },
  });
}

export type Viewer = {
  userId: string;
  profileId: string;
  name: string;
  role: Role;
  isModerator: boolean;
  isHeadDeveloper: boolean;
};

/**
 * Resolve the signed-in user to their profile row.
 *
 * Returns null when nobody is signed in. Authorisation decisions in route
 * handlers should use `viewer.isModerator` AND rely on RLS — the database is
 * the real boundary; this is for returning clean 401/403s instead of a
 * confusing empty result.
 */
export async function getViewer(): Promise<Viewer | null> {
  const supabase = await getServerSupabase();

  // getUser() revalidates the JWT with Supabase rather than trusting the
  // cookie's contents, which getSession() does not do.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) return null;

  return {
    userId: user.id,
    profileId: profile.id,
    name: profile.name,
    role: profile.role,
    // A head developer inherits moderator powers, matching is_moderator() in SQL.
    isModerator:
      profile.role === "moderator" || profile.role === "head_developer",
    isHeadDeveloper: profile.role === "head_developer",
  };
}
