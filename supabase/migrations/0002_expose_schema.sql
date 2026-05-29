-- Expose the `edstellarstatic` schema to PostgREST (self-hosted, in-database).
-- Run AFTER 0001_init.sql, in the Supabase Studio SQL editor.
-- No container restart needed — the NOTIFY reloads PostgREST live.
--
-- The list below is this instance's current exposed schemas (from the PGRST106
-- error) with `edstellarstatic` appended. ALTER ROLE replaces the WHOLE list,
-- so keep every schema you want exposed in this single statement.

alter role authenticator
  set pgrst.db_schemas =
  'public, storage, graphql_public, Marketing-PM-Tool, Corporate-Assessment-Tool, eggdrop, trainerportal, course-agent, edstellarstatic';

notify pgrst, 'reload config';
notify pgrst, 'reload schema';
