-- 0012_cohort_dates_admin.test.sql
-- Coordinators set a cohort's application window; nobody else can.

\set ON_ERROR_STOP 1

-- One transaction, rolled back at the end, so the seed is left as it was.
begin;

-- Impersonate by id, even if a developer has linked their own BTE ID.
update people set auth_user_id = id
where id in (
  '11111111-1111-1111-1111-100000000002',
  '11111111-1111-1111-1111-100000000003'
);

\echo '--- TEST 1: the program coordinator sets the 2027 Cohort window'
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-1111-1111-100000000002', 'role', 'authenticated')::text,
  true
);
set local role authenticated;
do $$
declare
  changed int;
begin
  update cohorts
  set applications_open_at = '2027-01-04', applications_close_at = '2027-02-15'
  where id = '44444444-4444-4444-4444-400000000003';
  get diagnostics changed = row_count;
  if changed <> 1 then
    raise exception 'FAIL: the coordinator changed % cohorts, expected 1', changed;
  end if;
  raise notice 'PASS: coordinator set the window';
end;
$$;

\echo '--- TEST 2: a window that closes before it opens is refused'
do $$
begin
  update cohorts
  set applications_open_at = '2027-03-01', applications_close_at = '2027-02-01'
  where id = '44444444-4444-4444-4444-400000000003';
  raise exception 'FAIL: a backwards window was saved';
exception when check_violation then
  raise notice 'PASS: backwards window refused';
end;
$$;

\echo '--- TEST 3: someone without cohorts update changes nothing'
reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-1111-1111-100000000003', 'role', 'authenticated')::text,
  true
);
set local role authenticated;
do $$
declare
  changed int;
begin
  update cohorts
  set applications_open_at = '2020-01-01'
  where id = '44444444-4444-4444-4444-400000000003';
  get diagnostics changed = row_count;
  if changed <> 0 then
    raise exception 'FAIL: a person without permission changed % cohorts', changed;
  end if;
  raise notice 'PASS: no permission, no change';
end;
$$;

\echo '--- TEST 4: visitors still cannot change a cohort'
reset role;
set local role anon;
do $$
begin
  update cohorts set applications_open_at = '2020-01-01';
  raise exception 'FAIL: anon updated cohorts';
exception when insufficient_privilege then
  raise notice 'PASS: anon refused';
end;
$$;

reset role;
rollback;

\echo '--- ALL 0012 TESTS PASSED'
