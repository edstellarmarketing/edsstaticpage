# Supabase setup (self-hosted, no auth)

## 1. Apply the schema

Paste `migrations/0001_init.sql` into the **SQL Editor** of your self-hosted
Supabase Studio and run it, or from a shell:

```bash
psql "postgresql://postgres:<password>@<host>:5432/postgres" -f migrations/0001_init.sql
```

This creates the **`edstellarstatic`** schema, its tables (`projects`,
`sections`, `layouts`, `mappings`, `generations`), the `updated_at` trigger,
role grants, and the two storage buckets.

## 1b. Expose the `edstellarstatic` schema to PostgREST  ⚠ required

The app's tables live under `edstellarstatic`, not `public`. PostgREST (the REST
API the JS client uses) only serves schemas in its exposed list, so the schema
must be added or API calls fail with `PGRST106 / Invalid schema`.

**Recommended — in-database config (run in the Studio SQL editor, no restart):**

```sql
-- Append edstellarstatic to the existing exposed-schema list for this instance.
alter role authenticator
  set pgrst.db_schemas =
  'public, storage, graphql_public, Marketing-PM-Tool, Corporate-Assessment-Tool, eggdrop, trainerportal, course-agent, edstellarstatic';

-- Tell PostgREST to reload its config + schema cache immediately.
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
```

> The list above is this instance's **current** exposed schemas (from the
> `PGRST106` error) with `edstellarstatic` appended. If you add/remove other
> project schemas later, keep them all in this one statement — it replaces the
> whole list.

**Alternative — container env (requires restart):** set
`PGRST_DB_SCHEMAS=...,edstellarstatic` on the `rest` service and
`docker compose restart rest kong`.

## 2. Verify the buckets

In Storage you should see:

| Bucket    | Public | Purpose                                  |
|-----------|--------|------------------------------------------|
| `uploads` | no     | source `.html` / `.docx` files           |
| `outputs` | yes    | generated `.html` files (download links) |

If the bucket inserts didn't run (some hosted versions restrict `storage.buckets`
inserts), create them manually in the Storage UI with the same public flags.

## 3. Wire up env

Copy `.env.local.example` → `.env.local` in the app root and fill in:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)

## 4. Confirm

With the dev server running, hit `GET /api/health` — it round-trips a row through
`projects` and a small object through the `uploads` bucket, then cleans up.
A `200` with `{ ok: true }` means the wiring is correct.
