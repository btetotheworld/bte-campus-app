import type { chapter_status, Database } from "@/lib/db/types";
import type { StatusTone } from "@/components/bte/status-badge";

export type ChapterApproval =
  Database["public"]["Tables"]["chapter_approvals"]["Row"];

export const CHAPTER_STATUS: Record<
  chapter_status,
  { label: string; tone: StatusTone }
> = {
  approved: { label: "Approved", tone: "neutral" },
  active: { label: "Active", tone: "success" },
  at_risk: { label: "At risk", tone: "warning" },
  dormant: { label: "Dormant", tone: "neutral" },
  closed: { label: "Closed", tone: "neutral" },
};

// The eight gates of the Approval Checklist, in order. Gate 8 is last by
// design and only the founder confirms it.
export const GATES = [
  { number: 1, flag: "gate1_people", label: "People" },
  { number: 2, flag: "gate2_selection", label: "Selection" },
  { number: 3, flag: "gate3_fellowship", label: "Fellowship" },
  { number: 4, flag: "gate4_venue", label: "Venue" },
  { number: 5, flag: "gate5_commitment", label: "Commitment" },
  { number: 6, flag: "gate6_onboarding", label: "Onboarding" },
  { number: 7, flag: "gate7_systems", label: "Systems" },
  { number: 8, flag: "gate8_letter", label: "Fellowship letter" },
] as const;

export type Gate = (typeof GATES)[number];

export type GateState = Gate & {
  confirmed: boolean;
  confirmedAt: string | null;
  confirmedBy: string | null;
  evidence: string | null;
};

export function gateStates(approval: ChapterApproval): GateState[] {
  return GATES.map((gate) => {
    const n = gate.number;
    return {
      ...gate,
      confirmed: approval[gate.flag],
      confirmedAt: approval[`gate${n}_confirmed_at`],
      confirmedBy: approval[`gate${n}_confirmed_by`],
      evidence: approval[`gate${n}_evidence`],
    };
  });
}

/** The first open gate, in checklist order. Null when all eight are clear. */
export function blockingGate(gates: GateState[]): GateState | null {
  return gates.find((gate) => !gate.confirmed) ?? null;
}
