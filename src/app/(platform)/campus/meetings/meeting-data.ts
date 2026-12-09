import type { StatusTone } from "@/components/bte/status-badge";
import type { meeting_format, meeting_status } from "@/lib/db/types";
import { watToday } from "@/lib/format/dates";

export const FORMAT_LABELS: Record<meeting_format, string> = {
  ninety: "90 minutes",
  sixty: "60 minutes",
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole WAT calendar days from one timestamp to another. */
export function watDaysBetween(fromIso: string, toIso: string): number {
  const from = Date.parse(`${watToday(new Date(fromIso))}T00:00:00Z`);
  const to = Date.parse(`${watToday(new Date(toIso))}T00:00:00Z`);
  return Math.round((to - from) / DAY_MS);
}

export type ReportState = {
  kind: "cancelled" | "upcoming" | "not_filed" | "filed";
  label: string;
  tone: StatusTone;
  /** A second line explaining the gap. Filing late is shown, not hidden. */
  detail: string | null;
};

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/**
 * Where a meeting's report stands. The gap between scheduled_for and
 * filed_at is a health signal (DATA_MODEL.md meeting_reports), so it is
 * always stated. One late report is not an alarm, so it stays neutral.
 */
export function reportState(
  meeting: { status: meeting_status; scheduled_for: string },
  report: { filed_at: string } | null,
  now: Date = new Date()
): ReportState {
  if (report) {
    const lag = watDaysBetween(meeting.scheduled_for, report.filed_at);
    return {
      kind: "filed",
      label: "Filed",
      tone: "success",
      detail: lag <= 0 ? "The same day" : `${days(lag)} after the meeting`,
    };
  }
  if (meeting.status === "cancelled") {
    return {
      kind: "cancelled",
      label: "Cancelled",
      tone: "neutral",
      detail: null,
    };
  }
  const since = watDaysBetween(meeting.scheduled_for, now.toISOString());
  if (since < 0) {
    return {
      kind: "upcoming",
      label: "Upcoming",
      tone: "neutral",
      detail: null,
    };
  }
  return {
    kind: "not_filed",
    label: "Not filed",
    tone: "danger",
    detail: since === 0 ? "Due today" : `${days(since)} since the meeting`,
  };
}
