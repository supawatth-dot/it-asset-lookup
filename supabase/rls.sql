-- ---------------------------------------------------------------------------
-- HAT Asset Lifecycle Hub — Supabase hardening
--
-- The application connects to Postgres as the owner role through Prisma and
-- enforces authorisation in the server layer (see src/lib/auth/rbac.ts).
-- Nothing should be readable through PostgREST with the anon or authenticated
-- key, so every table is switched to deny-by-default here.
--
-- Run this once, after the schema migration.
-- ---------------------------------------------------------------------------

do $$
declare
  target text;
begin
  foreach target in array array[
    'app_users', 'employees', 'assets', 'asset_assignments', 'asset_events',
    'repairs', 'import_batches', 'asset_kits', 'asset_kit_items',
    'hr_requests', 'hr_checklist_items'
  ]
  loop
    execute format('alter table public.%I enable row level security;', target);
    execute format('alter table public.%I force row level security;', target);

    -- No policy is created on purpose: with RLS enabled and no policy, the
    -- anon and authenticated roles can read and write nothing. The owner role
    -- Prisma connects with bypasses RLS, which is what the app relies on.
    execute format('revoke all on public.%I from anon, authenticated;', target);
  end loop;
end
$$;

-- Keep future tables closed by default as well.
alter default privileges in schema public revoke all on tables from anon, authenticated;
