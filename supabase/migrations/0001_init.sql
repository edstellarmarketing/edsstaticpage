-- Edstellar Page Builder — initial schema (no auth)
-- App tables live under the `edstellarstatic` schema (NOT public).
-- Run against your self-hosted Supabase:  psql "$DATABASE_URL" -f 0001_init.sql
-- or paste into the Supabase SQL editor.
--
-- IMPORTANT (self-hosted): for the REST/JS client to reach this schema you must
-- also expose it in PostgREST. Add `edstellarstatic` to the exposed schemas list
-- (env PGRST_DB_SCHEMAS, e.g. "public,storage,graphql_public,edstellarstatic")
-- and restart the PostgREST/Kong containers. See supabase/README.md.

-- ── schema ──────────────────────────────────────────────────────────
create schema if not exists edstellarstatic;

-- ── projects: one per uploaded file ────────────────────────────────
create table if not exists edstellarstatic.projects (
  id            uuid primary key default gen_random_uuid(),
  file_name     text not null,
  file_type     text not null,          -- 'html' | 'docx'
  storage_path  text not null,          -- uploads/{id}/{file}
  status        text not null default 'uploaded',
                                          -- uploaded|parsed|classified|mapped|generated
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- ── sections: ordered sections parsed from a project's file ─────────
create table if not exists edstellarstatic.sections (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid references edstellarstatic.projects(id) on delete cascade,
  ord           int not null,
  raw_html      text,
  text_json     jsonb,                  -- {eyebrow, heading, subheading, body[], listItems[]}
  media_json    jsonb,                  -- {images[], icons, hasInfographic}
  detected_type text,
  column_count  int,
  confidence    real
);

-- ── layouts: new-design library metadata (render fns live in code) ──
create table if not exists edstellarstatic.layouts (
  id               text primary key,    -- 'acq-framework'
  name             text not null,
  compatible_types text[] not null,
  background       text not null,
  preview_svg      text
);

-- ── mappings: user's source→layout decisions ───────────────────────
create table if not exists edstellarstatic.mappings (
  id                 uuid primary key default gen_random_uuid(),
  project_id         uuid references edstellarstatic.projects(id) on delete cascade,
  source_section_id  uuid references edstellarstatic.sections(id) on delete cascade,
  layout_template_id text references edstellarstatic.layouts(id),
  slot_assignments   jsonb,
  created_at         timestamptz default now()
);

-- ── generations: history of produced output files ──────────────────
create table if not exists edstellarstatic.generations (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid references edstellarstatic.projects(id) on delete cascade,
  output_path  text not null,           -- outputs/{id}-{n}.html
  variant      text default 'clean',    -- 'clean' | 'annotated'
  created_at   timestamptz default now()
);

create index if not exists sections_project_ord_idx on edstellarstatic.sections(project_id, ord);
create index if not exists mappings_project_idx       on edstellarstatic.mappings(project_id);
create index if not exists generations_project_idx    on edstellarstatic.generations(project_id);

-- ── auto-update projects.updated_at ─────────────────────────────────
create or replace function edstellarstatic.set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists projects_updated_at on edstellarstatic.projects;
create trigger projects_updated_at
  before update on edstellarstatic.projects
  for each row execute function edstellarstatic.set_updated_at();

-- ── grants: let the API roles use the schema ────────────────────────
grant usage on schema edstellarstatic to anon, authenticated, service_role;
grant all privileges on all tables in schema edstellarstatic
  to anon, authenticated, service_role;
grant all privileges on all sequences in schema edstellarstatic
  to anon, authenticated, service_role;
alter default privileges in schema edstellarstatic
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema edstellarstatic
  grant all on sequences to anon, authenticated, service_role;

-- ── Storage buckets (always in the `storage` schema) ────────────────
--   uploads  : private  (source files; read server-side via service role)
--   outputs  : public   (generated html; direct download links)
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('outputs', 'outputs', true)
on conflict (id) do nothing;
