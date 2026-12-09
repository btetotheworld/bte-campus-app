import { describe, expect, it } from "vitest";
import {
  applicationWindow,
  cohortEndYear,
  type PublicCohort,
} from "./apply-data";

const cohort = (
  name: string,
  open: string | null,
  close: string | null
): PublicCohort => ({
  id: name,
  name,
  academic_year: "2026/2027",
  applications_open_at: open,
  applications_close_at: close,
});

describe("applicationWindow", () => {
  it("is open on the first and last day of the window", () => {
    const c = cohort("2027 Cohort", "2026-08-01", "2026-09-15");
    expect(applicationWindow([c], "2026-08-01")).toEqual({
      state: "open",
      cohort: c,
    });
    expect(applicationWindow([c], "2026-09-15").state).toBe("open");
  });

  it("is closed after the window, with no next cohort when none is dated ahead", () => {
    const c = cohort("2027 Cohort", "2026-08-01", "2026-09-15");
    expect(applicationWindow([c], "2026-12-09")).toEqual({
      state: "closed",
      next: null,
    });
  });

  it("names the soonest upcoming cohort when closed", () => {
    const later = cohort("2029 Cohort", "2028-08-01", "2028-09-15");
    const sooner = cohort("2028 Cohort", "2027-08-01", "2027-09-15");
    expect(applicationWindow([later, sooner], "2026-12-09")).toEqual({
      state: "closed",
      next: sooner,
    });
  });

  it("ignores cohorts without dates", () => {
    expect(
      applicationWindow([cohort("Undated", null, null)], "2026-12-09")
    ).toEqual({ state: "closed", next: null });
  });
});

describe("cohortEndYear", () => {
  it("reads the end of an academic year", () => {
    expect(cohortEndYear("2026/2027")).toBe(2027);
  });

  it("returns null for anything else", () => {
    expect(cohortEndYear("2027")).toBeNull();
    expect(cohortEndYear("2026/next")).toBeNull();
  });
});
