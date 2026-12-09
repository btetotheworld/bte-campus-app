import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("keeps a design-system text size next to a text colour", () => {
    expect(cn("text-sm text-white", "text-body text-navy")).toBe(
      "text-body text-navy"
    );
  });

  it("still lets a later size replace an earlier one", () => {
    expect(cn("text-h2", "sm:text-h1", "text-hero")).toBe(
      "sm:text-h1 text-hero"
    );
  });
});
