-- 0008_chapter_writes.sql
-- DRAFT FOR FOUNDATION REVIEW. Not applied. Written at the user's request
-- on 2026-11-29 so the chapters slice can record fellowships, approaches,
-- gates and open-meeting confirmations. Today those tables are read only.
--
-- Covers journeys C3 to C6 and C16 to C19 (docs/JOURNEYS.md).
-- Rules: docs/RBAC.md sections 5, 6, 10 and 11; docs/SLICE_BRIEFS.md "chapters".
--
-- Out of scope: fellowship scorecards and every applications table. Those
-- belong with the applications slice in a separate migration.

-- ============================================================
-- 1. Permission catalogue. Data, not code (RBAC.md section 9).
--    Program coordinator holds "all Campus modules except sign"
--    (RBAC.md section 6). The coordinator membership role mirrors it.
-- ============================================================

insert into role_permissions (role, module, operation, scope)
select role, module, operation, 'global'
from (values
  ('program_coordinator', 'fellowships', 'create'),
  ('program_coordinator', 'fellowships', 'update'),
  ('program_coordinator', 'chapters', 'create'),
  ('coordinator', 'fellowships', 'create'),
  ('coordinator', 'fellowships', 'update'),
  ('coordinator', 'chapters', 'create')
) as grants(role, module, operation)
where not exists (
  select 1 from role_permissions rp
  where rp.role::text = grants.role
    and rp.module = grants.module
    and rp.operation = grants.operation
);

-- ============================================================
-- 2. Write policies. Every policy begins with is_active().
-- ============================================================

create policy institutions_insert on institutions
  for insert
  with check (is_active() and has_permission('fellowships', 'create'));

create policy institutions_update on institutions
  for update
  using (is_active() and has_permission('fellowships', 'update'))
  with check (is_active() and has_permission('fellowships', 'update'));

create policy fellowships_insert on fellowships
  for insert
  with check (is_active() and has_permission('fellowships', 'create'));

create policy fellowships_update on fellowships
  for update
  using (is_active() and has_permission('fellowships', 'update'))
  with check (is_active() and has_permission('fellowships', 'update'));

-- An approach is opened in the opener's own name. The partial unique index
-- fellowship_one_live_approach_per_institution still enforces peer risk.
create policy fellowship_approaches_insert on fellowship_approaches
  for insert
  with check (
    is_active()
    and has_permission('fellowships', 'create')
    and opened_by = current_person_id()
  );

create policy fellowship_approaches_update on fellowship_approaches
  for update
  using (is_active() and has_permission('fellowships', 'update'))
  with check (is_active() and has_permission('fellowships', 'update'));

create policy campus_chapters_insert on campus_chapters
  for insert
  with check (is_active() and has_permission('chapters', 'create'));

create policy chapter_approvals_insert on chapter_approvals
  for insert
  with check (is_active() and has_permission('chapters', 'create'));

create policy chapter_approvals_update on chapter_approvals
  for update
  using (is_active() and has_permission('approvals', 'confirm_gate'))
  with check (is_active() and has_permission('approvals', 'confirm_gate'));

create policy open_meeting_confirmations_insert on open_meeting_confirmations
  for insert
  with check (is_active() and has_permission('chapters', 'update'));

create policy open_meeting_confirmations_update on open_meeting_confirmations
  for update
  using (is_active() and has_permission('chapters', 'update'))
  with check (is_active() and has_permission('chapters', 'update'));

-- ============================================================
-- 3. Gate confirmation. Who and when are stamped by the database, so they
--    cannot be typed in. Gate 8 is the founder's alone and comes last
--    (DATA_MODEL.md chapter_approvals; SLICE_BRIEFS.md chapters).
-- ============================================================

create or replace function stamp_gate_confirmations()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  n int;
  was_true boolean;
  now_true boolean;
  old_row jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  new_row jsonb := to_jsonb(new);
  flags text[] := array[
    'gate1_people', 'gate2_selection', 'gate3_fellowship', 'gate4_venue',
    'gate5_commitment', 'gate6_onboarding', 'gate7_systems', 'gate8_letter'
  ];
begin
  if is_bootstrap_role() then
    return new;
  end if;

  for n in 1..8 loop
    was_true := coalesce((old_row ->> flags[n])::boolean, false);
    now_true := coalesce((new_row ->> flags[n])::boolean, false);

    if now_true and not was_true then
      if n = 8 then
        if not has_platform_role('founder') then
          raise exception 'Only the founder confirms gate 8, the fellowship letter';
        end if;
        if not (new.gate1_people and new.gate2_selection and new.gate3_fellowship
                and new.gate4_venue and new.gate5_commitment
                and new.gate6_onboarding and new.gate7_systems) then
          raise exception 'Gate 8 is confirmed last. Confirm gates 1 to 7 first';
        end if;
      end if;
      new_row := new_row
        || jsonb_build_object(format('gate%s_confirmed_at', n), now())
        || jsonb_build_object(format('gate%s_confirmed_by', n), current_person_id());
    elsif was_true and not now_true then
      -- Reopening a gate is allowed and audited; its stamp is cleared.
      new_row := new_row
        || jsonb_build_object(format('gate%s_confirmed_at', n), null)
        || jsonb_build_object(format('gate%s_confirmed_by', n), null);
    else
      -- An unchanged gate keeps its original stamp.
      new_row := new_row
        || jsonb_build_object(
             format('gate%s_confirmed_at', n),
             old_row -> format('gate%s_confirmed_at', n))
        || jsonb_build_object(
             format('gate%s_confirmed_by', n),
             old_row -> format('gate%s_confirmed_by', n));
    end if;
  end loop;

  new := jsonb_populate_record(new, new_row);
  return new;
end;
$$;

create trigger chapter_approvals_stamp_gates
  before insert or update on chapter_approvals
  for each row execute function stamp_gate_confirmations();

-- ============================================================
-- 4. Audit. Gate confirmations and chapter status changes
--    (RBAC.md section 11).
-- ============================================================

create or replace function audit_gate_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
  flags text[] := array[
    'gate1_people', 'gate2_selection', 'gate3_fellowship', 'gate4_venue',
    'gate5_commitment', 'gate6_onboarding', 'gate7_systems', 'gate8_letter'
  ];
  was_true boolean;
  now_true boolean;
begin
  for n in 1..8 loop
    was_true := coalesce((to_jsonb(old) ->> flags[n])::boolean, false);
    now_true := coalesce((to_jsonb(new) ->> flags[n])::boolean, false);
    if was_true is distinct from now_true then
      insert into audit_log (actor_id, action, entity, entity_id, metadata)
      values (
        current_person_id(),
        case when now_true then 'gate_confirmed' else 'gate_reopened' end,
        'chapter_approvals',
        new.chapter_id,
        jsonb_build_object('gate', n)
      );
    end if;
  end loop;
  return new;
end;
$$;

create trigger chapter_approvals_audit
  after update on chapter_approvals
  for each row execute function audit_gate_change();

create or replace function audit_chapter_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status then
    insert into audit_log (actor_id, action, entity, entity_id, metadata)
    values (
      current_person_id(),
      'chapter_status_change',
      'campus_chapters',
      new.id,
      jsonb_build_object('from_status', old.status, 'to_status', new.status)
    );
  end if;
  return new;
end;
$$;

create trigger campus_chapters_status_audit
  after update on campus_chapters
  for each row execute function audit_chapter_status_change();

-- ============================================================
-- 5. Closing a chapter is the founder's alone (RBAC.md section 6;
--    DATA_MODEL.md section 5: the coordinator writes everything
--    except gate 8 and chapter closure).
-- ============================================================

create or replace function enforce_founder_closes_chapter()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if is_bootstrap_role() then
    return new;
  end if;
  if new.status = 'closed' and old.status is distinct from 'closed'
     and not has_platform_role('founder') then
    raise exception 'Only the founder can close a chapter';
  end if;
  return new;
end;
$$;

create trigger campus_chapters_founder_closes
  before update of status on campus_chapters
  for each row execute function enforce_founder_closes_chapter();
