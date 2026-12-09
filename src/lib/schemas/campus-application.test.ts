import { describe, expect, it } from "vitest";
import {
  campusApplicationDraftSchema,
  startCampusApplicationSchema,
} from "@/lib/schemas/campus-application";

const draft = {
  applicationId: "99999999-9999-4999-8999-999999999999",
  submit: false,
  campusName: "Lagos State University",
  campusCity: "Lagos",
  leadGraduationYear: "",
  assistantName: "",
  assistantEmail: "",
  assistantGraduationYear: "",
  trackRecord: "",
  videoUrl: "",
  answerProblem: "",
  answerFaithMethod: "",
  answerFailure: "",
  availabilityNote: "",
};

describe("startCampusApplicationSchema", () => {
  it("needs a campus and city", () => {
    const result = startCampusApplicationSchema.safeParse({
      fullName: "Tolu Ade",
      email: "tolu@example.com",
      campusName: "",
      campusCity: "",
    });
    expect(result.success).toBe(false);
  });

  it("normalises the email", () => {
    const result = startCampusApplicationSchema.parse({
      fullName: " Tolu Ade ",
      email: " Tolu@Example.com ",
      campusName: "LASU",
      campusCity: "Lagos",
    });
    expect(result.email).toBe("tolu@example.com");
    expect(result.fullName).toBe("Tolu Ade");
  });
});

describe("campusApplicationDraftSchema", () => {
  it("saves an unfinished draft with blanks as null", () => {
    const result = campusApplicationDraftSchema.parse(draft);
    expect(result.leadGraduationYear).toBeNull();
    expect(result.trackRecord).toBeNull();
    expect(result.videoUrl).toBeNull();
  });

  it("turns a year into a number", () => {
    const result = campusApplicationDraftSchema.parse({
      ...draft,
      leadGraduationYear: "2027",
    });
    expect(result.leadGraduationYear).toBe(2027);
  });

  it.each([
    ["leadGraduationYear", "27"],
    ["assistantEmail", "not an email"],
    ["videoUrl", "http://example.com/video"],
  ])("rejects a bad %s", (field, value) => {
    const result = campusApplicationDraftSchema.safeParse({
      ...draft,
      [field]: value,
    });
    expect(result.success).toBe(false);
  });

  it("refuses fields it does not know", () => {
    const result = campusApplicationDraftSchema.safeParse({
      ...draft,
      status: "offered",
    });
    expect(result.success).toBe(false);
  });
});
