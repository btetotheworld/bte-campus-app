import { describe, expect, it } from "vitest";
import { setPersonExitStatusSchema } from "@/lib/schemas/person-status";

const personId = "11111111-1111-1111-1111-100000000002";

describe("setPersonExitStatusSchema", () => {
  it.each(["hidden", "inactive"])("accepts %s", (status) => {
    expect(
      setPersonExitStatusSchema.safeParse({ personId, status }).success
    ).toBe(true);
  });

  it.each(["pending", "verified", ""])(
    "never sets %s through the exit path",
    (status) => {
      expect(
        setPersonExitStatusSchema.safeParse({ personId, status }).success
      ).toBe(false);
    }
  );

  it("rejects fields outside the write contract", () => {
    expect(
      setPersonExitStatusSchema.safeParse({
        personId,
        status: "hidden",
        verified_at: null,
      }).success
    ).toBe(false);
  });
});
