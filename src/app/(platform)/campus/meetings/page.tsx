import type { Metadata } from "next";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { formatWatDateTime } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/bte/page-header";
import { StatTile } from "@/components/bte/stat-tile";
import { reportState } from "./meeting-data";
import { MeetingsTable, type FlagRow, type MeetingRow } from "./meetings-table";

export const metadata: Metadata = { title: "Meetings" };

export default async function MeetingsPage() {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "meetings", "read")) {
    return (
      <ModuleGate
        access={access}
        module="meetings"
        operation="read"
        title="Meetings"
      >
        {null}
      </ModuleGate>
    );
  }

  // Row level security scopes every query: a coordinator sees every
  // chapter, a lead sees their own.
  const supabase = await createClient();
  const [meetings, terms, reports, chapters] = await Promise.all([
    supabase
      .from("meetings")
      .select(
        "id, chapter_id, term_id, meeting_number, scheduled_for, format, status"
      )
      .order("scheduled_for", { ascending: false }),
    supabase.from("terms").select("id, academic_year, term_number"),
    supabase
      .from("meeting_reports")
      .select("meeting_id, filed_at, coordinator_flags, flags_read_at"),
    supabase.from("campus_chapters").select("id, department_id"),
  ]);
  if (meetings.error || terms.error || reports.error || chapters.error) {
    throw new Error("Meetings could not be loaded.");
  }

  const departmentIds = (chapters.data ?? []).map((c) => c.department_id);
  const { data: departments, error: departmentsError } = departmentIds.length
    ? await supabase
        .from("departments")
        .select("id, name")
        .in("id", departmentIds)
    : { data: [], error: null };
  if (departmentsError) throw new Error("Chapter names could not be loaded.");

  const departmentName = new Map(
    (departments ?? []).map((d) => [d.id, d.name])
  );
  const chapterName = new Map(
    (chapters.data ?? []).map((c) => [
      c.id,
      departmentName.get(c.department_id) ?? "Unnamed chapter",
    ])
  );
  const termOf = new Map((terms.data ?? []).map((t) => [t.id, t]));
  const reportOf = new Map((reports.data ?? []).map((r) => [r.meeting_id, r]));

  const label = (m: { term_id: string; meeting_number: number }) => {
    const term = termOf.get(m.term_id);
    return term
      ? `Meeting ${m.meeting_number}, term ${term.term_number} of ${term.academic_year}`
      : `Meeting ${m.meeting_number}`;
  };

  const meetingRows: MeetingRow[] = (meetings.data ?? []).map((m) => ({
    id: m.id,
    chapter: chapterName.get(m.chapter_id) ?? "Not visible to you",
    meeting: label(m),
    scheduled: formatWatDateTime(m.scheduled_for),
    state: reportState(m, reportOf.get(m.id) ?? null),
  }));

  const flagRows: FlagRow[] = (meetings.data ?? [])
    .flatMap((m) => {
      const report = reportOf.get(m.id);
      return report?.coordinator_flags
        ? [
            {
              meetingId: m.id,
              chapter: chapterName.get(m.chapter_id) ?? "Not visible to you",
              meeting: label(m),
              flags: report.coordinator_flags,
              filed: formatWatDateTime(report.filed_at),
              filedAt: report.filed_at,
              read: Boolean(report.flags_read_at),
            },
          ]
        : [];
    })
    .sort(
      (a, b) =>
        Number(a.read) - Number(b.read) || b.filedAt.localeCompare(a.filedAt)
    );

  const filed = meetingRows.filter((r) => r.state.kind === "filed");
  const sameDay = filed.filter((r) => r.state.detail === "The same day").length;
  const notFiled = meetingRows.filter(
    (r) => r.state.kind === "not_filed"
  ).length;
  const unread = flagRows.filter((r) => !r.read).length;

  return (
    <>
      <PageHeader
        title="Meetings"
        description="Chapter meetings and the reports filed for them. A report is due the same day as the meeting."
      />

      <div className="mb-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatTile
          label="Unread flags"
          value={String(unread)}
          hint={
            unread ? "Read these before anything else." : "Nothing waiting."
          }
        />
        <StatTile
          label="Reports not filed"
          value={String(notFiled)}
          hint="Meetings that have passed with no report."
        />
        <StatTile
          label="Filed the same day"
          value={`${sameDay} of ${filed.length}`}
          hint="Reports filed on the day of the meeting."
        />
      </div>

      <MeetingsTable meetings={meetingRows} flags={flagRows} />
    </>
  );
}
