-- 0011_campus_application_start.sql
-- Public lead application. A student signed in with BTE ID can start an
-- application to run a BTE Campus chapter, save it as a draft and submit it
-- while the cohort's window is open. Approved by a human in the conversation
-- that built the public home page and campus finder.
--
-- Shaped after how GDG on Campus recruits leads: a student whose campus has
-- no chapter applies to start one, names the campus themselves, and the
-- programme team confirms the campus during review. So an application may
-- carry a typed campus name and city instead of an institution id, and the
-- coordinator links the institution later.
--
-- Rules enforced here, not in a component (DATA_MODEL.md section 4):
--   - the lead and assistant graduate in different years
--   - the lead graduates no earlier than the end of the cohort's academic
--     year, so they serve the whole year
--   - the assistant graduates at least one year after that, so they can take
--     over from the lead
--   - eligibility and required fields are checked when a draft is submitted
--   - an applicant edits only their own draft, and may only move it from
--     draft to submitted, inside the cohort's open window
--
-- Visitors may read a cohort's name, academic year, application dates and
-- status, so the public page can say whether applications are open.
--
-- This migration creates no table, so the default privileges that would
-- grant anon everything on a new table do not apply.

-- ============================================================
-- 1. Columns. A typed campus for a campus not yet on the platform, the
--    assistant as typed by the lead before they have a person record, and
--    both graduation years.
-- ============================================================

alter table applications alter column institution_id drop not null;

alter table applications
  add column campus_name text,
  add column campus_city text,
  add column assistant_name text,
  add column assistant_email text,
  add column lead_graduation_year integer,
  add column assistant_graduation_year integer;

alter table applications
  add constraint application_names_a_campus
    check (institution_id is not null or nullif(btrim(campus_name), '') is not null),
  add constraint graduation_years_plausible
    check (
      (lead_graduation_year is null or lead_graduation_year between 2000 and 2100)
      and (assistant_graduation_year is null or assistant_graduation_year between 2000 and 2100)
    );

-- One live application per lead per cohort, whichever campus it names.
create unique index applications_one_live_per_lead
  on applications (cohort_id, lead_person_id)
  where status not in ('withdrawn', 'declined', 'lapsed');

-- ============================================================
-- 2. Helpers.
-- ============================================================

-- The calendar year a cohort's academic year ends in. '2026/2027' is 2027.
create or replace function cohort_end_year(p_academic_year text)
returns integer
language sql
immutable
set search_path = public
as $$
  select nullif(split_part(p_academic_year, '/', 2), '')::integer
$$;

-- Whether a cohort is taking applications today.
create or replace function cohort_is_open(p_cohort_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from cohorts
    where id = p_cohort_id
      and status in ('planned', 'active')
      and applications_open_at is not null
      and applications_close_at is not null
      and current_date between applications_open_at and applications_close_at
  )
$$;

revoke all on function cohort_is_open(uuid) from public;
grant execute on function cohort_is_open(uuid) to anon, authenticated;

-- ============================================================
-- 3. Submit and edit rules.
--    The applicant is the signed-in caller who is not a campus applications
--    editor. Security definer functions run as their owner, so
--    start_campus_application is not held to the applicant rules below.
-- ============================================================

create or replace function applications_guard()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_is_applicant boolean :=
    current_user in ('anon', 'authenticated')
    and not has_permission('campus_applications', 'update');
  v_end_year integer;
  v_problems text[] := '{}';
begin
  if tg_op = 'DELETE' then
    if v_is_applicant and old.status <> 'draft' then
      raise exception 'A submitted application cannot be deleted.';
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    if v_is_applicant then
      raise exception 'Start an application from the apply page.';
    end if;
    return new;
  end if;

  -- UPDATE
  if v_is_applicant then
    if old.status <> 'draft' then
      raise exception 'This application has been submitted and can no longer be changed.';
    end if;
    if new.status not in ('draft', 'submitted') then
      raise exception 'An applicant can only submit a draft.';
    end if;
    if new.cohort_id is distinct from old.cohort_id
      or new.lead_person_id is distinct from old.lead_person_id
      or new.institution_id is distinct from old.institution_id
      or new.assistant_person_id is distinct from old.assistant_person_id
      or new.conditional_deadline is distinct from old.conditional_deadline
      or new.created_at is distinct from old.created_at
      or new.id is distinct from old.id then
      raise exception 'An applicant cannot change that part of the application.';
    end if;
    if new.status = 'draft' then
      new.submitted_at := null;
    end if;
  end if;

  if old.status = 'draft' and new.status = 'submitted' then
    if v_is_applicant and not cohort_is_open(new.cohort_id) then
      raise exception 'Applications for this cohort are closed.';
    end if;

    select cohort_end_year(academic_year) into v_end_year
    from cohorts where id = new.cohort_id;

    if new.institution_id is null and nullif(btrim(new.campus_name), '') is null then
      v_problems := array_append(v_problems, 'your campus');
    end if;
    if new.institution_id is null and nullif(btrim(new.campus_city), '') is null then
      v_problems := array_append(v_problems, 'your campus city');
    end if;
    if new.lead_graduation_year is null then
      v_problems := array_append(v_problems, 'your graduation year');
    end if;
    if nullif(btrim(new.track_record), '') is null then
      v_problems := array_append(v_problems, 'what you have built or led');
    end if;
    if nullif(btrim(new.answer_problem), '') is null then
      v_problems := array_append(v_problems, 'the problem answer');
    end if;
    if nullif(btrim(new.answer_faith_method), '') is null then
      v_problems := array_append(v_problems, 'the faith and method answer');
    end if;
    if nullif(btrim(new.answer_failure), '') is null then
      v_problems := array_append(v_problems, 'the failure answer');
    end if;
    if nullif(btrim(new.availability_note), '') is null then
      v_problems := array_append(v_problems, 'your availability');
    end if;
    if nullif(btrim(new.assistant_name), '') is not null
      and new.assistant_graduation_year is null then
      v_problems := array_append(v_problems, 'your assistant''s graduation year');
    end if;

    if cardinality(v_problems) > 0 then
      raise exception 'Add % before submitting.', array_to_string(v_problems, ', ');
    end if;

    if v_end_year is not null and new.lead_graduation_year < v_end_year then
      raise exception 'The lead must graduate in % or later to serve the whole year.', v_end_year;
    end if;
    if new.assistant_graduation_year is not null then
      if v_end_year is not null and new.assistant_graduation_year < v_end_year + 1 then
        raise exception 'The assistant must graduate in % or later to take over from the lead.', v_end_year + 1;
      end if;
      if new.assistant_graduation_year = new.lead_graduation_year then
        raise exception 'The lead and assistant must be in different year groups.';
      end if;
    end if;

    new.submitted_at := now();
  end if;

  return new;
end;
$$;

create trigger applications_guard
  before insert or update or delete on applications
  for each row execute function applications_guard();

-- ============================================================
-- 4. Starting an application. Requires a BTE ID sign-in, like
--    apply_to_join in 0005. Creates a pending community person for a
--    first-time applicant, then a draft in the open cohort. Calling it again
--    returns the draft already started.
-- ============================================================

create or replace function start_campus_application(
  p_full_name text,
  p_email text,
  p_campus_name text default null,
  p_campus_city text default null,
  p_institution_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cohort_id uuid;
  v_person_id uuid;
  v_application_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in with BTE ID before applying.';
  end if;

  if nullif(btrim(p_full_name), '') is null or nullif(btrim(p_email), '') is null then
    raise exception 'Full name and email are required to apply.';
  end if;

  if p_institution_id is null and nullif(btrim(p_campus_name), '') is null then
    raise exception 'Name your campus to start an application.';
  end if;

  select id into v_cohort_id
  from cohorts
  where cohort_is_open(id)
  order by applications_close_at
  limit 1;

  if v_cohort_id is null then
    raise exception 'Applications are closed.';
  end if;

  select id into v_person_id
  from people
  where auth_user_id = auth.uid();

  if v_person_id is null then
    insert into people (auth_user_id, full_name, email, status, kind)
    values (auth.uid(), btrim(p_full_name), btrim(p_email), 'pending', 'community')
    returning id into v_person_id;
  elsif exists (select 1 from people where id = v_person_id and status = 'inactive') then
    raise exception 'This account is inactive. Contact the BTE Campus team.';
  end if;

  select id into v_application_id
  from applications
  where cohort_id = v_cohort_id
    and lead_person_id = v_person_id
    and status not in ('withdrawn', 'declined', 'lapsed');

  if v_application_id is not null then
    return v_application_id;
  end if;

  insert into applications (cohort_id, institution_id, campus_name, campus_city, lead_person_id)
  values (
    v_cohort_id,
    p_institution_id,
    nullif(btrim(p_campus_name), ''),
    nullif(btrim(p_campus_city), ''),
    v_person_id
  )
  returning id into v_application_id;

  return v_application_id;
end;
$$;

revoke all on function start_campus_application(text, text, text, text, uuid) from public, anon;
grant execute on function start_campus_application(text, text, text, text, uuid) to authenticated;

-- ============================================================
-- 5. Visitors read cohort dates. Column level, so nothing added to cohorts
--    later is exposed. The existing policy calls is_active(), which reads
--    tables anon has no grant on, so it is scoped to authenticated with its
--    logic unchanged. Same reasoning as 0009 section 5 and 0010 section 3.
-- ============================================================

grant select (id, name, academic_year, applications_open_at, applications_close_at, status)
  on cohorts to anon;

alter policy cohorts_select on cohorts to authenticated;

create policy cohorts_public_select on cohorts
  for select
  to anon
  using (status in ('planned', 'active'));

-- applications policies call is_active() too. anon has no grant on the
-- table, so this changes nothing today, and keeps it that way if a default
-- grant is ever added.
alter policy applications_select on applications to authenticated;
alter policy applications_write on applications to authenticated;
