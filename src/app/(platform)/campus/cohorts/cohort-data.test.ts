import { describe, expect, it } from "vitest";
import { applicationState, type CohortRow } from "./cohort-data";

const cohort = (
  opens: string | null,
  closes: string | null,
  status = "planned"
): CohortRow => ({
  id: "c",
  name: "2027 Cohort",
  academic_year: "2026/2027",
  status,
  applications_open_at: opens,
  applications_close_at: closes,
});

describe("applicationState", () => {
  it.each([
    [cohort("2026-12-16", "2027-01-30"), "2026-12-15", "Not open yet"],
    [cohort("2026-12-16", "2027-01-30"), "2026-12-16", "Open now"],
    [cohort("2026-12-16", "2027-01-30"), "2027-01-30", "Open now"],
    [cohort("2026-12-16", "2027-01-30"), "2027-01-31", "Closed"],
    [cohort(null, null), "2026-12-16", "No dates set"],
    [
      cohort("2024-08-01", "2024-09-15", "completed"),
      "2024-08-02",
      "Completed",
    ],
  ])("says %# correctly", (row, today, expected) => {
    expect(applicationState(row, today)).toBe(expected);
  });
});
