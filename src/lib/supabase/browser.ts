import { createClient } from "@supabase/supabase-js";

/**
 * Browser-side Supabase client.
 * Uses the public anon key — only ever exposed to the browser.
 * Safe for reads on the public `outputs` bucket and non-sensitive tables.
 */
export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in env.",
    );
  }

  return createClient(url, anonKey, {
    auth: { persistSession: false },
    db: { schema: process.env.NEXT_PUBLIC_SUPABASE_DB_SCHEMA ?? "edstellarstatic" },
  });
}
