-- db/seed.sql
-- Development seed data for the BTE platform.
--
-- One cohort, two chapters, and one person per access role documented in
-- docs/DATA_MODEL.md section 5 ("Access"):
--
--   founder        -> Ada Okafor       (platform-wide, everything)
--   coordinator    -> Emeka Chukwu     (everything in campus, except gate 8 / closure)
--   campus_lead    -> Tobi Adeyemi     (UNILAG chapter lead)
--   assistant_lead -> Ngozi Umeh       (UNILAG assistant lead)
--   practitioner   -> Chidi Eze        (UNILAG, read only)
--   member         -> Bisi Lawal       (UNILAG, own chapter + own submissions)
--   Applicant      -> Fatima Bello     (application only, no membership yet)
--
-- A second chapter (OAU) and a second member (Kunle / Grace / Ibrahim) exist
-- so cross-chapter isolation has something real to be tested against, and an
-- observer (Femi Bello) exists so the member/observer distinction in
-- chapter_members is exercised too.
--
-- Local sign-in (after `pnpm db:reset` creates matching auth.users):
--   email: the address on the person row
--   password: local-dev-password
-- That password is for the local Docker stack only. Never use it remotely.
--
-- Safe to run repeatedly against a freshly reset database: `pnpm run db:reset`
-- reapplies migrations then this file. It is not written to be idempotent
-- against a database that already has this seed in it.

begin;

-- ============================================================
-- People
-- ============================================================
-- kind: team = BTE volunteers, community = students and applicants (RBAC.md 3).
insert into people (id, full_name, email, status, kind) values
  ('11111111-1111-1111-1111-100000000001', 'Ada Okafor',     'ada.founder@example.org',       'verified',  'team'),
  ('11111111-1111-1111-1111-100000000002', 'Emeka Chukwu',   'emeka.coordinator@example.org', 'verified',  'team'),
  ('11111111-1111-1111-1111-100000000003', 'Tobi Adeyemi',   'tobi.lead@example.org',         'verified',  'team'),
  ('11111111-1111-1111-1111-100000000004', 'Ngozi Umeh',     'ngozi.assistant@example.org',   'verified',  'team'),
  ('11111111-1111-1111-1111-100000000005', 'Chidi Eze',      'chidi.practitioner@example.org','verified',  'community'),
  ('11111111-1111-1111-1111-100000000006', 'Bisi Lawal',     'bisi.member@example.org',       'verified',  'community'),
  ('11111111-1111-1111-1111-100000000007', 'Femi Bello',     'femi.observer@example.org',     'verified',  'community'),
  ('11111111-1111-1111-1111-100000000008', 'Kunle Afolabi',  'kunle.lead2@example.org',       'verified',  'team'),
  ('11111111-1111-1111-1111-100000000009', 'Grace Nwosu',    'grace.assistant2@example.org',  'verified',  'team'),
  ('11111111-1111-1111-1111-100000000010', 'Ibrahim Sule',   'ibrahim.member2@example.org',   'verified',  'community'),
  ('11111111-1111-1111-1111-100000000011', 'Fatima Bello',   'fatima.applicant@example.org',  'pending',   'community');

-- ============================================================
-- Campus module: institutions, fellowships, cohort
-- ============================================================
insert into institutions (id, name, city) values
  ('22222222-2222-2222-2222-200000000001', 'University of Lagos',              'Lagos'),
  ('22222222-2222-2222-2222-200000000002', 'Obafemi Awolowo University',       'Ile-Ife'),
  ('22222222-2222-2222-2222-200000000003', 'University of Ibadan',             'Ibadan');

insert into fellowships (id, institution_id, name, leader_name, leader_role, contact_email) values
  ('33333333-3333-3333-3333-300000000001', '22222222-2222-2222-2222-200000000001',
   'Household of Faith Chapel, Akoka', 'Pastor Yemi Adisa', 'Lead Pastor', 'contact@hofc-akoka.example.org'),
  ('33333333-3333-3333-3333-300000000002', '22222222-2222-2222-2222-200000000002',
   'Grace Assembly, Ile-Ife', 'Pastor John Bakare', 'Lead Pastor', 'contact@grace-ileife.example.org');

insert into cohorts (
  id, name, academic_year, applications_open_at, applications_close_at,
  interviews_from, interviews_to, outcomes_at, onboarding_call_at,
  chapters_cap, status
) values (
  '44444444-4444-4444-4444-400000000001', '2026 Cohort', '2025/2026',
  '2025-08-01', '2025-09-15',
  '2025-09-22', '2025-10-03', '2025-10-10', '2025-10-18 16:00:00+01',
  3, 'active'
);

-- ============================================================
-- Departments (a campus chapter is a department, see DATA_MODEL.md 1)
-- ============================================================
insert into departments (id, name, kind) values
  ('55555555-5555-5555-5555-500000000001', 'BTE Campus Team', 'team');

insert into departments (id, name, kind, parent_id) values
  ('55555555-5555-5555-5555-500000000002', 'UNILAG Campus Chapter', 'campus_chapter',
   '55555555-5555-5555-5555-500000000001'),
  ('55555555-5555-5555-5555-500000000003', 'OAU Campus Chapter', 'campus_chapter',
   '55555555-5555-5555-5555-500000000001');

-- ============================================================
-- Applications that led to the two chapters, plus one standing application
-- with no chapter yet: this is the Applicant row in the access table.
-- ============================================================
insert into applications (
  id, cohort_id, institution_id, lead_person_id, assistant_person_id,
  track_record, video_url, answer_problem, answer_faith_method, answer_failure,
  availability_note, status, submitted_at
) values
  ('66666666-6666-6666-6666-600000000001', '44444444-4444-4444-4444-400000000001',
   '22222222-2222-2222-2222-200000000001',
   '11111111-1111-1111-1111-100000000003', '11111111-1111-1111-1111-100000000004',
   'Ran a coding club for two years in the fellowship.', 'https://example.org/video/unilag',
   'Students graduate without ever having shipped anything real.',
   'Weekly build nights with a devotion tied to the craft, not bolted on.',
   'Tried this once without fellowship buy-in and it fizzled after a term.',
   'Available every Saturday afternoon, term-time.', 'offered', '2025-09-10 12:00:00+01'),
  ('66666666-6666-6666-6666-600000000002', '44444444-4444-4444-4444-400000000001',
   '22222222-2222-2222-2222-200000000002',
   '11111111-1111-1111-1111-100000000008', '11111111-1111-1111-1111-100000000009',
   'Led a fellowship media unit for a year.', 'https://example.org/video/oau',
   'No structured way for students to practice their craft with accountability.',
   'Pair students with practitioners already in the fellowship.',
   'Underestimated how much logistics a weekly meeting needs.',
   'Available weekday evenings.', 'offered', '2025-09-11 09:30:00+01'),
  ('66666666-6666-6666-6666-600000000003', '44444444-4444-4444-4444-400000000001',
   '22222222-2222-2222-2222-200000000003',
   '11111111-1111-1111-1111-100000000011', null,
   'Volunteers with the fellowship media team.', 'https://example.org/video/ui',
   'Still drafting this answer.', 'Still drafting this answer.', 'Still drafting this answer.',
   'Weekends only for now.', 'submitted', '2025-09-14 18:00:00+01');

insert into fellowship_scorecards (
  application_id, fellowship_id,
  ask_description, asked_on, replied_on, did_reply, did_show, was_done, delegation,
  reliability_result,
  score_media_unit, score_venue, score_open_meeting, score_size,
  venue_permanent, venue_power, venue_capacity, venue_safe_access, venue_seen, proposed_day_time,
  applicant_attends, applicant_role, close_relation_leads,
  recommendation, submitted_at
) values
  ('66666666-6666-6666-6666-600000000001', '33333333-3333-3333-3333-300000000001',
   'Asked the media unit to print and post 20 flyers.', '2025-08-20', '2025-08-22',
   true, true, true, 'Delegated to two unit members, both showed up.',
   'pass', 2, 3, 2, 2,
   true, true, 60, true, true, 'Saturdays, 4pm',
   true, 'Media unit volunteer', false,
   'Reliable fellowship, good venue, recommend approval.', '2025-08-25 10:00:00+01'),
  ('66666666-6666-6666-6666-600000000002', '33333333-3333-3333-3333-300000000002',
   'Asked the welfare unit to organise a meet-and-greet.', '2025-08-21', '2025-08-24',
   true, true, true, 'Delegated to welfare unit lead.',
   'pass', 2, 2, 3, 2,
   true, true, 45, true, true, 'Wednesdays, 6pm',
   false, null, false,
   'Reliable fellowship, recommend approval.', '2025-08-26 11:00:00+01');

-- ============================================================
-- The two chapters. Inserted as 'approved' first (the column default),
-- then moved to 'active' only after chapter_approvals exists and all eight
-- gates are set, exactly like db/tests/0001_invariants.test.sql exercises.
-- ============================================================
insert into campus_chapters (
  id, department_id, institution_id, fellowship_id, cohort_id,
  lead_person_id, assistant_person_id, launched_at
) values
  ('77777777-7777-7777-7777-700000000001', '55555555-5555-5555-5555-500000000002',
   '22222222-2222-2222-2222-200000000001', '33333333-3333-3333-3333-300000000001',
   '44444444-4444-4444-4444-400000000001',
   '11111111-1111-1111-1111-100000000003', '11111111-1111-1111-1111-100000000004',
   '2025-10-20'),
  ('77777777-7777-7777-7777-700000000002', '55555555-5555-5555-5555-500000000003',
   '22222222-2222-2222-2222-200000000002', '33333333-3333-3333-3333-300000000002',
   '44444444-4444-4444-4444-400000000001',
   '11111111-1111-1111-1111-100000000008', '11111111-1111-1111-1111-100000000009',
   '2025-10-20');

insert into chapter_approvals (
  chapter_id,
  gate1_people, gate2_selection, gate3_fellowship, gate4_venue,
  gate5_commitment, gate6_onboarding, gate7_systems, gate8_letter,
  gate1_confirmed_at, gate1_confirmed_by, gate2_confirmed_at, gate2_confirmed_by,
  gate3_confirmed_at, gate3_confirmed_by, gate4_confirmed_at, gate4_confirmed_by,
  gate5_confirmed_at, gate5_confirmed_by, gate6_confirmed_at, gate6_confirmed_by,
  gate7_confirmed_at, gate7_confirmed_by, gate8_confirmed_at, gate8_confirmed_by,
  outcome, decided_at, coordinator_id, countersigned_by
) values
  ('77777777-7777-7777-7777-700000000001',
   true, true, true, true, true, true, true, true,
   now(), '11111111-1111-1111-1111-100000000002', now(), '11111111-1111-1111-1111-100000000002',
   now(), '11111111-1111-1111-1111-100000000002', now(), '11111111-1111-1111-1111-100000000002',
   now(), '11111111-1111-1111-1111-100000000002', now(), '11111111-1111-1111-1111-100000000002',
   now(), '11111111-1111-1111-1111-100000000002', now(), '11111111-1111-1111-1111-100000000002',
   'approved', now(), '11111111-1111-1111-1111-100000000002', '11111111-1111-1111-1111-100000000001'),
  ('77777777-7777-7777-7777-700000000002',
   true, true, true, true, true, true, true, true,
   now(), '11111111-1111-1111-1111-100000000002', now(), '11111111-1111-1111-1111-100000000002',
   now(), '11111111-1111-1111-1111-100000000002', now(), '11111111-1111-1111-1111-100000000002',
   now(), '11111111-1111-1111-1111-100000000002', now(), '11111111-1111-1111-1111-100000000002',
   now(), '11111111-1111-1111-1111-100000000002', now(), '11111111-1111-1111-1111-100000000002',
   'approved', now(), '11111111-1111-1111-1111-100000000002', '11111111-1111-1111-1111-100000000001');

update campus_chapters set status = 'active'
where id in ('77777777-7777-7777-7777-700000000001', '77777777-7777-7777-7777-700000000002');

-- ============================================================
-- Memberships: this is where each access-table role actually lives.
-- ============================================================
insert into memberships (person_id, department_id, role) values
  ('11111111-1111-1111-1111-100000000001', '55555555-5555-5555-5555-500000000001', 'founder'),
  ('11111111-1111-1111-1111-100000000002', '55555555-5555-5555-5555-500000000001', 'coordinator'),
  ('11111111-1111-1111-1111-100000000003', '55555555-5555-5555-5555-500000000002', 'campus_lead'),
  ('11111111-1111-1111-1111-100000000004', '55555555-5555-5555-5555-500000000002', 'assistant_lead'),
  ('11111111-1111-1111-1111-100000000005', '55555555-5555-5555-5555-500000000002', 'practitioner'),
  ('11111111-1111-1111-1111-100000000006', '55555555-5555-5555-5555-500000000002', 'member'),
  ('11111111-1111-1111-1111-100000000007', '55555555-5555-5555-5555-500000000002', 'member'),
  ('11111111-1111-1111-1111-100000000008', '55555555-5555-5555-5555-500000000003', 'campus_lead'),
  ('11111111-1111-1111-1111-100000000009', '55555555-5555-5555-5555-500000000003', 'assistant_lead'),
  ('11111111-1111-1111-1111-100000000010', '55555555-5555-5555-5555-500000000003', 'member');
-- Fatima Bello (applicant) intentionally holds no membership: an applicant is
-- identified by having an application and nothing else, per DATA_MODEL.md 5.

-- Platform roles live in platform_roles, not on people. The first founder
-- grant is a bootstrap insert (postgres). Authenticated grants cannot
-- self-grant. See db/migrations/0002_rbac.sql.
insert into platform_roles (person_id, role, granted_by) values
  ('11111111-1111-1111-1111-100000000001', 'founder',
   '11111111-1111-1111-1111-100000000001'),
  ('11111111-1111-1111-1111-100000000002', 'program_coordinator',
   '11111111-1111-1111-1111-100000000001');

-- ============================================================
-- Chapter attendance roll. Femi Bello is seeded as an observer on purpose,
-- to exercise the member/observer split the submissions trigger checks.
-- ============================================================
insert into chapter_members (chapter_id, person_id, status) values
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000003', 'member'),
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000004', 'member'),
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000006', 'member'),
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000007', 'observer'),
  ('77777777-7777-7777-7777-700000000002', '11111111-1111-1111-1111-100000000008', 'member'),
  ('77777777-7777-7777-7777-700000000002', '11111111-1111-1111-1111-100000000009', 'member'),
  ('77777777-7777-7777-7777-700000000002', '11111111-1111-1111-1111-100000000010', 'member');

-- ============================================================
-- One term and one held meeting per chapter, with its report.
-- ============================================================
insert into terms (id, chapter_id, academic_year, term_number, dates_published_at) values
  ('88888888-8888-8888-8888-800000000001', '77777777-7777-7777-7777-700000000001',
   '2025/2026', 1, '2025-10-21 09:00:00+01'),
  ('88888888-8888-8888-8888-800000000002', '77777777-7777-7777-7777-700000000002',
   '2025/2026', 1, '2025-10-21 09:00:00+01');

insert into meetings (id, chapter_id, term_id, meeting_number, scheduled_for, format, status) values
  ('99999999-9999-9999-9999-900000000001', '77777777-7777-7777-7777-700000000001',
   '88888888-8888-8888-8888-800000000001', 1, '2025-11-01 16:00:00+01', 'ninety', 'held'),
  ('99999999-9999-9999-9999-900000000002', '77777777-7777-7777-7777-700000000002',
   '88888888-8888-8888-8888-800000000002', 1, '2025-11-05 18:00:00+01', 'ninety', 'held');

insert into meeting_reports (
  meeting_id, filed_by, attendance_total, first_timers,
  practitioner_block, practitioner_person_id, demonstrators, blocked, submissions_noted,
  shift_ran, shift_reason
) values
  ('99999999-9999-9999-9999-900000000001', '11111111-1111-1111-1111-100000000003',
   15, 3, 'Career talk on faithfulness in long, unglamorous building work.',
   '11111111-1111-1111-1111-100000000005',
   'Two members demoed a habit tracker they had been building.',
   'One member stuck on auth setup, paired with the assistant lead after the meeting.',
   'One submission noted for expo review.', 'full', null),
  ('99999999-9999-9999-9999-900000000002', '11111111-1111-1111-1111-100000000008',
   10, 2, 'Career talk on working with a difficult teammate.',
   null,
   'One member demoed a landing page.',
   'None reported.',
   'None yet this term.', 'shortened', 'Venue was double-booked, meeting ran sixty minutes instead of ninety.');

-- ============================================================
-- Build logs and a submission, to give the member role something to own.
-- ============================================================
insert into build_logs (chapter_id, person_id, term_id, kind, body) values
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000006',
   '88888888-8888-8888-8888-800000000001', 'shipped',
   'Shipped a v1 of my attendance tracker for the chapter.'),
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000007',
   '88888888-8888-8888-8888-800000000001', 'learned',
   'Learned how migrations work while following along with the build night.');

insert into submissions (id, chapter_id, person_id, title, description, status) values
  ('aaaaaaaa-1111-1111-1111-a00000000001', '77777777-7777-7777-7777-700000000001',
   '11111111-1111-1111-1111-100000000006', 'Chapter attendance tracker',
   'A small tool to log who showed up each week and flag first-timers.', 'in_review'),
  ('aaaaaaaa-1111-1111-1111-a00000000002', '77777777-7777-7777-7777-700000000002',
   '11111111-1111-1111-1111-100000000010', 'Landing page for the OAU chapter',
   'A one-page site introducing the chapter to prospective members.', 'submitted');

-- due_at is left unset so the reviews_default_window trigger fills it in at
-- now() + 21 days, the way it would for a real review.
insert into reviews (submission_id, reviewer_id) values
  ('aaaaaaaa-1111-1111-1111-a00000000001', '11111111-1111-1111-1111-100000000002');

-- Scores and a safety escalation exist so 0003 can prove they are hidden
-- from the applicant and from a campus lead.
insert into application_scores (
  application_id, reviewer_id,
  score_groundwork, score_track_record, score_written, score_video,
  score_pair, score_availability, score_technical, decision
) values (
  '66666666-6666-6666-6666-600000000003',
  '11111111-1111-1111-1111-100000000002',
  2, 2, 1, 2, 1, 2, 1, 'hold'
);

insert into interviews (
  application_id, interviewer_id, held_at,
  score_groundwork_holds, score_assistant_real, score_holds_room,
  score_escalates, score_works_in_system, score_honest,
  recommendation, scored_at
) values (
  '66666666-6666-6666-6666-600000000003',
  '11111111-1111-1111-1111-100000000002',
  '2025-09-20 10:00:00+01',
  2, 1, 2, 2, 1, 2,
  'Not yet', '2025-09-20 11:00:00+01'
);

insert into escalations (chapter_id, raised_by, category, body) values
  ('77777777-7777-7777-7777-700000000001',
   '11111111-1111-1111-1111-100000000003',
   'safety',
   'Synthetic safety record. Used only to prove RLS hides this from leads.');

-- ============================================================
-- Mock data for local browsing
-- ============================================================
-- Extra synthetic rows so every list, record, dashboard and empty state in
-- the app has something to render. Safe: all synthetic, no real rows.

-- Twelve more people, one per status and kind combination the UI branches on.
insert into people (id, full_name, email, phone, status, kind, graduation_year, year_group, verified_at) values
  ('11111111-1111-1111-1111-100000000012', 'Adaeze Nwankwo',  'adaeze.member@example.org',     '+2348030000012', 'verified', 'community', 2027, 2, now()),
  ('11111111-1111-1111-1111-100000000013', 'Seun Ogundipe',   'seun.member@example.org',       '+2348030000013', 'verified', 'community', 2028, 1, now()),
  ('11111111-1111-1111-1111-100000000014', 'Halima Yusuf',    'halima.observer@example.org',   '+2348030000014', 'verified', 'community', 2026, 3, now()),
  ('11111111-1111-1111-1111-100000000015', 'Tunde Balogun',   'tunde.member2@example.org',     '+2348030000015', 'verified', 'community', 2027, 2, now()),
  ('11111111-1111-1111-1111-100000000016', 'Chioma Obi',      'chioma.observer2@example.org',  null,             'verified', 'community', 2028, 1, now()),
  ('11111111-1111-1111-1111-100000000017', 'Musa Danjuma',    'musa.applicant@example.org',    '+2348030000017', 'pending',  'community', 2027, 2, null),
  ('11111111-1111-1111-1111-100000000018', 'Ifeanyi Eze',     'ifeanyi.applicant@example.org', null,             'pending',  'community', 2028, 1, null),
  ('11111111-1111-1111-1111-100000000019', 'Yetunde Adeleke', 'yetunde.hidden@example.org',    null,             'hidden',   'community', 2027, 2, now()),
  ('11111111-1111-1111-1111-100000000020', 'Nnamdi Okoro',    'nnamdi.lead3@example.org',      '+2348030000020', 'verified', 'team',      null, null, now()),
  ('11111111-1111-1111-1111-100000000021', 'Zainab Ali',      'zainab.assistant3@example.org', '+2348030000021', 'verified', 'team',      null, null, now()),
  ('11111111-1111-1111-1111-100000000022', 'Bukola Sanni',    'bukola.volunteer@example.org',  '+2348030000022', 'pending',  'team',      null, null, null),
  ('11111111-1111-1111-1111-100000000023', 'Peter Achebe',    'peter.inactive@example.org',    null,             'inactive', 'community', 2027, 2, now());

-- Two team departments and two archived ones, so the department list and the
-- archived view both have more than one row.
insert into departments (id, name, kind, parent_id) values
  ('55555555-5555-5555-5555-500000000004', 'University of Ibadan Campus Chapter', 'campus_chapter',
   '55555555-5555-5555-5555-500000000001'),
  ('55555555-5555-5555-5555-500000000005', 'BTE Product Team', 'team',
   '55555555-5555-5555-5555-500000000001'),
  ('55555555-5555-5555-5555-500000000006', 'BTE Media Team', 'team',
   '55555555-5555-5555-5555-500000000001'),
  ('55555555-5555-5555-5555-500000000007', 'BTE Design Guild', 'team',
   '55555555-5555-5555-5555-500000000001');

update departments set archived_at = '2025-12-01 10:00:00+01'
where id in ('55555555-5555-5555-5555-500000000006', '55555555-5555-5555-5555-500000000007');

insert into fellowships (id, institution_id, name, leader_name, leader_role, contact_email) values
  ('33333333-3333-3333-3333-300000000003', '22222222-2222-2222-2222-200000000003',
   'Chapel of Resurrection, UI', 'Pastor Dele Ajayi', 'Lead Pastor', 'contact@cor-ui.example.org');

-- A second, completed cohort, so cohort pickers and historical views have one.
insert into cohorts (
  id, name, academic_year, applications_open_at, applications_close_at,
  interviews_from, interviews_to, outcomes_at, onboarding_call_at,
  chapters_cap, status
) values (
  '44444444-4444-4444-4444-400000000002', '2025 Cohort', '2024/2025',
  '2024-08-01', '2024-09-15',
  '2024-09-22', '2024-10-03', '2024-10-10', '2024-10-18 16:00:00+01',
  3, 'completed'
);

-- Every application status the review screens branch on. Drafts carry no
-- submitted_at, conditionals carry a deadline, which the constraints enforce.
insert into applications (
  id, cohort_id, institution_id, lead_person_id, assistant_person_id,
  track_record, video_url, answer_problem, answer_faith_method, answer_failure,
  availability_note, status, submitted_at, conditional_deadline
) values
  ('66666666-6666-6666-6666-600000000004', '44444444-4444-4444-4444-400000000001',
   '22222222-2222-2222-2222-200000000003',
   '11111111-1111-1111-1111-100000000020', '11111111-1111-1111-1111-100000000021',
   'Taught a React study group for a year at UI.', 'https://example.org/video/ui-lead',
   'Students leave without a single shipped project.',
   'Build nights run on the Shift material with a short devotion.',
   'Ran an unstaffed workshop once and it collapsed halfway.',
   'Weekday evenings, term-time.', 'conditional', '2025-09-12 15:00:00+01', '2025-11-15'),
  ('66666666-6666-6666-6666-600000000005', '44444444-4444-4444-4444-400000000002',
   '22222222-2222-2222-2222-200000000001',
   '11111111-1111-1111-1111-100000000012', '11111111-1111-1111-1111-100000000013',
   'Helped run the UNILAG chapter for one term.', 'https://example.org/video/adaeze',
   'No accountability for practice.',
   'Weekly build night with a devotion.',
   'Underestimated how much time reports take.',
   'Saturdays.', 'declined', '2024-09-05 10:00:00+01', null),
  ('66666666-6666-6666-6666-600000000006', '44444444-4444-4444-4444-400000000002',
   '22222222-2222-2222-2222-200000000002',
   '11111111-1111-1111-1111-100000000015', null,
   'Led a small study group.', 'https://example.org/video/tunde',
   'Draft.', 'Draft.', 'Draft.',
   'Evenings.', 'withdrawn', '2024-09-06 11:00:00+01', null),
  ('66666666-6666-6666-6666-600000000007', '44444444-4444-4444-4444-400000000002',
   '22222222-2222-2222-2222-200000000001',
   '11111111-1111-1111-1111-100000000014', null,
   'None yet.', 'https://example.org/video/halima',
   'Not sure what problem to name yet.',
   'Not sure.',
   'Never tried.',
   'Weekends.', 'lapsed', '2024-09-07 09:00:00+01', null),
  ('66666666-6666-6666-6666-600000000008', '44444444-4444-4444-4444-400000000001',
   '22222222-2222-2222-2222-200000000001',
   '11111111-1111-1111-1111-100000000013', null,
   null, null,
   'Still drafting this answer.', 'Still drafting this answer.', 'Still drafting this answer.',
   'Saturday afternoons.', 'draft', null, null);

insert into application_scores (
  application_id, reviewer_id,
  score_groundwork, score_track_record, score_written, score_video,
  score_pair, score_availability, score_technical, red_flags, decision
) values
  ('66666666-6666-6666-6666-600000000004', '11111111-1111-1111-1111-100000000002',
   3, 3, 2, 3, 3, 2, 3, null, 'offer'),
  ('66666666-6666-6666-6666-600000000005', '11111111-1111-1111-1111-100000000001',
   1, 2, 2, 1, 1, 2, 1, 'Assistant has no track record yet.', 'decline');

insert into interviews (
  application_id, interviewer_id, held_at,
  score_groundwork_holds, score_assistant_real, score_holds_room,
  score_escalates, score_works_in_system, score_honest,
  concern_note, recommendation, scored_at
) values
  ('66666666-6666-6666-6666-600000000004', '11111111-1111-1111-1111-100000000002',
   '2025-09-25 10:00:00+01',
   3, 3, 2, 2, 3, 3,
   null, 'Approved conditionally, letter still outstanding.', '2025-09-25 11:30:00+01'),
  ('66666666-6666-6666-6666-600000000005', '11111111-1111-1111-1111-100000000002',
   '2024-09-24 10:00:00+01',
   2, 1, 2, 1, 2, 2,
   'Assistant could not name a single thing they had shipped.',
   'Not yet', '2024-09-24 11:00:00+01');

-- Fellowship approaches. One live (UI), one accepted, one declined. Only one
-- live approach per institution is allowed, and UI has no other.
insert into fellowship_approaches (
  id, fellowship_id, institution_id, opened_by, opened_at, window_closes_at, outcome, closed_at
) values
  ('bbbbbbbb-3333-3333-3333-b00000000001', '33333333-3333-3333-3333-300000000003',
   '22222222-2222-2222-2222-200000000003', '11111111-1111-1111-1111-100000000002',
   '2025-08-10', '2025-08-24', 'live', null),
  ('bbbbbbbb-3333-3333-3333-b00000000002', '33333333-3333-3333-3333-300000000001',
   '22222222-2222-2222-2222-200000000001', '11111111-1111-1111-1111-100000000002',
   '2025-08-01', '2025-08-15', 'accepted', '2025-08-14'),
  ('bbbbbbbb-3333-3333-3333-b00000000003', '33333333-3333-3333-3333-300000000002',
   '22222222-2222-2222-2222-200000000002', '11111111-1111-1111-1111-100000000002',
   '2024-08-01', '2024-08-15', 'declined', '2024-08-12');

-- Third chapter, University of Ibadan. Inserted approved, then moved to active
-- only once all eight gates are confirmed.
insert into campus_chapters (
  id, department_id, institution_id, fellowship_id, cohort_id,
  lead_person_id, assistant_person_id, launched_at
) values (
  '77777777-7777-7777-7777-700000000003', '55555555-5555-5555-5555-500000000004',
  '22222222-2222-2222-2222-200000000003', '33333333-3333-3333-3333-300000000003',
  '44444444-4444-4444-4444-400000000001',
  '11111111-1111-1111-1111-100000000020', '11111111-1111-1111-1111-100000000021',
  '2025-11-03'
);

insert into chapter_approvals (
  chapter_id,
  gate1_people, gate2_selection, gate3_fellowship, gate4_venue,
  gate5_commitment, gate6_onboarding, gate7_systems, gate8_letter,
  gate1_confirmed_at, gate1_confirmed_by, gate2_confirmed_at, gate2_confirmed_by,
  gate3_confirmed_at, gate3_confirmed_by, gate4_confirmed_at, gate4_confirmed_by,
  gate5_confirmed_at, gate5_confirmed_by, gate6_confirmed_at, gate6_confirmed_by,
  gate7_confirmed_at, gate7_confirmed_by, gate8_confirmed_at, gate8_confirmed_by,
  gate1_evidence, gate2_evidence, gate3_evidence, gate4_evidence,
  gate5_evidence, gate6_evidence, gate7_evidence, gate8_evidence,
  conditional, conditional_deadline, outcome, decided_at, coordinator_id, countersigned_by
) values (
  '77777777-7777-7777-7777-700000000003',
  true, true, true, true, true, true, true, true,
  '2025-10-28 09:00:00+01', '11111111-1111-1111-1111-100000000002',
  '2025-10-28 09:05:00+01', '11111111-1111-1111-1111-100000000002',
  '2025-10-28 09:10:00+01', '11111111-1111-1111-1111-100000000002',
  '2025-10-29 14:00:00+01', '11111111-1111-1111-1111-100000000002',
  '2025-10-29 14:05:00+01', '11111111-1111-1111-1111-100000000002',
  '2025-10-30 10:00:00+01', '11111111-1111-1111-1111-100000000002',
  '2025-10-30 10:05:00+01', '11111111-1111-1111-1111-100000000002',
  '2025-10-31 16:00:00+01', '11111111-1111-1111-1111-100000000002',
  'Lead and assistant both returning students with a graduation gap.',
  'Two candidates interviewed, one declined.',
  'Scorecard pass, venue confirmed in person.',
  'Permanent space with power, capacity 50.',
  'Both signed the term commitment.',
  'Onboarding call held 2025-10-18.',
  'Shift packs published, reports form shared.',
  'Fellowship letter countersigned.',
  true, '2025-11-15', 'conditional', '2025-10-31 16:10:00+01',
  '11111111-1111-1111-1111-100000000002', '11111111-1111-1111-1111-100000000001'
);

update campus_chapters set status = 'active'
where id = '77777777-7777-7777-7777-700000000003';

insert into memberships (person_id, department_id, role, started_at, ended_at) values
  ('11111111-1111-1111-1111-100000000020', '55555555-5555-5555-5555-500000000004', 'campus_lead', '2025-11-03', null),
  ('11111111-1111-1111-1111-100000000021', '55555555-5555-5555-5555-500000000004', 'assistant_lead', '2025-11-03', null),
  ('11111111-1111-1111-1111-100000000012', '55555555-5555-5555-5555-500000000002', 'member', '2025-10-24', null),
  ('11111111-1111-1111-1111-100000000013', '55555555-5555-5555-5555-500000000002', 'member', '2025-10-24', null),
  ('11111111-1111-1111-1111-100000000014', '55555555-5555-5555-5555-500000000002', 'member', '2025-10-24', null),
  ('11111111-1111-1111-1111-100000000015', '55555555-5555-5555-5555-500000000003', 'member', '2025-10-24', null),
  ('11111111-1111-1111-1111-100000000016', '55555555-5555-5555-5555-500000000003', 'member', '2025-10-24', null),
  ('11111111-1111-1111-1111-100000000005', '55555555-5555-5555-5555-500000000005', 'practitioner', '2025-10-01', null),
  ('11111111-1111-1111-1111-100000000023', '55555555-5555-5555-5555-500000000002', 'member', '2025-10-24', '2025-12-15');

insert into chapter_members (chapter_id, person_id, status, joined_at) values
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000012', 'member', '2025-10-24'),
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000013', 'member', '2025-10-24'),
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000014', 'observer', '2025-10-24'),
  ('77777777-7777-7777-7777-700000000002', '11111111-1111-1111-1111-100000000015', 'member', '2025-10-24'),
  ('77777777-7777-7777-7777-700000000002', '11111111-1111-1111-1111-100000000016', 'observer', '2025-10-24'),
  ('77777777-7777-7777-7777-700000000003', '11111111-1111-1111-1111-100000000020', 'member', '2025-11-03'),
  ('77777777-7777-7777-7777-700000000003', '11111111-1111-1111-1111-100000000021', 'member', '2025-11-03');

-- Second term for the two original chapters, first term for the new one.
insert into terms (id, chapter_id, academic_year, term_number, dates_published_at) values
  ('88888888-8888-8888-8888-800000000003', '77777777-7777-7777-7777-700000000001',
   '2025/2026', 2, '2026-01-12 09:00:00+01'),
  ('88888888-8888-8888-8888-800000000004', '77777777-7777-7777-7777-700000000002',
   '2025/2026', 2, '2026-01-12 09:00:00+01'),
  ('88888888-8888-8888-8888-800000000005', '77777777-7777-7777-7777-700000000003',
   '2025/2026', 1, '2025-11-04 09:00:00+01');

insert into meetings (id, chapter_id, term_id, meeting_number, scheduled_for, format, status) values
  ('99999999-9999-9999-9999-900000000003', '77777777-7777-7777-7777-700000000001',
   '88888888-8888-8888-8888-800000000001', 2, '2025-11-15 16:00:00+01', 'ninety', 'held'),
  ('99999999-9999-9999-9999-900000000004', '77777777-7777-7777-7777-700000000001',
   '88888888-8888-8888-8888-800000000001', 3, '2025-11-29 16:00:00+01', 'ninety', 'cancelled'),
  ('99999999-9999-9999-9999-900000000005', '77777777-7777-7777-7777-700000000001',
   '88888888-8888-8888-8888-800000000003', 1, '2026-01-17 16:00:00+01', 'sixty', 'held'),
  ('99999999-9999-9999-9999-900000000006', '77777777-7777-7777-7777-700000000001',
   '88888888-8888-8888-8888-800000000003', 2, '2026-01-31 16:00:00+01', 'ninety', 'scheduled'),
  ('99999999-9999-9999-9999-900000000007', '77777777-7777-7777-7777-700000000002',
   '88888888-8888-8888-8888-800000000002', 2, '2025-11-19 18:00:00+01', 'ninety', 'held'),
  ('99999999-9999-9999-9999-900000000008', '77777777-7777-7777-7777-700000000002',
   '88888888-8888-8888-8888-800000000004', 1, '2026-01-21 18:00:00+01', 'ninety', 'scheduled'),
  ('99999999-9999-9999-9999-900000000009', '77777777-7777-7777-7777-700000000003',
   '88888888-8888-8888-8888-800000000005', 1, '2025-11-08 17:00:00+01', 'ninety', 'held'),
  ('99999999-9999-9999-9999-900000000010', '77777777-7777-7777-7777-700000000003',
   '88888888-8888-8888-8888-800000000005', 2, '2025-11-22 17:00:00+01', 'ninety', 'scheduled');

-- Reports for the held meetings. One carries unread coordinator flags, one a
-- shortened Shift, one a missed Shift, so the health dashboard has each shape.
insert into meeting_reports (
  meeting_id, filed_by, attendance_total, first_timers,
  practitioner_block, practitioner_person_id, demonstrators, blocked, submissions_noted,
  shift_ran, shift_reason, shift_pack_version, coordinator_flags
) values
  ('99999999-9999-9999-9999-900000000003', '11111111-1111-1111-1111-100000000004',
   18, 4, 'Career talk on saying no to work that compromises you.',
   '11111111-1111-1111-1111-100000000005',
   'Three members demoed what they built since the last meeting.',
   'Two members stuck on deployment, paired up during the build block.',
   'Two submissions noted for expo review.',
   'full', null, '1.4.0', 'First-timer count doubled. Check the fellowship follow-up list.'),
  ('99999999-9999-9999-9999-900000000005', '11111111-1111-1111-1111-100000000003',
   11, 1, 'Career talk on restarting after a failed project.',
   null,
   'One member demoed a rebuilt portfolio site.',
   'None reported.',
   'One submission noted.',
   'shortened', 'Exam week, venue closed early, sixty minutes instead of ninety.',
   '1.5.0', null),
  ('99999999-9999-9999-9999-900000000007', '11111111-1111-1111-1111-100000000008',
   9, 0, 'Career talk on working under a leader you disagree with.',
   null,
   'None this meeting.',
   'One member stuck on database access.',
   'None yet this term.',
   'missed', 'Fellowship had a combined service, the Shift could not run.',
   '1.4.0', 'Shift missed a second time this term. Coordinator review needed.'),
  ('99999999-9999-9999-9999-900000000009', '11111111-1111-1111-1111-100000000020',
   14, 5, 'Career talk on building in public without pride.',
   '11111111-1111-1111-1111-100000000002',
   'Two members demoed a timetable generator.',
   'Three members stuck on Git, resolved with a short walkthrough after.',
   'One submission noted for expo review.',
   'full', null, '1.5.0', null);

insert into open_meeting_confirmations (
  chapter_id, fellowship_id, host_signatory_name, host_signatory_role,
  signed_at, academic_year, document_url
) values
  ('77777777-7777-7777-7777-700000000001', '33333333-3333-3333-3333-300000000001',
   'Pastor Yemi Adisa', 'Lead Pastor', '2025-10-15', '2025/2026',
   'https://example.org/docs/unilag-open-meeting.pdf'),
  ('77777777-7777-7777-7777-700000000002', '33333333-3333-3333-3333-300000000002',
   'Pastor John Bakare', 'Lead Pastor', '2025-10-15', '2025/2026',
   'https://example.org/docs/oau-open-meeting.pdf'),
  ('77777777-7777-7777-7777-700000000003', '33333333-3333-3333-3333-300000000003',
   'Pastor Dele Ajayi', 'Lead Pastor', '2025-10-26', '2025/2026',
   'https://example.org/docs/ui-open-meeting.pdf');

insert into shift_packs (id, term_number, session_number, title, anchor_reference, version, published_at) values
  ('bbbbbbbb-4444-4444-4444-b00000000001', 1, 1, 'What a Shift is and is not', 'Charter 9.1', '1.4.0', '2025-10-18'),
  ('bbbbbbbb-4444-4444-4444-b00000000002', 1, 2, 'Working with the tools you were given', 'Charter 9.2', '1.4.0', '2025-10-25'),
  ('bbbbbbbb-4444-4444-4444-b00000000003', 1, 3, 'Honesty about what you did not build', 'Charter 9.3', '1.5.0', '2025-11-01'),
  ('bbbbbbbb-4444-4444-4444-b00000000004', 1, 4, 'Handing work over cleanly', 'Charter 9.4', '1.5.0', '2025-11-08');

insert into submissions (
  id, chapter_id, person_id, title, description, links, unfinished, status, submitted_at
) values
  ('aaaaaaaa-1111-1111-1111-a00000000003', '77777777-7777-7777-7777-700000000001',
   '11111111-1111-1111-1111-100000000012', 'Term attendance export',
   'Exports each meeting roll to a spreadsheet the fellowship can read.',
   'https://example.org/builds/attendance-export',
   'No filtering by term yet.', 'in_review', '2025-11-12 20:00:00+01'),
  ('aaaaaaaa-1111-1111-1111-a00000000004', '77777777-7777-7777-7777-700000000001',
   '11111111-1111-1111-1111-100000000006', 'Habit tracker, second version',
   'A rebuild of the habit tracker with streaks and offline support.',
   'https://example.org/builds/habit-tracker-v2',
   'Notifications do not fire while the phone is asleep.', 'reviewed', '2025-11-08 19:30:00+01'),
  ('aaaaaaaa-1111-1111-1111-a00000000005', '77777777-7777-7777-7777-700000000001',
   '11111111-1111-1111-1111-100000000013', 'Fellowship finder map',
   'Maps every fellowship in Lagos with contact details and meeting times.',
   'https://example.org/builds/fellowship-finder',
   'Only covers three institutions so far.', 'expo_offered', '2025-11-15 21:00:00+01'),
  ('aaaaaaaa-1111-1111-1111-a00000000006', '77777777-7777-7777-7777-700000000002',
   '11111111-1111-1111-1111-100000000015', 'Chapter budget sheet',
   'A shared sheet that tracks term spending against what was allocated.',
   null, 'No totals yet, the formulas are half finished.', 'submitted', '2025-11-10 18:00:00+01'),
  ('aaaaaaaa-1111-1111-1111-a00000000007', '77777777-7777-7777-7777-700000000003',
   '11111111-1111-1111-1111-100000000020', 'Chapter onboarding checklist',
   'A checklist the next lead pair can follow to start a chapter.',
   'https://example.org/builds/onboarding-checklist',
   'Still missing the fellowship letter step.', 'in_review', '2025-11-18 17:00:00+01');

insert into reviews (submission_id, reviewer_id, due_at, body, outcome, returned_at) values
  ('aaaaaaaa-1111-1111-1111-a00000000004', '11111111-1111-1111-1111-100000000002',
   '2025-11-29 17:00:00+01', 'Clear improvement on the first version. Offline support works.', 'accepted',
   '2025-11-22 10:00:00+01'),
  ('aaaaaaaa-1111-1111-1111-a00000000005', '11111111-1111-1111-1111-100000000005',
   '2025-12-06 17:00:00+01', 'Worth showing at the expo. Add two more institutions first.', 'expo_offered',
   '2025-11-27 09:00:00+01');

insert into build_logs (chapter_id, person_id, term_id, kind, body, posted_at) values
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000012',
   '88888888-8888-8888-8888-800000000001', 'stuck',
   'Stuck on turning the attendance export into a downloadable file. Tried two libraries, both broke the build.',
   '2025-11-13 21:00:00+01'),
  ('77777777-7777-7777-7777-700000000001', '11111111-1111-1111-1111-100000000013',
   '88888888-8888-8888-8888-800000000001', 'shipped',
   'Shipped the fellowship map with three institutions. Deployed it for the first time tonight.',
   '2025-11-16 22:00:00+01'),
  ('77777777-7777-7777-7777-700000000002', '11111111-1111-1111-1111-100000000015',
   '88888888-8888-8888-8888-800000000002', 'learned',
   'Learned how to write spreadsheet formulas without breaking the shared sheet. Kept a copy before every change.',
   '2025-11-11 19:00:00+01'),
  ('77777777-7777-7777-7777-700000000002', '11111111-1111-1111-1111-100000000016',
   '88888888-8888-8888-8888-800000000002', 'learned',
   'Observing only this term. Learned how the build block is actually run, took notes for my own turn.',
   '2025-11-20 19:30:00+01'),
  ('77777777-7777-7777-7777-700000000003', '11111111-1111-1111-1111-100000000021',
   '88888888-8888-8888-8888-800000000005', 'stuck',
   'Stuck on the checklist format. Not sure whether it should be a page in the app or a document.',
   '2025-11-19 18:00:00+01');

insert into succession_records (
  id, chapter_id, term_id, lead_person_id, assistant_person_id,
  lead_graduation_year, assistant_graduation_year, assistant_is_real,
  overlap_started_at, handover_completed_at, audited_at, audited_by, notes
) values
  ('cccccccc-5555-5555-5555-c00000000001', '77777777-7777-7777-7777-700000000001',
   '88888888-8888-8888-8888-800000000001',
   '11111111-1111-1111-1111-100000000003', '11111111-1111-1111-1111-100000000004',
   2027, 2028, true, '2025-10-20', null, '2025-11-30 12:00:00+01',
   '11111111-1111-1111-1111-100000000002',
   'Assistant has run two meetings alone. Handover on track.'),
  ('cccccccc-5555-5555-5555-c00000000002', '77777777-7777-7777-7777-700000000002',
   '88888888-8888-8888-8888-800000000002',
   '11111111-1111-1111-1111-100000000008', '11111111-1111-1111-1111-100000000009',
   2026, 2028, true, '2025-10-20', '2025-12-01', '2025-11-30 12:30:00+01',
   '11111111-1111-1111-1111-100000000002',
   'Handover completed early because the lead graduates next year.'),
  ('cccccccc-5555-5555-5555-c00000000003', '77777777-7777-7777-7777-700000000003',
   '88888888-8888-8888-8888-800000000005',
   '11111111-1111-1111-1111-100000000020', '11111111-1111-1111-1111-100000000021',
   2026, 2027, true, '2025-11-03', null, null, null,
   'First term. Succession audit not yet due.');

-- Escalations deliberately exclude the safety category. db/tests/0003_rls
-- asserts an exact count of safety rows, and a campus lead must never see one.
insert into escalations (
  id, chapter_id, raised_by, category, body, raised_at,
  acknowledged_at, resolved_at, escalated_to_founder_at
) values
  ('eeeeeeee-6666-6666-6666-e00000000001', '77777777-7777-7777-7777-700000000001',
   '11111111-1111-1111-1111-100000000003', 'money',
   'Fellowship asked whether the chapter can contribute to the venue electricity bill.',
   '2025-11-18 10:00:00+01', '2025-11-18 15:00:00+01', '2025-11-20 09:00:00+01', null),
  ('eeeeeeee-6666-6666-6666-e00000000002', '77777777-7777-7777-7777-700000000002',
   '11111111-1111-1111-1111-100000000008', 'chapter_slipping',
   'Attendance dropped for two consecutive meetings and the Shift was missed once.',
   '2025-11-21 09:00:00+01', '2025-11-22 08:00:00+01', null, null),
  ('eeeeeeee-6666-6666-6666-e00000000003', '77777777-7777-7777-7777-700000000003',
   '11111111-1111-1111-1111-100000000020', 'fellowship',
   'The fellowship wants the chapter to run a second weeknight session. That is outside the charter.',
   '2025-11-24 12:00:00+01', null, null, '2025-11-24 18:00:00+01');

insert into badges (person_id, badge, awarded_at) values
  ('11111111-1111-1111-1111-100000000003', 'called', '2025-10-02'),
  ('11111111-1111-1111-1111-100000000003', 'filled', '2025-11-01'),
  ('11111111-1111-1111-1111-100000000004', 'called', '2025-10-02'),
  ('11111111-1111-1111-1111-100000000004', 'skilled', '2025-11-15'),
  ('11111111-1111-1111-1111-100000000005', 'skilled', '2025-11-15'),
  ('11111111-1111-1111-1111-100000000006', 'filled', '2025-11-16'),
  ('11111111-1111-1111-1111-100000000012', 'filled', '2025-11-13'),
  ('11111111-1111-1111-1111-100000000013', 'skilled', '2025-11-16'),
  ('11111111-1111-1111-1111-100000000015', 'filled', '2025-11-11'),
  ('11111111-1111-1111-1111-100000000020', 'called', '2025-10-02'),
  ('11111111-1111-1111-1111-100000000021', 'called', '2025-10-02');

-- Volunteer join applications. The submitted ones render in the approval queue
-- on /people; the draft one proves a draft carries no submitted_at.
insert into join_applications (id, person_id, department_id, status, submitted_at, created_at) values
  ('bbbbbbbb-5555-5555-5555-b00000000001', '11111111-1111-1111-1111-100000000017',
   '55555555-5555-5555-5555-500000000004', 'submitted', '2025-11-20 10:00:00+01', '2025-11-20 09:50:00+01'),
  ('bbbbbbbb-5555-5555-5555-b00000000002', '11111111-1111-1111-1111-100000000018',
   null, 'draft', null, '2025-11-21 14:00:00+01'),
  ('bbbbbbbb-5555-5555-5555-b00000000003', '11111111-1111-1111-1111-100000000022',
   '55555555-5555-5555-5555-500000000001', 'submitted', '2025-11-22 08:30:00+01', '2025-11-22 08:20:00+01');

-- Bukola joined the volunteer pipeline thirty days ago, so the auto-verify
-- card on /people has a real waiting count inside the ninety day clock.
update people set pending_since = now() - interval '30 days'
where id = '11111111-1111-1111-1111-100000000022';

-- RLS helpers look up people.auth_user_id = auth.uid(). Local auth users
-- are created with the same ids by scripts/seed-local-auth.mjs.
update people set auth_user_id = id;

-- ============================================================
-- Volume mock data
-- ============================================================
-- Generated rather than hand-written, so the counts are deliberately large:
-- lists paginate, health numbers have something to move, and the approval
-- queues are longer than one screen. Every row below is synthetic.
--
-- These people have no local auth account. Only the eleven people in
-- scripts/local-test-users.mjs can sign in. That is intended: extra rows are
-- for filtering, sorting and pagination, not for logging in as them.

-- Forty more people across every status and kind the UI branches on.
insert into people (id, full_name, email, phone, status, kind, graduation_year, year_group, verified_at)
select
  ('11111111-1111-1111-1111-1' || lpad(g::text, 11, '0'))::uuid,
  (array['Ade','Bola','Chinedu','Damilola','Ebube','Funmi','Gbenga','Habeeb','Ifeoma','Jide'])[1 + ((g - 24) % 10)]
    || ' ' ||
  (array['Adeyemi','Balogun','Chukwu','Danjuma','Eze','Falade','Gbadamosi','Hassan','Ibe','Jolaoso','Kalu','Lawal','Mohammed','Nwosu','Obi','Peters','Quadri','Rotimi','Salami','Thomas'])[1 + ((g - 24) % 20)],
  'person' || g || '@example.org',
  '+2348030' || lpad(g::text, 6, '0'),
  case
    when g <= 33 then 'verified'::person_status
    when g % 13 = 0 then 'hidden'::person_status
    when g % 11 = 0 then 'pending'::person_status
    when g % 17 = 0 then 'inactive'::person_status
    else 'verified'::person_status
  end,
  case when g <= 33 or g % 6 = 0 then 'team'::person_kind else 'community'::person_kind end,
  2026 + (g % 4),
  1 + (g % 4),
  case
    when g <= 33 then now()
    when g % 13 = 0 or g % 11 = 0 or g % 17 = 0 then null
    else now()
  end
from generate_series(24, 63) as g;

insert into institutions (id, name, city)
select ('22222222-2222-2222-2222-2' || lpad(i::text, 11, '0'))::uuid,
       (array['Covenant University','University of Nigeria','Ahmadu Bello University','University of Benin','Federal University of Technology'])[i - 3],
       (array['Ota','Nsukka','Zaria','Benin City','Akure'])[i - 3]
from generate_series(4, 8) as i;

insert into fellowships (id, institution_id, name, leader_name, leader_role, contact_email)
select ('33333333-3333-3333-3333-3' || lpad(i::text, 11, '0'))::uuid,
       ('22222222-2222-2222-2222-2' || lpad(i::text, 11, '0'))::uuid,
       (array['Chapel of Grace, Ota','St Peter Chaplaincy, Nsukka','All Souls Chapel, Zaria','St Matthew Ugbowo','Chapel of Light, Akure'])[i - 3],
       (array['Pastor Segun Ojo','Rev Chris Nwankwo','Pastor Musa Bello','Rev Emmanuel Igbinedion','Pastor Bode Falana'])[i - 3],
       'Lead Pastor',
       'contact@fellowship' || i || '.example.org'
from generate_series(4, 8) as i;

-- Five more campus chapter departments and eight team departments.
insert into departments (id, name, kind, parent_id)
select ('55555555-5555-5555-5555-8' || lpad(i::text, 11, '0'))::uuid,
       (array['Covenant Campus Chapter','UNN Campus Chapter','ABU Campus Chapter','UNIBEN Campus Chapter','FUTA Campus Chapter'])[i - 3],
       'campus_chapter',
       '55555555-5555-5555-5555-500000000001'
from generate_series(4, 8) as i;

insert into departments (id, name, kind, parent_id)
select ('55555555-5555-5555-5555-9' || lpad(k::text, 11, '0'))::uuid,
       (array['BTE Outreach Team','BTE Finance Team','BTE Curriculum Team','BTE Data Team','BTE Partnerships Team','BTE Events Team','BTE Social Team','BTE Support Team'])[k],
       'team',
       '55555555-5555-5555-5555-500000000001'
from generate_series(1, 8) as k;

update departments set archived_at = '2025-12-01 10:00:00+01'
where id in (
  ('55555555-5555-5555-5555-9' || lpad(7::text, 11, '0'))::uuid,
  ('55555555-5555-5555-5555-9' || lpad(8::text, 11, '0'))::uuid
);

insert into cohorts (
  id, name, academic_year, applications_open_at, applications_close_at,
  interviews_from, interviews_to, outcomes_at, chapters_cap, status
) values (
  '44444444-4444-4444-4444-400000000003', '2027 Cohort', '2026/2027',
  -- Local dev keeps applications open for testing: the window is relative
  -- to the day you reset. Real dates are set in the admin (/campus/cohorts).
  current_date - 30, current_date + 365, current_date + 372, current_date + 383, current_date + 390,
  5, 'planned'
);

-- Five more chapters, one per new institution.
insert into campus_chapters (
  id, department_id, institution_id, fellowship_id, cohort_id,
  lead_person_id, assistant_person_id, launched_at
)
select ('77777777-7777-7777-7777-7' || lpad(i::text, 11, '0'))::uuid,
       ('55555555-5555-5555-5555-8' || lpad(i::text, 11, '0'))::uuid,
       ('22222222-2222-2222-2222-2' || lpad(i::text, 11, '0'))::uuid,
       ('33333333-3333-3333-3333-3' || lpad(i::text, 11, '0'))::uuid,
       '44444444-4444-4444-4444-400000000001',
       ('11111111-1111-1111-1111-1' || lpad((24 + (i - 4) * 2)::text, 11, '0'))::uuid,
       ('11111111-1111-1111-1111-1' || lpad((25 + (i - 4) * 2)::text, 11, '0'))::uuid,
       '2025-11-03'
from generate_series(4, 8) as i;

insert into applications (
  cohort_id, institution_id, lead_person_id, assistant_person_id,
  track_record, video_url, answer_problem, answer_faith_method, answer_failure,
  availability_note, status, submitted_at
)
select c.cohort_id, c.institution_id, c.lead_person_id, c.assistant_person_id,
       'Synthetic track record for the local dataset.',
       'https://example.org/video/mock-' || c.institution_id,
       'Students have no place to practise with accountability.',
       'Weekly build night with a devotion tied to the craft.',
       'Tried this before without fellowship buy-in.',
       'Weekday evenings, term-time.',
       'offered', '2025-09-12 12:00:00+01'
from campus_chapters c
where c.institution_id in (
  select ('22222222-2222-2222-2222-2' || lpad(i::text, 11, '0'))::uuid
  from generate_series(4, 8) as i
);

-- Eight gates per new chapter, then active. Same path the invariants test walks.
do $$
declare
  i int;
  n int;
  y int;
  v_chapter uuid;
  v_dept uuid;
  v_lead uuid;
  v_assistant uuid;
  v_term uuid;
  v_meeting uuid;
  v_coordinator uuid := '11111111-1111-1111-1111-100000000002';
  v_founder uuid := '11111111-1111-1111-1111-100000000001';
begin
  for i in 4..8 loop
    v_chapter := ('77777777-7777-7777-7777-7' || lpad(i::text, 11, '0'))::uuid;
    v_dept := ('55555555-5555-5555-5555-8' || lpad(i::text, 11, '0'))::uuid;
    v_lead := ('11111111-1111-1111-1111-1' || lpad((24 + (i - 4) * 2)::text, 11, '0'))::uuid;
    v_assistant := ('11111111-1111-1111-1111-1' || lpad((25 + (i - 4) * 2)::text, 11, '0'))::uuid;

    insert into chapter_approvals (
      chapter_id,
      gate1_people, gate2_selection, gate3_fellowship, gate4_venue,
      gate5_commitment, gate6_onboarding, gate7_systems, gate8_letter,
      gate1_confirmed_at, gate1_confirmed_by, gate2_confirmed_at, gate2_confirmed_by,
      gate3_confirmed_at, gate3_confirmed_by, gate4_confirmed_at, gate4_confirmed_by,
      gate5_confirmed_at, gate5_confirmed_by, gate6_confirmed_at, gate6_confirmed_by,
      gate7_confirmed_at, gate7_confirmed_by, gate8_confirmed_at, gate8_confirmed_by,
      outcome, decided_at, coordinator_id, countersigned_by
    ) values (
      v_chapter,
      true, true, true, true, true, true, true, true,
      '2025-10-28 09:00:00+01', v_coordinator,
      '2025-10-28 09:05:00+01', v_coordinator,
      '2025-10-28 09:10:00+01', v_coordinator,
      '2025-10-29 14:00:00+01', v_coordinator,
      '2025-10-29 14:05:00+01', v_coordinator,
      '2025-10-30 10:00:00+01', v_coordinator,
      '2025-10-30 10:05:00+01', v_coordinator,
      '2025-10-31 16:00:00+01', v_coordinator,
      'approved', '2025-10-31 16:10:00+01', v_coordinator, v_founder
    );

    update campus_chapters set status = 'active' where id = v_chapter;

    insert into memberships (person_id, department_id, role, started_at) values
      (v_lead, v_dept, 'campus_lead', '2025-11-03'),
      (v_assistant, v_dept, 'assistant_lead', '2025-11-03');

    insert into chapter_members (chapter_id, person_id, status, joined_at) values
      (v_chapter, v_lead, 'member', '2025-11-03'),
      (v_chapter, v_assistant, 'member', '2025-11-03');

    for n in 0..5 loop
      insert into memberships (person_id, department_id, role, started_at)
      values (
        ('11111111-1111-1111-1111-1' || lpad((34 + (i - 4) * 6 + n)::text, 11, '0'))::uuid,
        v_dept, 'member', '2025-11-03'
      );

      insert into chapter_members (chapter_id, person_id, status, joined_at)
      values (
        v_chapter,
        ('11111111-1111-1111-1111-1' || lpad((34 + (i - 4) * 6 + n)::text, 11, '0'))::uuid,
        case when n = 5 then 'observer'::member_status else 'member'::member_status end,
        '2025-11-03'
      );
    end loop;

    -- Two completed terms in 2025/2026, then the current term in 2026/2027.
    for n in 1..2 loop
      v_term := gen_random_uuid();
      insert into terms (id, chapter_id, academic_year, term_number, dates_published_at)
      values (v_term, v_chapter, '2025/2026', n, '2025-10-21 09:00:00+01');

      for y in 1..3 loop
        v_meeting := gen_random_uuid();
        insert into meetings (id, chapter_id, term_id, meeting_number, scheduled_for, format, status)
        values (
          v_meeting, v_chapter, v_term, y,
          (case when n = 1 then date '2025-11-01' else date '2026-01-17' end
            + ((y - 1) * 14)) + time '16:00',
          'ninety',
          case when y = 3 then 'cancelled'::meeting_status else 'held'::meeting_status end
        );

        if y < 3 then
          insert into meeting_reports (
            meeting_id, filed_by, attendance_total, first_timers,
            practitioner_block, demonstrators, blocked, submissions_noted,
            shift_ran, shift_reason, shift_pack_version
          ) values (
            v_meeting, v_lead, 8 + (i * 3) + y, 1 + (y % 3),
            'Synthetic career talk for the local dataset.',
            'Synthetic demo from two members.',
            'Synthetic blocker recorded by the lead.',
            'Synthetic submission note.',
            'full', null, '1.5.0'
          );
        end if;
      end loop;
    end loop;

    v_term := gen_random_uuid();
    insert into terms (id, chapter_id, academic_year, term_number, dates_published_at)
    values (v_term, v_chapter, '2026/2027', 1, '2026-01-12 09:00:00+01');

    for y in 1..3 loop
      insert into meetings (id, chapter_id, term_id, meeting_number, scheduled_for, format, status)
      values (
        gen_random_uuid(), v_chapter, v_term, y,
        (date '2026-03-07' + ((y - 1) * 14)) + time '16:00',
        'ninety', 'scheduled'
      );
    end loop;

    insert into succession_records (
      chapter_id, term_id, lead_person_id, assistant_person_id,
      lead_graduation_year, assistant_graduation_year, assistant_is_real,
      overlap_started_at, audited_at, audited_by, notes
    ) values (
      v_chapter, v_term, v_lead, v_assistant,
      2027, 2028, true,
      '2025-11-03', '2025-12-10 12:00:00+01', v_coordinator,
      'Synthetic succession record. Assistant has run one meeting alone.'
    );

    insert into open_meeting_confirmations (
      chapter_id, fellowship_id, host_signatory_name, host_signatory_role,
      signed_at, academic_year, document_url
    ) values (
      v_chapter,
      ('33333333-3333-3333-3333-3' || lpad(i::text, 11, '0'))::uuid,
      'Synthetic Host Signatory', 'Lead Pastor',
      '2025-10-26', '2025/2026',
      'https://example.org/docs/mock-open-meeting-' || i || '.pdf'
    );

    -- Escalations rotate through every category except safety. db/tests/0003
    -- asserts an exact safety count, and a campus lead must never read one.
    insert into escalations (chapter_id, raised_by, category, body, raised_at, acknowledged_at, resolved_at) values
      (v_chapter, v_lead,
       (array['money','press','fellowship','name_use','signature','chapter_slipping'])[1 + ((i - 4) % 6)]::escalation_category,
       'Synthetic escalation, resolved. Used to exercise the escalations list.',
       now() - interval '20 days', now() - interval '19 days', now() - interval '18 days'),
      (v_chapter, v_lead,
       (array['press','fellowship','name_use','signature','chapter_slipping','money'])[1 + ((i - 4) % 6)]::escalation_category,
       'Synthetic escalation, still open. Used to exercise the open filter.',
       now() - interval '3 days', null, null);
  end loop;
end;
$$;

-- Submissions, four per chapter, rotating through every status. The trigger
-- rejects anyone who is not a chapter member, so this reads chapter_members.
with ranked as (
  select chapter_id, person_id,
         row_number() over (partition by chapter_id order by person_id) as rn,
         row_number() over (order by chapter_id, person_id) as g
  from chapter_members
  where status = 'member'
), picked as (
  select chapter_id, person_id, g from ranked where rn <= 4
)
insert into submissions (chapter_id, person_id, title, description, links, unfinished, status, submitted_at)
select
  chapter_id,
  person_id,
  (array['Attendance tracker','Timetable builder','Fellowship finder','Budget sheet','Onboarding checklist','Portfolio site','Study planner','Prayer roster','Event page','Inventory sheet','Reading queue','Route planner'])[1 + ((g - 1) % 12)],
  'Synthetic build submitted for the local dataset. Not a real student project.',
  'https://example.org/builds/mock-' || g,
  'Synthetic unfinished work note.',
  (array['submitted','in_review','reviewed','expo_offered'])[1 + ((g - 1) % 4)]::submission_status,
  now() - (((g * 3) % 70) || ' days')::interval
from picked;

-- A review for every submission that is not simply submitted. Every fourth one
-- is left open and past its due date, so the overdue query has results.
with ordered as (
  select s.id, s.chapter_id,
         row_number() over (order by s.submitted_at, s.id) as g
  from submissions s
  where s.status in ('in_review', 'reviewed', 'expo_offered')
    and not exists (select 1 from reviews r where r.submission_id = s.id)
)
insert into reviews (submission_id, reviewer_id, due_at, body, outcome, returned_at)
select
  o.id,
  (select c.lead_person_id from campus_chapters c where c.id = o.chapter_id),
  case when o.g % 4 = 0 then now() - interval '9 days' else now() + interval '12 days' end,
  case when o.g % 4 = 0 then null else 'Synthetic review body for the local dataset.' end,
  case when o.g % 4 = 0 then null else 'accepted' end,
  case when o.g % 4 = 0 then null else now() - interval '2 days' end
from ordered o;

-- Two build logs per chapter member, rotating through the three kinds.
with ordered as (
  select chapter_id, person_id,
         (select t.id from terms t where t.chapter_id = cm.chapter_id
          order by t.academic_year, t.term_number limit 1) as term_id,
         row_number() over (order by chapter_id, person_id) as g
  from chapter_members cm
)
insert into build_logs (chapter_id, person_id, term_id, kind, body, posted_at)
select chapter_id, person_id, term_id,
  (array['shipped','learned','stuck'])[1 + ((g - 1) % 3)]::build_log_kind,
  'Synthetic build log for the local dataset. One or two sentences long, the way a real log is.',
  now() - (((g * 2) % 45) || ' days')::interval
from ordered;

insert into badges (person_id, badge, awarded_at)
select distinct id, 'called'::badge_kind, date '2025-10-02' from people where kind = 'team'
on conflict (person_id, badge) do nothing;

insert into badges (person_id, badge, awarded_at)
select distinct person_id, 'filled'::badge_kind, date '2025-11-20' from chapter_members
on conflict (person_id, badge) do nothing;

insert into badges (person_id, badge, awarded_at)
select distinct person_id, 'skilled'::badge_kind, date '2025-11-22' from chapter_members where status = 'member'
on conflict (person_id, badge) do nothing;

-- A join application for every pending person who does not already have one.
insert into join_applications (person_id, department_id, status, submitted_at)
select
  p.id,
  case when p.kind = 'team'
    then '55555555-5555-5555-5555-500000000001'::uuid
    else '55555555-5555-5555-5555-500000000004'::uuid
  end,
  case when row_number() over (order by p.id) % 4 = 0
    then 'draft'::join_application_status
    else 'submitted'::join_application_status
  end,
  case when row_number() over (order by p.id) % 4 = 0 then null else now() - interval '12 days' end
from people p
where p.status = 'pending'
  and not exists (select 1 from join_applications j where j.person_id = p.id);

-- A second coordinator, so the platform roles list is not a single row. No
-- extra founder: db/tests/0002 proves the last founder cannot be removed.
insert into platform_roles (person_id, role, granted_by) values
  ('11111111-1111-1111-1111-100000000020', 'program_coordinator',
   '11111111-1111-1111-1111-100000000001'),
  ('11111111-1111-1111-1111-100000000013', 'reviewer',
   '11111111-1111-1111-1111-100000000002');

-- Shift pack sessions beyond the first four, so the pack list paginates.
insert into shift_packs (term_number, session_number, title, anchor_reference, version, published_at)
select term_number, session_number,
  'Synthetic session ' || session_number || ' for term ' || term_number,
  'Charter 9.' || session_number,
  '1.5.0',
  date '2025-11-01' + ((term_number - 1) * 70 + (session_number - 1) * 7)
from (values (1, 5), (1, 6), (2, 1), (2, 2), (2, 3), (2, 4)) as s(term_number, session_number);

-- Fellowship scorecards for the two newest institutions, so the reliability
-- trigger has something to read and never sees a FAIL.
insert into fellowship_scorecards (
  application_id, fellowship_id,
  ask_description, asked_on, replied_on, did_reply, did_show, was_done, delegation,
  reliability_result,
  score_media_unit, score_venue, score_open_meeting, score_size,
  venue_permanent, venue_power, venue_capacity, venue_safe_access, venue_seen, proposed_day_time,
  applicant_attends, applicant_role, close_relation_leads, recommendation, submitted_at
)
select a.id, ('33333333-3333-3333-3333-3' || lpad(i::text, 11, '0'))::uuid,
  'Asked the media unit to print and post 20 flyers.', '2025-08-20', '2025-08-22',
  true, true, true, 'Delegated to two unit members.',
  'pass', 2, 3, 2, 2,
  true, true, 60, true, true, 'Saturdays, 4pm',
  true, 'Media unit volunteer', false,
  'Reliable fellowship, recommend approval.', '2025-08-25 10:00:00+01'
from generate_series(4, 5) as i
join applications a on a.institution_id = ('22222222-2222-2222-2222-2' || lpad(i::text, 11, '0'))::uuid;

-- Scores and interviews for a handful of applications, so the review screens
-- have more than one row each.
insert into application_scores (
  application_id, reviewer_id,
  score_groundwork, score_track_record, score_written, score_video,
  score_pair, score_availability, score_technical, red_flags, decision
)
select a.id, '11111111-1111-1111-1111-100000000002',
  2 + (row_number() over (order by a.id) % 2), 2, 2, 2, 2, 1, 2,
  null, 'hold'
from applications a
where a.id::text like '66666666-6666-6666-6666-6%'
  and not exists (select 1 from application_scores s where s.application_id = a.id)
limit 6;

insert into interviews (
  application_id, interviewer_id, held_at,
  score_groundwork_holds, score_assistant_real, score_holds_room,
  score_escalates, score_works_in_system, score_honest,
  recommendation, scored_at
)
select a.id, '11111111-1111-1111-1111-100000000002', '2025-09-20 10:00:00+01',
  2, 2, 2, 2, 2, 2,
  'Synthetic interview note.', '2025-09-20 11:00:00+01'
from applications a
where a.id::text like '66666666-6666-6666-6666-6%'
  and not exists (select 1 from interviews i2 where i2.application_id = a.id)
limit 6;

commit;
