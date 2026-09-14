"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

/**
 * Supabase client for client components.
 *
 * Reads the signed-in session from browser storage and keeps the auth cookie
 * fresh, so server requests made afterwards can see the same session. Every
 * query made through this client runs as the signed-in user, which is what
 * makes the RLS policies in 006 actually apply.
 *
 * Created once per module rather than per call — a new client per render
 * would drop the in-memory session and re-fetch it constantly.
 */
let client: ReturnType<typeof createBrowserClient<Database>> | null = null;

export function getBrowserSupabase() {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase env vars. Copy .env.local.example to .env.local.",
    );
  }

  client = createBrowserClient<Database>(url, key);
  return client;
}
