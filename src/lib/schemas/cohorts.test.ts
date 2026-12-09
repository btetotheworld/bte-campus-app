import { describe, expect, it } from "vitest";
import { updateCohortWindowSchema } from "@/lib/schemas/cohorts";

const valid = {
  cohortId: "44444444-4444-4444-8444-400000000003",
  opensOn: "2026-12-16",
  closesOn: "2027-01-30",
};

describe("updateCohortWindowSchema", () => {
  it("accepts a window that closes after it opens", () => {
    expect(updateCohortWindowSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts a one-day window", () => {
    expect(
      updateCohortWindowSchema.safeParse({ ...valid, closesOn: valid.opensOn })
        .success
    ).toBe(true);
  });

  it("refuses a window that closes before it opens, on the close field", () => {
    const result = updateCohortWindowSchema.safeParse({
      ...valid,
      closesOn: "2026-12-01",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["closesOn"]);
  });

  it("refuses a blank date", () => {
    expect(
      updateCohortWindowSchema.safeParse({ ...valid, opensOn: "" }).success
    ).toBe(false);
  });
});
