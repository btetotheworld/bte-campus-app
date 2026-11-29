-- 0009_public_foundation.test.sql
-- Public profiles and department publication (issue #60).
-- Never run as postgres for the access checks: superuser bypasses RLS.
-- Runs inside one transaction and rolls back, so it leaves no residue.

\set ON_ERROR_STOP 1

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

create or replace function pg_temp.as_visitor()
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

do $$
begin
  if to_regprocedure('public.is_public_person(uuid)') is null then
    raise exception 'is_public_person is missing. Apply 0009_public_foundation.sql';
  end if;
end;
$$;

-- Fixtures, written as postgres.
-- Ada    ...001 verified team, BTE Campus Team. Opts in.
-- Emeka  ...002 verified team, BTE Campus Team. Does not opt in.
-- Chidi  ...005 verified community. Opts in, must stay invisible.
-- Pending team volunteer. Opts in, must stay invisible.
-- BTE Campus Team ...500000000001 published.
-- BTE Design Guild ...500000000007 archived and published, must stay invisible.
-- BTE Data Team ...900000000004 not published.

update departments set published_at = now()
where id in (
  '55555555-5555-5555-5555-500000000001',
  '55555555-5555-5555-5555-500000000007'
);
update departments set published_at = null
where id = '55555555-5555-5555-5555-900000000004';

update people set public_profile_at = now(), bio = 'Founder of BTE.'
where id in (
  '11111111-1111-1111-1111-100000000001',
  '11111111-1111-1111-1111-100000000005'
);
update people set public_profile_at = null
where id = '11111111-1111-1111-1111-100000000002';

insert into people (id, full_name, email, phone, status, kind, public_profile_at)
values (
  'aaaaaaaa-0000-0000-0000-000000000960',
  'Pending Public Volunteer',
  'pending.public@example.org',
  '+234 800 000 0960',
  'pending',
  'team',
  now()
);

insert into memberships (person_id, department_id, role)
values
  ('aaaaaaaa-0000-0000-0000-000000000960', '55555555-5555-5555-5555-500000000001', 'member'),
  ('11111111-1111-1111-1111-100000000001', '55555555-5555-5555-5555-500000000007', 'member'),
  ('11111111-1111-1111-1111-100000000001', '55555555-5555-5555-5555-900000000004', 'member');

insert into memberships (person_id, department_id, role, started_at, ended_at)
values (
  '11111111-1111-1111-1111-100000000001',
  '55555555-5555-5555-5555-500000000001',
  'practitioner',
  current_date - 60,
  current_date - 30
);

insert into badges (person_id, badge)
values ('11111111-1111-1111-1111-100000000002', 'called')
on conflict (person_id, badge) do nothing;

\echo '--- TEST 1: visitors see only published, unarchived departments'
select pg_temp.as_visitor();
set local role anon;
do $$
declare
  visible uuid[];
begin
  select array_agg(id order by id) into visible from departments;
  if visible is distinct from array['55555555-5555-5555-5555-500000000001'::uuid] then
    raise exception 'Visitors saw departments %', visible;
  end if;
end;
$$;

\echo '--- TEST 2: visitors see only verified, opted-in team people'
do $$
declare
  visible uuid[];
begin
  select array_agg(id order by id) into visible from people;
  if visible is distinct from array['11111111-1111-1111-1111-100000000001'::uuid] then
    raise exception 'Visitors saw people %', visible;
  end if;
end;
$$;

\echo '--- TEST 3: visitors can read public fields but never contact or status'
do $$
declare
  col text;
begin
  perform id, full_name, bio, photo_url, social_links from people;

  foreach col in array array['email', 'phone', 'status', 'kind', 'auth_user_id', 'public_profile_at'] loop
    begin
      execute format('select %I from people limit 1', col);
      raise exception 'Visitors could read people.%', col;
    exception
      when insufficient_privilege then null;
    end;
  end loop;

  begin
    perform archived_at from departments;
    raise exception 'Visitors could read departments.archived_at';
  exception
    when insufficient_privilege then null;
  end;
end;
$$;

\echo '--- TEST 4: visitors see only current memberships between public rows'
do $$
declare
  visible text[];
begin
  select array_agg(person_id::text || ':' || department_id::text || ':' || role::text order by role)
  into visible
  from memberships;

  if visible is distinct from array[
    '11111111-1111-1111-1111-100000000001:55555555-5555-5555-5555-500000000001:founder'
  ] then
    raise exception 'Visitors saw memberships %', visible;
  end if;

  begin
    perform ended_at from memberships;
    raise exception 'Visitors could read memberships.ended_at';
  exception
    when insufficient_privilege then null;
  end;
end;
$$;

\echo '--- TEST 5: visitors see badges only for public people'
do $$
begin
  if exists (
    select 1 from badges
    where person_id <> '11111111-1111-1111-1111-100000000001'
  ) then
    raise exception 'Visitors saw badges for a person who is not public';
  end if;
end;
$$;

\echo '--- TEST 6: visitors cannot read applications or write anything'
do $$
begin
  begin
    perform 1 from join_applications;
    raise exception 'Visitors could read join_applications';
  exception
    when insufficient_privilege then null;
  end;

  begin
    update people set full_name = 'Changed' where id = '11111111-1111-1111-1111-100000000001';
    raise exception 'Visitors could update people';
  exception
    when insufficient_privilege then null;
  end;

  begin
    insert into departments (name, kind) values ('Visitor team', 'team');
    raise exception 'Visitors could insert departments';
  exception
    when insufficient_privilege then null;
  end;
end;
$$;
reset role;

\echo '--- TEST 7: a signed-in community person gains nothing from the public policies'
select pg_temp.as_person('11111111-1111-1111-1111-100000000005');
set local role authenticated;
do $$
begin
  if exists (
    select 1 from people
    where id = '11111111-1111-1111-1111-100000000001'
  ) then
    raise exception 'A community member could read the public person''s full row';
  end if;
end;
$$;
reset role;

\echo '--- TEST 8: a person can turn on their own public profile'
select pg_temp.as_person('11111111-1111-1111-1111-100000000002');
set local role authenticated;
update people set public_profile_at = now()
where id = '11111111-1111-1111-1111-100000000002';
reset role;
do $$
begin
  if not exists (
    select 1 from people
    where id = '11111111-1111-1111-1111-100000000002'
      and public_profile_at is not null
  ) then
    raise exception 'Emeka could not opt in';
  end if;
end;
$$;

\echo '--- TEST 9: nobody can turn on someone else''s public profile'
select pg_temp.as_person('11111111-1111-1111-1111-100000000001');
set local role authenticated;
do $$
begin
  update people set public_profile_at = now()
  where id = '11111111-1111-1111-1111-100000000003';
  raise exception 'The founder opted Tobi in';
exception
  when insufficient_privilege then null;
end;
$$;

\echo '--- TEST 10: a People Manager can turn someone''s public profile off'
update people set public_profile_at = null
where id = '11111111-1111-1111-1111-100000000002';
reset role;
do $$
begin
  if exists (
    select 1 from people
    where id = '11111111-1111-1111-1111-100000000002'
      and public_profile_at is not null
  ) then
    raise exception 'The founder could not turn Emeka''s public profile off';
  end if;
end;
$$;

\echo '--- TEST 11: profile fields are validated'
do $$
begin
  begin
    update people set bio = repeat('a', 501)
    where id = '11111111-1111-1111-1111-100000000001';
    raise exception 'A 501 character bio was accepted';
  exception
    when check_violation then null;
  end;

  begin
    update people set photo_url = 'http://example.org/photo.png'
    where id = '11111111-1111-1111-1111-100000000001';
    raise exception 'A non-https photo URL was accepted';
  exception
    when check_violation then null;
  end;

  begin
    update people set social_links = array[
      'https://a.example', 'https://b.example', 'https://c.example',
      'https://d.example', 'https://e.example', 'https://f.example'
    ]
    where id = '11111111-1111-1111-1111-100000000001';
    raise exception 'Six social links were accepted';
  exception
    when check_violation then null;
  end;

  begin
    update people set social_links = array['javascript:alert(1)']
    where id = '11111111-1111-1111-1111-100000000001';
    raise exception 'A non-https social link was accepted';
  exception
    when check_violation then null;
  end;

  update people
  set photo_url = 'https://example.org/ada.png',
      social_links = array['https://www.linkedin.com/in/example']
  where id = '11111111-1111-1111-1111-100000000001';
end;
$$;

\echo '--- ALL 0009 TESTS PASSED'

rollback;
