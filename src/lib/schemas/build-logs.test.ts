import { describe, expect, it } from "vitest";
import { postBuildLogSchema } from "@/lib/schemas/build-logs";

const valid = {
  chapterId: "77777777-7777-7777-7777-700000000001",
  kind: "stuck",
  body: "  Stuck on deploying the tracker.  ",
};

function issue(input: Record<string, unknown>) {
  const result = postBuildLogSchema.safeParse(input);
  return result.success ? null : result.error.issues[0];
}

describe("postBuildLogSchema", () => {
  it("accepts a stuck post and trims the body", () => {
    const parsed = postBuildLogSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.body).toBe("Stuck on deploying the tracker.");
  });

  it.each(["shipped", "learned", "stuck"])("accepts %s", (kind) => {
    expect(postBuildLogSchema.safeParse({ ...valid, kind }).success).toBe(true);
  });

  it("refuses any other kind", () => {
    expect(issue({ ...valid, kind: "inactive" })?.path).toEqual(["kind"]);
  });

  it("refuses an empty or whitespace body", () => {
    expect(issue({ ...valid, body: "   " })?.path).toEqual(["body"]);
  });

  it("refuses an overlong body", () => {
    expect(issue({ ...valid, body: "a".repeat(2001) })?.path).toEqual(["body"]);
  });

  it("refuses a chapter that is not an id", () => {
    expect(issue({ ...valid, chapterId: "unilag" })?.path).toEqual([
      "chapterId",
    ]);
  });

  it("refuses fields the server sets itself", () => {
    expect(
      postBuildLogSchema.safeParse({ ...valid, person_id: valid.chapterId })
        .success
    ).toBe(false);
  });
});
