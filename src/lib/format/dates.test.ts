import { describe, expect, it } from "vitest";
import {
  daysUntil,
  formatCalendarDate,
  formatWatDateTime,
  watToday,
} from "@/lib/format/dates";

describe("dates", () => {
  it("shows a UTC timestamp in WAT", () => {
    expect(formatWatDateTime("2026-09-09T12:00:00Z")).toBe(
      "9 Sept 2026, 13:00 WAT"
    );
  });

  it("shows a calendar date without shifting it", () => {
    expect(formatCalendarDate("2026-01-01")).toBe("1 Jan 2026");
  });

  it("uses the WAT day, which starts an hour before the UTC day", () => {
    expect(watToday(new Date("2026-03-31T23:30:00Z"))).toBe("2026-04-01");
  });

  it.each([
    ["2026-04-01", 0],
    ["2026-04-15", 14],
    ["2026-03-25", -7],
  ])("counts days until %s", (value, expected) => {
    expect(daysUntil(value, new Date("2026-04-01T10:00:00Z"))).toBe(expected);
  });
});
