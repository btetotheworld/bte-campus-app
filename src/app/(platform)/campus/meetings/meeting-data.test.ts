import { describe, expect, it } from "vitest";
import type { meeting_status } from "@/lib/db/types";
import { reportState, watDaysBetween } from "./meeting-data";

const now = new Date("2026-03-10T09:00:00Z");
const meeting = (
  scheduled_for: string,
  status: meeting_status = "scheduled"
) => ({
  status,
  scheduled_for,
});

describe("watDaysBetween", () => {
  it("counts WAT days, so 23:30 UTC is already tomorrow", () => {
    expect(watDaysBetween("2026-03-01T15:00:00Z", "2026-03-01T23:30:00Z")).toBe(
      1
    );
  });
});

describe("reportState", () => {
  it("calls a same-day report filed the same day", () => {
    expect(
      reportState(
        meeting("2026-03-01T15:00:00Z", "held"),
        { filed_at: "2026-03-01T19:00:00Z" },
        now
      )
    ).toMatchObject({ kind: "filed", detail: "The same day", tone: "success" });
  });

  it("states how late a report was, without alarm", () => {
    expect(
      reportState(
        meeting("2026-03-01T15:00:00Z", "held"),
        { filed_at: "2026-03-04T10:00:00Z" },
        now
      )
    ).toMatchObject({ kind: "filed", detail: "3 days after the meeting" });
  });

  it("flags a past meeting with no report", () => {
    expect(reportState(meeting("2026-03-03T15:00:00Z"), null, now)).toEqual({
      kind: "not_filed",
      label: "Not filed",
      tone: "danger",
      detail: "7 days since the meeting",
    });
  });

  it("says due today on the day of the meeting", () => {
    expect(reportState(meeting("2026-03-10T08:00:00Z"), null, now).detail).toBe(
      "Due today"
    );
  });

  it("does not chase a cancelled or future meeting", () => {
    expect(
      reportState(meeting("2026-03-03T15:00:00Z", "cancelled"), null, now).kind
    ).toBe("cancelled");
    expect(reportState(meeting("2026-03-20T15:00:00Z"), null, now).kind).toBe(
      "upcoming"
    );
  });
});
