import { notFound } from "next/navigation";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { formatWatDateTime } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { DefinitionList } from "@/components/bte/definition-list";
import { EmptyState } from "@/components/bte/empty-state";
import { FlagCard } from "@/components/bte/flag-card";
import { PageHeader } from "@/components/bte/page-header";
import { StatusBadge } from "@/components/bte/status-badge";
import { FORMAT_LABELS, reportState } from "../meeting-data";
import { FileReportDialog } from "./file-report-dialog";

export const metadata = { title: "Meeting" };

const MEETING_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SHIFT = {
  full: { label: "Ran in full", tone: "success" },
  shortened: { label: "Shortened", tone: "warning" },
  missed: { label: "Missed", tone: "warning" },
} as const;

export default async function MeetingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "meetings", "read")) {
    return (
      <ModuleGate
        access={access}
        module="meetings"
        operation="read"
        title="Meeting"
      >
        {null}
      </ModuleGate>
    );
  }

  const { id } = await params;
  if (!MEETING_ID.test(id)) notFound();

  const supabase = await createClient();
  const { data: meeting, error } = await supabase
    .from("meetings")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("The meeting could not be loaded.");
  if (!meeting) notFound();

  const [term, chapter, report] = await Promise.all([
    supabase
      .from("terms")
      .select("academic_year, term_number")
      .eq("id", meeting.term_id)
      .maybeSingle(),
    supabase
      .from("campus_chapters")
      .select("department_id")
      .eq("id", meeting.chapter_id)
      .maybeSingle(),
    supabase
      .from("meeting_reports")
      .select("*")
      .eq("meeting_id", meeting.id)
      .maybeSingle(),
  ]);
  if (term.error || chapter.error || report.error) {
    throw new Error("The meeting details could not be loaded.");
  }

  const [{ data: department }, { data: people }] = await Promise.all([
    chapter.data
      ? supabase
          .from("departments")
          .select("name")
          .eq("id", chapter.data.department_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    report.data
      ? supabase
          .from("people")
          .select("id, full_name")
          .in(
            "id",
            [
              report.data.filed_by,
              report.data.practitioner_person_id,
              report.data.flags_read_by,
            ].filter((v): v is string => Boolean(v))
          )
      : Promise.resolve({ data: [] }),
  ]);
  const personOf = new Map((people ?? []).map((p) => [p.id, p.full_name]));

  const chapterName = department?.name ?? "Chapter";
  const title = term.data
    ? `Meeting ${meeting.meeting_number}, term ${term.data.term_number}`
    : `Meeting ${meeting.meeting_number}`;
  const state = reportState(meeting, report.data);
  const r = report.data;
  const canFile =
    !r &&
    meeting.status !== "cancelled" &&
    canAccess(access, "reports", "create");

  return (
    <>
      <PageHeader
        title={title}
        description={[chapterName, term.data?.academic_year]
          .filter(Boolean)
          .join(", ")}
        crumbs={[{ href: "/campus/meetings", label: "Meetings" }]}
        action={
          canFile ? <FileReportDialog meetingId={meeting.id} /> : undefined
        }
      />

      <DefinitionList
        items={[
          {
            label: "Report",
            value: (
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge label={state.label} tone={state.tone} />
                {state.detail ? (
                  <span className="text-sm text-ink-muted">{state.detail}</span>
                ) : null}
              </span>
            ),
          },
          {
            label: "Scheduled",
            value: formatWatDateTime(meeting.scheduled_for),
          },
          { label: "Format", value: FORMAT_LABELS[meeting.format] },
          {
            label: "Meeting",
            value:
              meeting.status === "cancelled"
                ? "Cancelled"
                : meeting.status === "held"
                  ? "Held"
                  : "Scheduled",
          },
        ]}
      />

      {r?.coordinator_flags ? (
        <section aria-label="Flag for the coordinator" className="mt-12">
          <FlagCard
            severity="warning"
            title="The lead flagged something for the coordinator"
            body={r.coordinator_flags}
            action={
              <p className="text-sm text-ink-muted">
                {r.flags_read_at
                  ? `Read by ${personOf.get(r.flags_read_by ?? "") ?? "the coordinator"}, ${formatWatDateTime(r.flags_read_at)}`
                  : "Not marked as read yet."}
              </p>
            }
          />
        </section>
      ) : null}

      <section
        aria-labelledby="report"
        className="mt-12 border-t border-border pt-8"
      >
        <h2 id="report" className="mb-6 text-h2">
          The report
        </h2>
        {r ? (
          <div className="flex flex-col gap-8">
            <DefinitionList
              items={[
                { label: "Attendance", value: String(r.attendance_total) },
                { label: "First timers", value: String(r.first_timers) },
                { label: "Practitioner block", value: r.practitioner_block },
                {
                  label: "Practitioner",
                  value: r.practitioner_person_id
                    ? (personOf.get(r.practitioner_person_id) ??
                      "Not visible to you")
                    : "Not recorded",
                },
                { label: "Demonstrators", value: r.demonstrators },
                { label: "Blocked", value: r.blocked },
                { label: "Submissions noted", value: r.submissions_noted },
              ]}
            />
            <div className="flex flex-col gap-4 border-t border-border pt-8">
              <h3 className="text-h3">The Shift</h3>
              <DefinitionList
                items={[
                  {
                    label: "Delivery",
                    value: (
                      <StatusBadge
                        label={SHIFT[r.shift_ran].label}
                        tone={SHIFT[r.shift_ran].tone}
                      />
                    ),
                  },
                  ...(r.shift_reason
                    ? [{ label: "What got in the way", value: r.shift_reason }]
                    : []),
                  {
                    label: "How it landed",
                    value: r.shift_feedback ?? "No feedback given.",
                  },
                  ...(r.shift_pack_version
                    ? [{ label: "Pack version", value: r.shift_pack_version }]
                    : []),
                ]}
              />
            </div>
            <p className="text-sm text-ink-muted">
              Filed by {personOf.get(r.filed_by) ?? "a lead"},{" "}
              {formatWatDateTime(r.filed_at)}.
            </p>
          </div>
        ) : (
          <EmptyState
            message={
              meeting.status === "cancelled"
                ? "This meeting was cancelled, so it has no report."
                : state.kind === "upcoming"
                  ? "The report is filed on the day of the meeting."
                  : "No report has been filed for this meeting yet."
            }
          />
        )}
      </section>
    </>
  );
}
