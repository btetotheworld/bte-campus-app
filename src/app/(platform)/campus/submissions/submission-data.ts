import type { submission_status } from "@/lib/db/types";
import type { StatusTone } from "@/components/bte/status-badge";

// The only outcomes are a review and an offer of expo floor space
// (SLICE_BRIEFS.md submissions). Nothing here implies publication or ranking.
export const SUBMISSION_STATUS: Record<
  submission_status,
  { label: string; tone: StatusTone }
> = {
  submitted: { label: "Submitted", tone: "neutral" },
  in_review: { label: "In review", tone: "neutral" },
  reviewed: { label: "Reviewed", tone: "success" },
  expo_offered: { label: "Offered expo floor space", tone: "success" },
};
