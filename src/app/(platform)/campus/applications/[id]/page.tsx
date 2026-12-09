import { notFound } from "next/navigation";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { getSessionPerson } from "@/lib/auth/session";
import {
  daysUntil,
  formatCalendarDate,
  formatWatDateTime,
} from "@/lib/format/dates";
import { RUBRIC, RUBRIC_MAX } from "@/lib/schemas/application-scores";
import { createClient } from "@/lib/supabase/server";
import { DataTable } from "@/components/bte/data-table";
import { DefinitionList } from "@/components/bte/definition-list";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { StatTile } from "@/components/bte/stat-tile";
import { StatusBadge } from "@/components/bte/status-badge";
import {
  APPLICATION_STATUS,
  deadlineText,
  DECISION_LABELS,
  RELIABILITY,
} from "../application-data";
import { ScoreApplicationDialog, type ExistingScore } from "./score-form";

export const metadata = { title: "Application" };

const APPLICATION_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const INTERVIEW_OTHERS = [
  { key: "score_groundwork_holds", label: "Groundwork holds up" },
  { key: "score_holds_room", label: "Holds a room" },
  { key: "score_escalates", label: "Escalates" },
  { key: "score_works_in_system", label: "Works in the system" },
  { key: "score_honest", label: "Honest" },
] as const;

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-12 border-t border-border pt-8">
      <h2 id={id} className={description ? "mb-2 text-h2" : "mb-6 text-h2"}>
        {title}
      </h2>
      {description ? (
        <p className="mb-6 max-w-prose text-body text-ink-secondary">
          {description}
        </p>
      ) : null}
      {children}
    </section>
  );
}

function Answer({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="meta-label text-ink-muted">{label}</h3>
      <p className="max-w-prose text-body whitespace-pre-line text-ink">
        {value || "Not answered."}
      </p>
    </div>
  );
}

export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "campus_applications", "read")) {
    return (
      <ModuleGate
        access={access}
        module="campus_applications"
        operation="read"
        title="Application"
      >
        {null}
      </ModuleGate>
    );
  }

  const { id } = await params;
  if (!APPLICATION_ID.test(id)) notFound();

  const supabase = await createClient();
  const { data: app, error } = await supabase
    .from("applications")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("The application could not be loaded.");
  if (!app) notFound();

  const actor = await getSessionPerson();
  const [cohort, institution, scorecard, scores, interviews, scorerRoles] =
    await Promise.all([
      supabase
        .from("cohorts")
        .select("name")
        .eq("id", app.cohort_id)
        .maybeSingle(),
      app.institution_id
        ? supabase
            .from("institutions")
            .select("name")
            .eq("id", app.institution_id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase
        .from("fellowship_scorecards")
        .select(
          "fellowship_id, reliability_result, score_media_unit, score_venue, score_open_meeting, score_size, submitted_at"
        )
        .eq("application_id", app.id)
        .maybeSingle(),
      supabase
        .from("application_scores")
        .select("*")
        .eq("application_id", app.id)
        .order("scored_at"),
      supabase
        .from("interviews")
        .select("*")
        .eq("application_id", app.id)
        .order("held_at"),
      actor
        ? supabase
            .from("platform_roles")
            .select("role")
            .eq("person_id", actor.id)
            .in("role", ["founder", "program_coordinator"])
        : Promise.resolve({ data: [], error: null }),
    ]);
  if (
    cohort.error ||
    institution.error ||
    scorecard.error ||
    scores.error ||
    interviews.error
  ) {
    throw new Error("The application details could not be loaded.");
  }

  const personIds = [
    app.lead_person_id,
    app.assistant_person_id,
    ...(scores.data ?? []).map((s) => s.reviewer_id),
    ...(interviews.data ?? []).map((i) => i.interviewer_id),
  ].filter((value): value is string => Boolean(value));
  const [{ data: people }, { data: fellowship }] = await Promise.all([
    supabase
      .from("people")
      .select("id, full_name")
      .in("id", [...new Set(personIds)]),
    scorecard.data
      ? supabase
          .from("fellowships")
          .select("name")
          .eq("id", scorecard.data.fellowship_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const personOf = new Map((people ?? []).map((p) => [p.id, p.full_name]));
  const person = (pid: string) => personOf.get(pid) ?? "Not visible to you";

  const lead = person(app.lead_person_id);
  const assistant = app.assistant_person_id
    ? person(app.assistant_person_id)
    : app.assistant_name;
  const status = APPLICATION_STATUS[app.status];
  const clock =
    app.status === "conditional" && app.conditional_deadline
      ? deadlineText(daysUntil(app.conditional_deadline))
      : null;
  const canScore =
    (scorerRoles.data ?? []).length > 0 && app.status !== "draft";
  const mine = (scores.data ?? []).find((s) => s.reviewer_id === actor?.id);
  const existing: ExistingScore | null = mine
    ? {
        ...(Object.fromEntries(
          RUBRIC.map((d) => [d.key, mine[d.key]])
        ) as Record<(typeof RUBRIC)[number]["key"], number>),
        red_flags: mine.red_flags,
        decision: mine.decision,
      }
    : null;
  const reviewers = scores.data ?? [];

  return (
    <>
      <PageHeader
        title={assistant ? `${lead} and ${assistant}` : lead}
        description={[
          institution.data?.name ??
            (app.campus_name ? `${app.campus_name} (unconfirmed)` : null),
          cohort.data?.name,
        ]
          .filter(Boolean)
          .join(", ")}
        crumbs={[{ href: "/campus/applications", label: "Applications" }]}
        action={
          canScore ? (
            <ScoreApplicationDialog
              applicationId={app.id}
              existing={existing}
            />
          ) : undefined
        }
      />

      <DefinitionList
        items={[
          {
            label: "Status",
            value: (
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge label={status.label} tone={status.tone} />
                {clock ? (
                  <StatusBadge
                    label={clock.label}
                    tone={clock.overdue ? "danger" : "warning"}
                  />
                ) : null}
              </span>
            ),
          },
          {
            label: "Submitted",
            value: app.submitted_at
              ? formatWatDateTime(app.submitted_at)
              : "Not submitted.",
          },
          { label: "Campus lead", value: lead },
          {
            label: "Assistant lead",
            value: assistant ?? "No assistant named.",
          },
          ...(app.conditional_deadline
            ? [
                {
                  label: "Conditional deadline",
                  value: formatCalendarDate(app.conditional_deadline),
                },
              ]
            : []),
        ]}
      />

      <Section id="answers" title="The application">
        <div className="flex flex-col gap-8">
          <Answer label="Track record" value={app.track_record} />
          <Answer label="The problem" value={app.answer_problem} />
          <Answer label="Faith and method" value={app.answer_faith_method} />
          <Answer label="A failure" value={app.answer_failure} />
          <Answer label="Availability" value={app.availability_note} />
          <div className="flex flex-col gap-1">
            <h3 className="meta-label text-ink-muted">Video</h3>
            {app.video_url?.startsWith("https://") ? (
              <a
                href={app.video_url}
                target="_blank"
                rel="noreferrer"
                className="text-body text-navy underline focus-visible:outline-solid"
              >
                Watch the video
              </a>
            ) : (
              <p className="text-body text-ink">No video link.</p>
            )}
          </div>
        </div>
      </Section>

      <Section
        id="scorecard"
        title="Fellowship scorecard"
        description={
          fellowship?.name
            ? `Completed by the pair for ${fellowship.name}.`
            : undefined
        }
      >
        {scorecard.data ? (
          <div className="flex flex-col gap-6">
            {scorecard.data.reliability_result ? (
              <p className="flex flex-wrap items-center gap-2 text-body text-ink">
                Reliability test
                <StatusBadge
                  label={RELIABILITY[scorecard.data.reliability_result].label}
                  tone={RELIABILITY[scorecard.data.reliability_result].tone}
                />
                {scorecard.data.reliability_result === "fail"
                  ? "A failed reliability test cannot back an approval."
                  : null}
              </p>
            ) : (
              <p className="text-body text-ink-secondary">
                The reliability test has not been recorded.
              </p>
            )}
            <DefinitionList
              items={[
                {
                  label: "Media unit",
                  value: scorecard.data.score_media_unit ?? "Not scored",
                },
                {
                  label: "Venue",
                  value: scorecard.data.score_venue ?? "Not scored",
                },
                {
                  label: "Open meeting",
                  value: scorecard.data.score_open_meeting ?? "Not scored",
                },
                {
                  label: "Size",
                  value: scorecard.data.score_size ?? "Not scored",
                },
              ]}
            />
          </div>
        ) : (
          <EmptyState message="No fellowship scorecard has been submitted for this application." />
        )}
      </Section>

      <Section
        id="rubric"
        title="Rubric scores"
        description={`Seven weighted dimensions, each scored 0 to 3. The most an application can score is ${RUBRIC_MAX}.`}
      >
        {reviewers.length ? (
          <div className="flex flex-col gap-6">
            <DataTable
              caption="Rubric scores by dimension"
              rows={[...RUBRIC]}
              getRowKey={(d) => d.key}
              columns={[
                { key: "dimension", header: "Dimension", cell: (d) => d.label },
                {
                  key: "weight",
                  header: "Weight",
                  cell: (d) => `×${d.weight}`,
                },
                ...reviewers.map((score) => ({
                  key: score.id,
                  header: person(score.reviewer_id),
                  cell: (d: (typeof RUBRIC)[number]) => String(score[d.key]),
                })),
              ]}
            />
            <DataTable
              caption="Rubric totals and decisions"
              rows={reviewers}
              getRowKey={(s) => s.id}
              columns={[
                {
                  key: "reviewer",
                  header: "Reviewer",
                  cell: (s) => person(s.reviewer_id),
                },
                {
                  key: "total",
                  header: "Weighted total",
                  cell: (s) => `${s.weighted_total ?? 0} of ${RUBRIC_MAX}`,
                },
                {
                  key: "decision",
                  header: "Decision",
                  cell: (s) =>
                    s.decision
                      ? (DECISION_LABELS[s.decision] ?? s.decision)
                      : "No decision",
                },
                {
                  key: "flags",
                  header: "Red flags",
                  cell: (s) => s.red_flags ?? "None recorded",
                },
              ]}
            />
          </div>
        ) : (
          <EmptyState
            message={
              canScore
                ? "Nobody has scored this application yet."
                : "Scores are visible to the program coordinator and the founder only."
            }
          />
        )}
      </Section>

      <Section
        id="interview"
        title="Interview"
        description="The pair is interviewed together, across six dimensions."
      >
        {(interviews.data ?? []).length ? (
          <div className="flex flex-col gap-8">
            {(interviews.data ?? []).map((interview) => (
              <div key={interview.id} className="flex flex-col gap-6">
                <p className="text-sm text-ink-muted">
                  {person(interview.interviewer_id)}
                  {interview.held_at
                    ? `, ${formatWatDateTime(interview.held_at)}`
                    : ", date not recorded"}
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <StatTile
                    label="Is the assistant real"
                    value={
                      interview.score_assistant_real === null
                        ? "Not scored"
                        : `${interview.score_assistant_real} of 3`
                    }
                    hint="The question the interview exists to answer."
                  />
                  <StatTile
                    label="Interview total"
                    value={`${interview.total ?? 0} of 18`}
                    hint="All six dimensions."
                  />
                </div>
                <DefinitionList
                  items={[
                    ...INTERVIEW_OTHERS.map((d) => ({
                      label: d.label,
                      value:
                        interview[d.key] === null
                          ? "Not scored"
                          : `${interview[d.key]} of 3`,
                    })),
                    {
                      label: "Recommendation",
                      value: interview.recommendation ?? "None recorded.",
                    },
                    {
                      label: "Concern",
                      value: interview.concern_note ?? "None recorded.",
                    },
                  ]}
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            message={
              canScore
                ? "This pair has not been interviewed yet."
                : "Interview scorecards are visible to the program coordinator and the founder only."
            }
          />
        )}
      </Section>
    </>
  );
}
