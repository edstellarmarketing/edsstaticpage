import { createServerSupabase, BUCKETS, APP_SCHEMA } from "@/lib/supabase/server";

// Never cache the health check.
export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Independently checks env, DB (round-trips a `projects` row), and Storage
 * (round-trips an object in the `uploads` bucket). Each check runs regardless
 * of the others so the response is a full diagnostic.
 */
function errMsg(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object") {
    const o = e as { message?: string; code?: string; hint?: string };
    return [o.code, o.message, o.hint].filter(Boolean).join(" · ") || JSON.stringify(e);
  }
  return String(e);
}

export async function GET() {
  const checks: Record<string, "ok" | string> = {
    env: "ok",
    db: "ok",
    storage: "ok",
  };

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return Response.json(
      { ok: false, checks: { ...checks, env: "missing SUPABASE env vars" } },
      { status: 500 },
    );
  }

  let supabase;
  try {
    supabase = createServerSupabase();
  } catch (e) {
    return Response.json(
      { ok: false, checks: { ...checks, env: String(e) } },
      { status: 500 },
    );
  }

  // DB round-trip: insert + delete a probe project row.
  let probeId: string | null = null;
  try {
    const { data, error } = await supabase
      .from("projects")
      .insert({
        file_name: "__healthcheck__",
        file_type: "html",
        storage_path: "__healthcheck__",
        status: "uploaded",
      })
      .select("id")
      .single();
    if (error) throw error;
    probeId = data.id;
    await supabase.from("projects").delete().eq("id", probeId);
  } catch (e) {
    checks.db = errMsg(e);
  }

  // Storage round-trip: upload + remove a probe object (independent of DB).
  try {
    const path = `__healthcheck__/probe-${probeId ?? "x"}.txt`;
    const { error: upErr } = await supabase.storage
      .from(BUCKETS.uploads)
      .upload(path, new Blob(["ok"]), { upsert: true });
    if (upErr) throw upErr;
    await supabase.storage.from(BUCKETS.uploads).remove([path]);
  } catch (e) {
    checks.storage = errMsg(e);
  }

  const ok = Object.values(checks).every((v) => v === "ok");
  return Response.json({ ok, schema: APP_SCHEMA, checks }, { status: ok ? 200 : 500 });
}
