import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Postgres schema the app's tables live under (not `public`). */
export const APP_SCHEMA =
  process.env.NEXT_PUBLIC_SUPABASE_DB_SCHEMA ?? "edstellarstatic";

/**
 * Server-side Supabase client using the service-role key.
 * NEVER import this into a Client Component — the `server-only` guard
 * will throw at build time if you do.
 *
 * Used by Route Handlers / Server Actions to:
 *  - read/write all tables,
 *  - access the private `uploads` bucket.
 */
export function createServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env.",
    );
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: APP_SCHEMA },
  });
}

/** Storage bucket names — single source of truth. */
export const BUCKETS = {
  uploads: "uploads", // private: source .html / .docx files
  outputs: "outputs", // public-read: generated .html files
} as const;
