import { describe, expect, it } from "vitest";
import { blockingGate, gateStates, type ChapterApproval } from "./chapter-data";

function approval(overrides: Partial<ChapterApproval> = {}): ChapterApproval {
  const row: Record<string, unknown> = {
    id: "a",
    chapter_id: "c",
    conditional: false,
    conditional_deadline: null,
    outcome: null,
    decided_at: null,
    coordinator_id: null,
    countersigned_by: null,
    all_gates_clear: false,
  };
  const flags = [
    "gate1_people",
    "gate2_selection",
    "gate3_fellowship",
    "gate4_venue",
    "gate5_commitment",
    "gate6_onboarding",
    "gate7_systems",
    "gate8_letter",
  ];
  flags.forEach((flag, index) => {
    const n = index + 1;
    row[flag] = true;
    row[`gate${n}_confirmed_at`] = "2026-01-01T00:00:00Z";
    row[`gate${n}_confirmed_by`] = "person";
    row[`gate${n}_evidence`] = null;
  });
  return { ...(row as ChapterApproval), ...overrides };
}

describe("chapter gates", () => {
  it("keeps the checklist order, with the fellowship letter last", () => {
    const gates = gateStates(approval());
    expect(gates.map((gate) => gate.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(gates[7]?.label).toBe("Fellowship letter");
  });

  it("reads each gate's own confirmation", () => {
    const gates = gateStates(
      approval({ gate4_venue: false, gate4_confirmed_by: null })
    );
    expect(gates[3]).toMatchObject({ confirmed: false, confirmedBy: null });
    expect(gates[2]).toMatchObject({ confirmed: true, confirmedBy: "person" });
  });

  it("names nothing as blocking when all eight are clear", () => {
    expect(blockingGate(gateStates(approval()))).toBeNull();
  });

  it("names the first open gate, not the last", () => {
    const gates = gateStates(
      approval({ gate3_fellowship: false, gate8_letter: false })
    );
    expect(blockingGate(gates)?.number).toBe(3);
  });

  it("blocks on gate 8 alone when seven gates are green", () => {
    const gates = gateStates(approval({ gate8_letter: false }));
    expect(blockingGate(gates)?.label).toBe("Fellowship letter");
  });
});
