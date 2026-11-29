import { describe, expect, it } from "vitest";
import { fileMeetingReportSchema } from "@/lib/schemas/meeting-reports";

const valid = {
  meetingId: "88888888-8888-8888-8888-800000000001",
  attendance_total: 14,
  first_timers: 3,
  practitioner_block: "Intro to APIs",
  demonstrators: "Bisi",
  blocked: "Nobody",
  submissions_noted: "None",
  shift_ran: "full",
  shift_reason: "",
  shift_feedback: "",
  coordinator_flags: "",
};

function issue(input: Record<string, unknown>) {
  const result = fileMeetingReportSchema.safeParse(input);
  return result.success ? null : result.error.issues[0];
}

describe("fileMeetingReportSchema", () => {
  it("accepts a full report with a blank flags box", () => {
    const parsed = fileMeetingReportSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.coordinator_flags).toBeNull();
    expect(parsed.data?.shift_reason).toBeNull();
  });

  it.each([
    "practitioner_block",
    "demonstrators",
    "blocked",
    "submissions_noted",
  ])("requires %s, and whitespace is not an answer", (field) => {
    expect(issue({ ...valid, [field]: "   " })?.path).toEqual([field]);
  });

  it("refuses more first timers than people", () => {
    expect(issue({ ...valid, first_timers: 15 })?.path).toEqual([
      "first_timers",
    ]);
  });

  it.each([-1, 2.5])("refuses an attendance of %s", (value) => {
    expect(issue({ ...valid, attendance_total: value })).not.toBeNull();
  });

  it.each(["shortened", "missed"])(
    "asks for a reason when the Shift was %s",
    (shift) => {
      expect(issue({ ...valid, shift_ran: shift })?.path).toEqual([
        "shift_reason",
      ]);
      expect(
        fileMeetingReportSchema.safeParse({
          ...valid,
          shift_ran: shift,
          shift_reason: "Ran out of time",
        }).success
      ).toBe(true);
    }
  );

  it("never accepts who filed it or when", () => {
    expect(issue({ ...valid, filed_by: "someone" })).not.toBeNull();
    expect(issue({ ...valid, filed_at: "2026-01-01" })).not.toBeNull();
  });
});
