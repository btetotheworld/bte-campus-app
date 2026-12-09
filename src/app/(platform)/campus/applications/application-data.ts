import type { application_status, reliability_result } from "@/lib/db/types";
import type { StatusTone } from "@/components/bte/status-badge";

export const APPLICATION_STATUS: Record<
  application_status,
  { label: string; tone: StatusTone }
> = {
  draft: { label: "Draft", tone: "neutral" },
  submitted: { label: "Submitted", tone: "neutral" },
  under_review: { label: "Under review", tone: "neutral" },
  interview: { label: "Interview", tone: "neutral" },
  offered: { label: "Offered", tone: "success" },
  conditional: { label: "Conditional", tone: "warning" },
  declined: { label: "Declined", tone: "neutral" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
  lapsed: { label: "Lapsed", tone: "neutral" },
};

export const RELIABILITY: Record<
  reliability_result,
  { label: string; tone: StatusTone }
> = {
  pass: { label: "Pass", tone: "success" },
  concern: { label: "Concern", tone: "warning" },
  fail: { label: "Fail", tone: "danger" },
};

export const DECISION_LABELS: Record<string, string> = {
  offer: "Offer",
  hold: "Hold",
  decline: "Decline",
};

/** "12 days left" or "3 days overdue", and whether it has gone red. */
export function deadlineText(daysLeft: number): {
  label: string;
  overdue: boolean;
} {
  if (daysLeft < 0) {
    const days = Math.abs(daysLeft);
    return {
      label: `${days} ${days === 1 ? "day" : "days"} overdue`,
      overdue: true,
    };
  }
  if (daysLeft === 0) return { label: "Due today", overdue: false };
  return {
    label: `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`,
    overdue: false,
  };
}
