-- 0008_chapter_writes.test.sql
-- Chapters write path. Never run as postgres past the setup block.
-- Run inside a transaction to try the draft without keeping it:
--   begin; \i db/migrations/0008_chapter_writes.sql
--   \i db/tests/0008_chapter_writes.test.sql; rollback;

\set ON_ERROR_STOP 1

-- One transaction, rolled back at the end: the claims set by as_person are
-- transaction-local, and nothing this test writes is kept.
begin;

create or replace function pg_temp.as_person(uid uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', uid::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', uid::text, 'role', 'authenticated')::text,
    true
  );
end;
$$;

-- Setup as postgres: a fresh institution with an approved chapter and an
-- empty checklist, so the seed chapters are never touched.
reset role;
insert into institutions (id, name, city)
values ('99999999-0000-0000-0000-000000000001', 'Test University', 'Test');
insert into departments (id, name, kind)
values ('99999999-0000-0000-0000-000000000002', 'Test Campus Chapter', 'campus_chapter');
insert into campus_chapters (id, department_id, institution_id, status)
values ('99999999-0000-0000-0000-000000000003',
        '99999999-0000-0000-0000-000000000002',
        '99999999-0000-0000-0000-000000000001', 'approved');
insert into chapter_approvals (chapter_id)
values ('99999999-0000-0000-0000-000000000003');

\echo '--- TEST 1: coordinator records a fellowship and opens an approach'
select pg_temp.as_person('11111111-1111-1111-1111-100000000002');
set role authenticated;
insert into fellowships (id, institution_id, name)
values ('99999999-0000-0000-0000-000000000004',
        '99999999-0000-0000-0000-000000000001', 'Test Fellowship');
insert into fellowship_approaches (fellowship_id, institution_id, opened_by, window_closes_at)
values ('99999999-0000-0000-0000-000000000004',
        '99999999-0000-0000-0000-000000000001',
        '11111111-1111-1111-1111-100000000002', current_date + 14);

\echo '--- TEST 2: a second live approach on the same institution is refused'
do $$
begin
  insert into fellowship_approaches (fellowship_id, institution_id, opened_by, window_closes_at)
  values ('99999999-0000-0000-0000-000000000004',
          '99999999-0000-0000-0000-000000000001',
          '11111111-1111-1111-1111-100000000002', current_date + 14);
  raise exception 'FAIL: second live approach was allowed';
exception when unique_violation then
  raise notice 'PASS: second live approach refused';
end;
$$;

\echo '--- TEST 3: an approach cannot be opened in someone else''s name'
do $$
begin
  update fellowship_approaches set outcome = 'declined', closed_at = current_date
  where institution_id = '99999999-0000-0000-0000-000000000001';
  insert into fellowship_approaches (fellowship_id, institution_id, opened_by, window_closes_at)
  values ('99999999-0000-0000-0000-000000000004',
          '99999999-0000-0000-0000-000000000001',
          '11111111-1111-1111-1111-100000000001', current_date + 14);
  raise exception 'FAIL: approach opened in another name';
exception when insufficient_privilege then
  raise notice 'PASS: approach must be opened by the caller';
end;
$$;

\echo '--- TEST 4: confirming a gate stamps the real confirmer, not a typed one'
update chapter_approvals
set gate1_people = true,
    gate1_confirmed_by = '11111111-1111-1111-1111-100000000001'
where chapter_id = '99999999-0000-0000-0000-000000000003';
do $$
begin
  if (select gate1_confirmed_by from chapter_approvals
      where chapter_id = '99999999-0000-0000-0000-000000000003')
     is distinct from '11111111-1111-1111-1111-100000000002' then
    raise exception 'FAIL: gate 1 confirmer was not stamped from the session';
  end if;
  raise notice 'PASS: gate 1 stamped with the coordinator';
end;
$$;

\echo '--- TEST 5: coordinator cannot confirm gate 8, even with 1 to 7 clear'
update chapter_approvals
set gate2_selection = true, gate3_fellowship = true, gate4_venue = true,
    gate5_commitment = true, gate6_onboarding = true, gate7_systems = true
where chapter_id = '99999999-0000-0000-0000-000000000003';
do $$
begin
  update chapter_approvals set gate8_letter = true
  where chapter_id = '99999999-0000-0000-0000-000000000003';
  raise exception 'FAIL: coordinator confirmed gate 8';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'PASS: gate 8 refused for the coordinator';
end;
$$;

\echo '--- TEST 6: coordinator cannot close a chapter'
do $$
begin
  update campus_chapters set status = 'closed'
  where id = '99999999-0000-0000-0000-000000000003';
  raise exception 'FAIL: coordinator closed a chapter';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'PASS: closure refused for the coordinator';
end;
$$;

\echo '--- TEST 7: founder cannot confirm gate 8 before gates 1 to 7'
reset role;
update chapter_approvals set gate7_systems = false
where chapter_id = '99999999-0000-0000-0000-000000000003';
select pg_temp.as_person('11111111-1111-1111-1111-100000000001');
set role authenticated;
do $$
begin
  update chapter_approvals set gate8_letter = true
  where chapter_id = '99999999-0000-0000-0000-000000000003';
  raise exception 'FAIL: gate 8 confirmed with gate 7 open';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'PASS: gate 8 must come last';
end;
$$;

\echo '--- TEST 8: founder confirms gate 8 last, and it is audited'
update chapter_approvals set gate7_systems = true
where chapter_id = '99999999-0000-0000-0000-000000000003';
update chapter_approvals set gate8_letter = true
where chapter_id = '99999999-0000-0000-0000-000000000003';
reset role;
do $$
begin
  if not (select all_gates_clear from chapter_approvals
          where chapter_id = '99999999-0000-0000-0000-000000000003') then
    raise exception 'FAIL: gates not all clear';
  end if;
  if not exists (
    select 1 from audit_log
    where action = 'gate_confirmed'
      and entity_id = '99999999-0000-0000-0000-000000000003'
      and (metadata ->> 'gate')::int = 8
      and actor_id = '11111111-1111-1111-1111-100000000001'
  ) then
    raise exception 'FAIL: gate 8 confirmation not audited';
  end if;
  raise notice 'PASS: gate 8 confirmed by the founder and audited';
end;
$$;

\echo '--- TEST 9: a campus lead cannot record a fellowship'
select pg_temp.as_person('11111111-1111-1111-1111-100000000003');
set role authenticated;
do $$
begin
  insert into fellowships (institution_id, name)
  values ('99999999-0000-0000-0000-000000000001', 'Lead Fellowship');
  raise exception 'FAIL: campus lead recorded a fellowship';
exception when insufficient_privilege then
  raise notice 'PASS: campus lead refused';
end;
$$;
reset role;

rollback;

\echo '--- ALL 0008 TESTS PASSED'
