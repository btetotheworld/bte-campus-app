import { describe, expect, it } from "vitest";
import {
  RUBRIC,
  RUBRIC_MAX,
  scoreApplicationSchema,
  weightedTotal,
} from "@/lib/schemas/application-scores";

const valid = {
  applicationId: "66666666-6666-6666-6666-600000000003",
  score_groundwork: 3,
  score_track_record: 2,
  score_written: 2,
  score_video: 1,
  score_pair: 2,
  score_availability: 3,
  score_technical: 0,
  red_flags: "",
  decision: "hold",
};

describe("rubric", () => {
  it("weights groundwork three times and availability once", () => {
    expect(RUBRIC.find((d) => d.key === "score_groundwork")?.weight).toBe(3);
    expect(RUBRIC.find((d) => d.key === "score_availability")?.weight).toBe(1);
  });

  it("matches the database's weighted_total formula", () => {
    // 3*3 + 2*2 + 2*2 + 1*2 + 2*2 + 3*1 + 0*1
    expect(weightedTotal(valid)).toBe(26);
  });

  it("tops out at 39", () => {
    expect(RUBRIC_MAX).toBe(39);
  });

  it("treats an unscored dimension as zero while scoring is in progress", () => {
    expect(weightedTotal({ score_groundwork: 2 })).toBe(6);
  });
});

describe("scoreApplicationSchema", () => {
  it("accepts a complete score and blanks empty red flags", () => {
    const parsed = scoreApplicationSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.red_flags).toBeNull();
  });

  it.each([-1, 4, 1.5])("refuses a dimension score of %s", (score) => {
    expect(
      scoreApplicationSchema.safeParse({ ...valid, score_video: score }).success
    ).toBe(false);
  });

  it("refuses a missing dimension", () => {
    const missing: Record<string, unknown> = { ...valid };
    delete missing.score_pair;
    expect(scoreApplicationSchema.safeParse(missing).success).toBe(false);
  });

  it("never accepts a typed total or reviewer", () => {
    expect(
      scoreApplicationSchema.safeParse({ ...valid, weighted_total: 39 }).success
    ).toBe(false);
    expect(
      scoreApplicationSchema.safeParse({ ...valid, reviewer_id: "x" }).success
    ).toBe(false);
  });
});
