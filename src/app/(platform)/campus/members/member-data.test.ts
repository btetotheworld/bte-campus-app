import { describe, expect, it } from "vitest";
import { OBSERVER_NOTE } from "@/lib/campus/observer";
import { latestPostBy, MEMBER_STATUS } from "./member-data";

describe("latestPostBy", () => {
  it("keeps the newest post per person per chapter, whatever the order", () => {
    const latest = latestPostBy([
      { chapter_id: "c1", person_id: "p1", posted_at: "2025-11-01T10:00:00Z" },
      { chapter_id: "c1", person_id: "p1", posted_at: "2025-11-20T10:00:00Z" },
      { chapter_id: "c1", person_id: "p1", posted_at: "2025-11-05T10:00:00Z" },
      { chapter_id: "c2", person_id: "p1", posted_at: "2025-10-01T10:00:00Z" },
    ]);
    expect(latest.get("c1:p1")).toBe("2025-11-20T10:00:00Z");
    expect(latest.get("c2:p1")).toBe("2025-10-01T10:00:00Z");
    expect(latest.has("c1:p2")).toBe(false);
  });
});

describe("member status copy", () => {
  it("never calls an observer inactive", () => {
    expect(MEMBER_STATUS.observer.label).toBe("Observer");
    expect(OBSERVER_NOTE.toLowerCase()).not.toContain("inactive");
    expect(OBSERVER_NOTE).not.toContain("\u2014");
  });
});
