-- 0010_public_campus_chapters.test.sql
-- Public campus finder. Anonymous visitors see institutions with an active
-- chapter, and nothing else from the campus tables.

\set ON_ERROR_STOP 1

-- One transaction, rolled back at the end, so the seed is left as it was.
begin;

-- Setup as postgres: one institution whose chapter is only approved, and one
-- with no chapter. Neither may be public.
insert into institutions (id, name, city) values
  ('10100000-0000-0000-0000-000000000001', 'Approved Only University', 'Testville'),
  ('10100000-0000-0000-0000-000000000003', 'No Chapter University', 'Testville');
insert into departments (id, name, kind) values
  ('10100000-0000-0000-0000-000000000011', 'Approved Only Campus Chapter', 'campus_chapter');
insert into campus_chapters (id, department_id, institution_id, status) values
  ('10100000-0000-0000-0000-000000000021',
   '10100000-0000-0000-0000-000000000011',
   '10100000-0000-0000-0000-000000000001', 'approved');

-- An active chapter cannot be inserted without its eight gates, so archive
-- the department of one seeded active chapter instead. That institution must
-- drop out of the public list. The rollback restores it.
create temp table archived_institution as
select c.institution_id as id
from campus_chapters c
join departments d on d.id = c.department_id
where c.status = 'active' and d.archived_at is null
  and not exists (
    select 1 from campus_chapters other
    where other.institution_id = c.institution_id and other.id <> c.id
  )
limit 1;
grant select on archived_institution to anon, authenticated;

update departments set archived_at = now()
where id = (
  select c.department_id from campus_chapters c
  where c.institution_id = (select id from archived_institution)
);

\echo '--- TEST 1: anon sees exactly the institutions with an active, unarchived chapter'
set local role anon;
do $$
declare
  seen int;
  expected int;
begin
  select count(*) into seen from institutions;
  reset role;
  select count(distinct c.institution_id) into expected
  from campus_chapters c
  join departments d on d.id = c.department_id
  where c.status = 'active' and d.archived_at is null;
  set local role anon;
  if seen <> expected then
    raise exception 'FAIL: anon saw % institutions, expected %', seen, expected;
  end if;
  if expected = 0 then
    raise exception 'FAIL: the seed has no active chapter, so this test proves nothing';
  end if;
  raise notice 'PASS: anon sees % institutions with active chapters', seen;
end;
$$;

\echo '--- TEST 2: approved-only, archived and chapterless institutions stay hidden'
do $$
begin
  if (select count(*) from archived_institution) <> 1 then
    raise exception 'FAIL: setup found no seeded active chapter to archive';
  end if;
  if exists (
    select 1 from institutions where id in (
      '10100000-0000-0000-0000-000000000001',
      '10100000-0000-0000-0000-000000000003'
    )
    or id = (select id from archived_institution)
  ) then
    raise exception 'FAIL: anon saw an institution without an active, unarchived chapter';
  end if;
  raise notice 'PASS: non-public institutions hidden';
end;
$$;

\echo '--- TEST 3: anon cannot read institution columns outside id, name and city'
do $$
begin
  perform created_at from institutions limit 1;
  raise exception 'FAIL: anon read institutions.created_at';
exception when insufficient_privilege then
  raise notice 'PASS: created_at refused';
end;
$$;

\echo '--- TEST 4: anon cannot read campus_chapters at all'
do $$
begin
  perform id from campus_chapters limit 1;
  raise exception 'FAIL: anon read campus_chapters';
exception when insufficient_privilege then
  raise notice 'PASS: campus_chapters refused';
end;
$$;

\echo '--- TEST 5: anon cannot write institutions'
do $$
begin
  insert into institutions (name, city) values ('Visitor University', 'Nowhere');
  raise exception 'FAIL: anon inserted an institution';
exception when insufficient_privilege then
  raise notice 'PASS: anon insert refused';
end;
$$;

\echo '--- TEST 6: signed-in staff still see every institution, policy unchanged'
reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-1111-1111-100000000002', 'role', 'authenticated')::text,
  true
);
set local role authenticated;
do $$
begin
  if not exists (
    select 1 from institutions where id = '10100000-0000-0000-0000-000000000001'
  ) then
    raise exception 'FAIL: the coordinator lost sight of an approved-only institution';
  end if;
  raise notice 'PASS: coordinator still sees non-public institutions';
end;
$$;

reset role;
rollback;

\echo '--- ALL 0010 TESTS PASSED'
