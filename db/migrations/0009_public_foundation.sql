-- 0009_public_foundation.sql
-- Issue #60. Public profiles and department publication, read by anonymous
-- visitors. Decisions: docs/RBAC.md section 13, items 1 to 3.
--
-- Anonymous visitors see only:
--   * departments that are published and not archived,
--   * people who are verified, on the team, and opted in to a public profile,
--   * current memberships that join a public person to a public department,
--   * badges held by a public person.
-- They never see email, phone, status, kind, community people, pending,
-- hidden or inactive people, join applications, or ended memberships.
-- Column grants keep sensitive fields out even on visible rows.
--
-- Out of scope here, deliberately: signup, the 18+ age check, the visitor
-- account boundary for apply_to_join, and the deletion model. They follow in
-- the signup work.
--
-- This migration adds columns only. It creates no table, so the default
-- privileges that would grant anon everything on a new table do not apply.

-- ============================================================
-- 1. Public profile opt-in and profile fields.
--    Off by default. Verification does not turn it on.
-- ============================================================

create or replace function is_https_url_list(urls text[])
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(
    bool_and(url ~ '^https://[^[:space:]]+$' and char_length(url) <= 2048),
    true
  )
  from unnest(urls) as url
$$;

alter table people
  add column public_profile_at timestamptz,
  add column bio text,
  add column photo_url text,
  add column social_links text[] not null default '{}',
  add constraint people_bio_length
    check (bio is null or char_length(bio) <= 500),
  add constraint people_photo_url_https
    check (
      photo_url is null
      or (photo_url ~ '^https://[^[:space:]]+$' and char_length(photo_url) <= 2048)
    ),
  add constraint people_social_links_valid
    check (cardinality(social_links) <= 5 and is_https_url_list(social_links));

comment on column people.public_profile_at is
  'When the person opted in to a public profile. Null means private. Only the person can turn it on.';

-- Only the person can opt in. Anyone who may update the row can turn it off,
-- so a People Manager can take a profile down for safety. Seeds and admin
-- scripts running as postgres or service_role are not restricted.
-- Security invoker on purpose: current_user must be the caller's role, which
-- a security definer function would replace with its owner.
create or replace function guard_public_profile_opt_in()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.public_profile_at is null then
    return new;
  end if;

  if tg_op = 'UPDATE'
     and new.public_profile_at is not distinct from old.public_profile_at then
    return new;
  end if;

  if current_user in ('anon', 'authenticated')
     and new.id is distinct from current_person_id() then
    raise exception 'Only the person can turn on their public profile.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger people_public_profile_opt_in
  before insert or update of public_profile_at on people
  for each row
  execute function guard_public_profile_opt_in();

-- ============================================================
-- 2. Department publication.
-- ============================================================

alter table departments
  add column published_at timestamptz;

comment on column departments.published_at is
  'When the department was made public. Null means not public. Archived departments are never public.';

-- ============================================================
-- 3. Visibility helpers. Security definer so anonymous policies can check
--    status and kind without anon holding a grant on those columns.
-- ============================================================

create or replace function is_public_person(p_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from people
    where id = p_person_id
      and status = 'verified'
      and kind = 'team'
      and public_profile_at is not null
  )
$$;

create or replace function is_public_department(p_department_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from departments
    where id = p_department_id
      and published_at is not null
      and archived_at is null
  )
$$;

revoke all on function is_public_person(uuid) from public;
revoke all on function is_public_department(uuid) from public;
grant execute on function is_public_person(uuid) to anon, authenticated;
grant execute on function is_public_department(uuid) to anon, authenticated;

-- ============================================================
-- 4. Anonymous grants. Column level, so a visible row never carries email,
--    phone, status, kind or audit fields. 0003 revoked everything from anon.
-- ============================================================

grant usage on schema public to anon;

grant select (id, name, kind) on departments to anon;
grant select (id, full_name, bio, photo_url, social_links) on people to anon;
grant select (person_id, department_id, role) on memberships to anon;
grant select (person_id, badge, awarded_at) on badges to anon;

-- ============================================================
-- 5. Scope the existing signed-in policies to authenticated.
--    0003 created them for every role. They were never meant for anon, and
--    some read other tables anon has no grant on, which would make every
--    anonymous read fail. Their logic is unchanged.
-- ============================================================

alter policy people_select on people to authenticated;
alter policy people_update on people to authenticated;
alter policy departments_select on departments to authenticated;
alter policy departments_write on departments to authenticated;
alter policy memberships_select on memberships to authenticated;
alter policy memberships_write on memberships to authenticated;
alter policy badges_select on badges to authenticated;

-- ============================================================
-- 6. Anonymous policies. Scoped to anon only: authenticated users keep the
--    existing policies, so a signed-in community member cannot use these to
--    read a public person's email through their wider column grants.
-- ============================================================

create policy departments_public_select on departments
  for select
  to anon
  using (is_public_department(id));

create policy people_public_select on people
  for select
  to anon
  using (is_public_person(id));

create policy memberships_public_select on memberships
  for select
  to anon
  using (
    ended_at is null
    and is_public_department(department_id)
    and is_public_person(person_id)
  );

create policy badges_public_select on badges
  for select
  to anon
  using (is_public_person(person_id));
