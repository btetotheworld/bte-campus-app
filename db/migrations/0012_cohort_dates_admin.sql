-- 0012_cohort_dates_admin.sql
-- Coordinators set a cohort's application window in the admin. Approved by
-- a human in the conversation on 2026-12-09 ("let application open dates
-- and close be settable in admin").
--
-- The program coordinator runs cohorts (README: "The Program Coordinator
-- opens it"), so that role gains update on cohorts. The founder already has
-- every permission. Nobody else can change a cohort.
--
-- This migration creates no table, so the default privileges that would
-- grant anon everything on a new table do not apply.

-- ============================================================
-- 1. Permission.
-- ============================================================

insert into role_permissions (role, module, operation, scope)
values ('program_coordinator', 'cohorts', 'update', 'global')
on conflict do nothing;

-- ============================================================
-- 2. Write policy. Update only: cohorts are still created and closed by
--    a migration or by hand until there is a screen for that.
-- ============================================================

create policy cohorts_update on cohorts
  for update
  to authenticated
  using (is_active() and has_permission('cohorts', 'update'))
  with check (is_active() and has_permission('cohorts', 'update'));

-- ============================================================
-- 3. A window that closes before it opens is never valid.
-- ============================================================

alter table cohorts
  add constraint cohort_window_ordered
    check (
      applications_open_at is null
      or applications_close_at is null
      or applications_close_at >= applications_open_at
    );
