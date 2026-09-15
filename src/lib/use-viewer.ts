"use client";

import { useCallback, useEffect, useState } from "react";
import type { Role } from "@/types/database";
import { getBrowserSupabase } from "./supabase-browser";

export type Viewer = {
  userId: string;
  profileId: string;
  name: string;
  role: Role;
  isModerator: boolean;
  isHeadDeveloper: boolean;
  avatarUrl?: string | null;
  approvedCount: number;
  karma: number;
};

type State = {
  /** undefined while we're still checking — distinct from "signed out". */
  viewer: Viewer | null | undefined;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

/**
 * Current signed-in user plus their profile row.
 *
 * `undefined` means "still loading" and `null` means "signed out". Collapsing
 * those two into one value makes the UI flash a signed-out state on every
 * refresh, which looks broken.
 */
export function useViewer(): State {
  const [viewer, setViewer] = useState<Viewer | null | undefined>(undefined);

  const load = useCallback(async () => {
    const supabase = getBrowserSupabase();

    // getUser() revalidates with the server rather than trusting the cookie.
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setViewer(null);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, name, role, approved_count, karma")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!profile) {
      // The signup trigger creates this row; if it's missing, migration 006
      // probably hasn't run yet.
      setViewer(null);
      return;
    }

    setViewer({
      userId: user.id,
      profileId: profile.id,
      name: profile.name,
      role: profile.role,
      isModerator:
        profile.role === "moderator" || profile.role === "head_developer",
      isHeadDeveloper: profile.role === "head_developer",
      avatarUrl:
        (user.user_metadata?.avatar_url as string | undefined) ?? null,
      approvedCount: profile.approved_count ?? 0,
      karma: profile.karma ?? 0,
    });
  }, []);

  useEffect(() => {
    // Deferred so the first setState lands as an external-store update rather
    // than synchronously inside the effect body. setTimeout rather than
    // requestAnimationFrame, which never fires in a backgrounded tab — that
    // would leave the session unresolved and the user apparently signed out.
    const timer = setTimeout(() => {
      load();
    }, 0);

    const supabase = getBrowserSupabase();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      load();
    });

    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [load]);

  const signIn = useCallback(async () => {
    const supabase = getBrowserSupabase();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        // Must match a redirect URI allowed in the Google console.
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getBrowserSupabase();
    await supabase.auth.signOut();
    setViewer(null);
  }, []);

  return { viewer, signIn, signOut };
}
