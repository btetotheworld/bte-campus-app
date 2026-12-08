-- 0010_public_campus_chapters.sql
-- Public campus finder. Anonymous visitors may see which institutions have
-- an active BTE Campus chapter, and in which city. Approved by a human in
-- the conversation that started the public home page and campus finder.
--
-- Anonymous visitors see only the id, name and city of an institution that
-- has an active chapter whose department is not archived. They see nothing
-- from campus_chapters itself: no lead, assistant, fellowship, cohort,
-- status or dates. Institutions with no active chapter stay hidden, because
-- an institution can exist only because someone there has applied or a
-- fellowship approach is open.
--
-- This migration creates no table, so the default privileges that would
-- grant anon everything on a new table do not apply.

-- ============================================================
-- 1. What counts as public. Security definer, so the check can read
--    campus_chapters and departments without granting anon either.
-- ============================================================

create or replace function has_public_chapter(p_institution_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from campus_chapters c
    join departments d on d.id = c.department_id
    where c.institution_id = p_institution_id
      and c.status = 'active'
      and d.archived_at is null
  )
$$;

revoke all on function has_public_chapter(uuid) from public;
grant execute on function has_public_chapter(uuid) to anon, authenticated;

-- ============================================================
-- 2. Anonymous grant. Column level, so a visible institution never carries
--    anything added to the table later.
-- ============================================================

grant select (id, name, city) on institutions to anon;

-- ============================================================
-- 3. Scope the existing signed-in policies to authenticated.
--    0003 and 0008 created them for every role. institutions_select calls
--    is_active(), which reads tables anon has no grant on, so leaving it on
--    anon would make every anonymous read fail. Their logic is unchanged.
--    Same reasoning as 0009 section 5.
-- ============================================================

alter policy institutions_select on institutions to authenticated;
alter policy institutions_insert on institutions to authenticated;
alter policy institutions_update on institutions to authenticated;

-- ============================================================
-- 4. Anonymous policy. Scoped to anon only, so signed-in users keep the
--    existing policy.
-- ============================================================

create policy institutions_public_select on institutions
  for select
  to anon
  using (has_public_chapter(id));
