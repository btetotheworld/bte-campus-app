import { describe, expect, it } from "vitest";
import { submitWorkSchema } from "@/lib/schemas/submissions";

const valid = {
  chapterId: "77777777-7777-7777-7777-700000000001",
  title: "  Chapter attendance tracker ",
  description: "Logs who came each week.",
  links: "",
  media_urls: "   ",
  unfinished: "No export yet.",
};

function issue(input: Record<string, unknown>) {
  const result = submitWorkSchema.safeParse(input);
  return result.success ? null : result.error.issues[0];
}

describe("submitWorkSchema", () => {
  it("accepts unfinished work and turns blank optional fields into null", () => {
    const parsed = submitWorkSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    expect(parsed.data).toMatchObject({
      title: "Chapter attendance tracker",
      links: null,
      media_urls: null,
      unfinished: "No export yet.",
    });
  });

  it.each(["title", "description"])("requires %s", (field) => {
    expect(issue({ ...valid, [field]: "  " })?.path).toEqual([field]);
  });

  it("refuses an overlong title", () => {
    expect(issue({ ...valid, title: "a".repeat(201) })?.path).toEqual([
      "title",
    ]);
  });

  it("refuses a chapter that is not an id", () => {
    expect(issue({ ...valid, chapterId: "unilag" })?.path).toEqual([
      "chapterId",
    ]);
  });

  it("refuses a status or any field the server sets", () => {
    expect(
      submitWorkSchema.safeParse({ ...valid, status: "expo_offered" }).success
    ).toBe(false);
  });
});
