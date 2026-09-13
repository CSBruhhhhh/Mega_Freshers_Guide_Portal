import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

let client: SupabaseClient<Database> | null = null;

// Lazily-constructed singleton. Deferring the env-var check to first use
// (instead of module load) means `next build` / `next dev` can start up
// fine before Supabase credentials are configured — it only throws once
// something actually tries to hit the database.
export function getSupabase(): SupabaseClient<Database> {
  if (client) return client;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase env vars. Copy .env.local.example to .env.local " +
        "and fill in NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY " +
        "from your Supabase project's Settings > API page.",
    );
  }

  client = createClient<Database>(supabaseUrl, supabaseAnonKey);
  return client;
}
