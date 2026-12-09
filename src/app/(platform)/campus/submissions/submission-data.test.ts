import { describe, expect, it } from "vitest";
import { SUBMISSION_STATUS } from "./submission-data";

describe("SUBMISSION_STATUS", () => {
  it("names only a review and expo floor space as outcomes", () => {
    const labels = Object.values(SUBMISSION_STATUS)
      .map((s) => s.label.toLowerCase())
      .join(" ");
    for (const word of ["publish", "rank", "badge", "investor"]) {
      expect(labels).not.toContain(word);
    }
  });
});
