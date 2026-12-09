-- 0011_campus_application_start.test.sql
-- Public lead application. Visitors read cohort dates, a BTE ID sign-in is
-- needed to start, and eligibility is checked when a draft is submitted.

\set ON_ERROR_STOP 1

-- One transaction, rolled back at the end, so the seed is left as it was.
begin;

-- Setup as postgres. Every cohort starts closed. The coordinator is
-- impersonated by id, so make sure their record is linked that way even if
-- a developer has linked their own BTE ID to it locally.
update cohorts
set applications_open_at = current_date - 30,
    applications_close_at = current_date - 1
where status in ('planned', 'active');
update people set auth_user_id = id
where id = '11111111-1111-1111-1111-100000000002';

\echo '--- TEST 1: anon reads open and upcoming cohorts, and only their public columns'
set local role anon;
do $$
begin
  if not exists (select 1 from cohorts where name = '2027 Cohort') then
    raise exception 'FAIL: anon cannot see the planned cohort';
  end if;
  if exists (select 1 from cohorts where status = 'completed') then
    raise exception 'FAIL: anon saw a completed cohort';
  end if;
  begin
    perform chapters_cap from cohorts limit 1;
    raise exception 'FAIL: anon read cohorts.chapters_cap';
  exception when insufficient_privilege then
    null;
  end;
  raise notice 'PASS: anon reads cohort name and dates only';
end;
$$;

\echo '--- TEST 2: anon cannot start an application'
do $$
begin
  perform start_campus_application('Visitor', 'visitor@example.com', 'Visitor University', 'Lagos');
  raise exception 'FAIL: anon started an application';
exception when insufficient_privilege then
  raise notice 'PASS: anon refused';
end;
$$;

\echo '--- TEST 3: a signed-in student cannot start while every cohort is closed'
reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '01100000-0000-0000-0000-0000000000a1', 'role', 'authenticated')::text,
  true
);
set local role authenticated;
do $$
begin
  perform start_campus_application('Tolu Ade', 'tolu@example.com', 'Lagos State University', 'Lagos');
  raise exception 'FAIL: started an application with no cohort open';
exception when raise_exception then
  if sqlerrm <> 'Applications are closed.' then
    raise;
  end if;
  raise notice 'PASS: closed cohort refused';
end;
$$;

\echo '--- TEST 4: with a cohort open, starting creates a pending person and one draft'
reset role;
update cohorts
set applications_open_at = current_date - 1,
    applications_close_at = current_date + 30
where id = '44444444-4444-4444-4444-400000000003';
set local role authenticated;
do $$
declare
  first_id uuid;
  second_id uuid;
begin
  first_id := start_campus_application('Tolu Ade', 'tolu@example.com', 'Lagos State University', 'Lagos');
  second_id := start_campus_application('Tolu Ade', 'tolu@example.com', 'Lagos State University', 'Lagos');
  if first_id is distinct from second_id then
    raise exception 'FAIL: a second start made a second draft';
  end if;
  if not exists (
    select 1 from applications
    where id = first_id and status = 'draft'
      and cohort_id = '44444444-4444-4444-4444-400000000003'
      and institution_id is null and campus_name = 'Lagos State University'
  ) then
    raise exception 'FAIL: the applicant cannot read their draft in the open cohort';
  end if;
  if not exists (
    select 1 from people
    where id = current_person_id() and status = 'pending' and kind = 'community'
  ) then
    raise exception 'FAIL: no pending community person was created';
  end if;
  raise notice 'PASS: one draft, pending person';
end;
$$;

\echo '--- TEST 5: an applicant cannot insert an application directly'
do $$
begin
  insert into applications (cohort_id, campus_name, lead_person_id)
  values ('44444444-4444-4444-4444-400000000003', 'Elsewhere', current_person_id());
  raise exception 'FAIL: applicant inserted directly';
exception when raise_exception then
  if sqlerrm not like 'Start an application%' then
    raise;
  end if;
  raise notice 'PASS: direct insert refused';
end;
$$;

\echo '--- TEST 6: an applicant cannot move a draft to anything but submitted'
do $$
begin
  update applications set status = 'offered' where lead_person_id = current_person_id();
  raise exception 'FAIL: applicant offered themselves a place';
exception when raise_exception then
  if sqlerrm <> 'An applicant can only submit a draft.' then
    raise;
  end if;
  raise notice 'PASS: self-offer refused';
end;
$$;

\echo '--- TEST 7: an incomplete draft cannot be submitted, and says what is missing'
do $$
begin
  update applications set status = 'submitted' where lead_person_id = current_person_id();
  raise exception 'FAIL: incomplete draft submitted';
exception when raise_exception then
  if sqlerrm not like 'Add your graduation year, what you have built or led%' then
    raise;
  end if;
  raise notice 'PASS: missing fields named';
end;
$$;

update applications set
  campus_city = 'Lagos',
  track_record = 'Ran a weekly build club for a year.',
  answer_problem = 'Students graduate without shipping anything.',
  answer_faith_method = 'We pray, plan and build in the open.',
  answer_failure = 'A club I started stalled when I stopped showing up.',
  availability_note = 'Weekday evenings and Saturdays.',
  assistant_name = 'Chidi Obi',
  assistant_email = 'chidi@example.com'
where lead_person_id = current_person_id();

\echo '--- TEST 8: a lead who graduates before the cohort ends is not eligible'
do $$
begin
  update applications set lead_graduation_year = 2026, assistant_graduation_year = 2028, status = 'submitted'
  where lead_person_id = current_person_id();
  raise exception 'FAIL: lead graduating mid cohort submitted';
exception when raise_exception then
  if sqlerrm not like 'The lead must graduate in 2027 or later%' then
    raise;
  end if;
  raise notice 'PASS: early lead refused';
end;
$$;

\echo '--- TEST 9: an assistant who cannot take over is not eligible'
do $$
begin
  update applications set lead_graduation_year = 2027, assistant_graduation_year = 2027, status = 'submitted'
  where lead_person_id = current_person_id();
  raise exception 'FAIL: assistant graduating with the cohort submitted';
exception when raise_exception then
  if sqlerrm not like 'The assistant must graduate in 2028 or later%' then
    raise;
  end if;
  raise notice 'PASS: early assistant refused';
end;
$$;

\echo '--- TEST 10: lead and assistant in the same year group are not eligible'
do $$
begin
  update applications set lead_graduation_year = 2029, assistant_graduation_year = 2029, status = 'submitted'
  where lead_person_id = current_person_id();
  raise exception 'FAIL: same year group submitted';
exception when raise_exception then
  if sqlerrm <> 'The lead and assistant must be in different year groups.' then
    raise;
  end if;
  raise notice 'PASS: same year group refused';
end;
$$;

\echo '--- TEST 11: an eligible pair submits, and the draft is then locked'
do $$
begin
  update applications set lead_graduation_year = 2027, assistant_graduation_year = 2028, status = 'submitted'
  where lead_person_id = current_person_id();
  if not exists (
    select 1 from applications
    where lead_person_id = current_person_id()
      and status = 'submitted' and submitted_at is not null
  ) then
    raise exception 'FAIL: eligible pair did not submit';
  end if;
  begin
    update applications set track_record = 'Changed after submitting.'
    where lead_person_id = current_person_id();
    raise exception 'FAIL: applicant edited a submitted application';
  exception when raise_exception then
    if sqlerrm not like 'This application has been submitted%' then
      raise;
    end if;
  end;
  raise notice 'PASS: submitted and locked';
end;
$$;

\echo '--- TEST 12: a draft cannot be submitted after the window closes'
reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '01100000-0000-0000-0000-0000000000a2', 'role', 'authenticated')::text,
  true
);
set local role authenticated;
select start_campus_application('Ngozi Eze', 'ngozi@example.com', 'University of Ibadan', 'Ibadan') is not null as started;
update applications set
  track_record = 'Led a hackathon team.',
  answer_problem = 'p', answer_faith_method = 'f', answer_failure = 'x',
  availability_note = 'Evenings', lead_graduation_year = 2028
where lead_person_id = current_person_id();
reset role;
update cohorts set applications_close_at = current_date - 1
where id = '44444444-4444-4444-4444-400000000003';
set local role authenticated;
do $$
begin
  update applications set status = 'submitted' where lead_person_id = current_person_id();
  raise exception 'FAIL: submitted after the window closed';
exception when raise_exception then
  if sqlerrm <> 'Applications for this cohort are closed.' then
    raise;
  end if;
  raise notice 'PASS: late submit refused';
end;
$$;

\echo '--- TEST 13: the coordinator still moves a submitted application on'
reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-1111-1111-100000000002', 'role', 'authenticated')::text,
  true
);
set local role authenticated;
do $$
declare
  moved int;
begin
  update applications set status = 'under_review'
  where campus_name = 'Lagos State University' and status = 'submitted';
  get diagnostics moved = row_count;
  if moved <> 1 then
    raise exception 'FAIL: the coordinator moved % applications, expected 1', moved;
  end if;
  raise notice 'PASS: coordinator moved the application to review';
end;
$$;

reset role;
rollback;

\echo '--- ALL 0011 TESTS PASSED'
