import { describe, expect, it } from "vitest";
import { filterCampuses, type PublicCampus } from "./campus-data";

const campuses: PublicCampus[] = [
  { id: "1", name: "University of Lagos", city: "Lagos" },
  { id: "2", name: "Obafemi Awolowo University", city: "Ile-Ife" },
  { id: "3", name: "Covenant University", city: null },
];

describe("filterCampuses", () => {
  it("returns every campus for an empty or blank query", () => {
    expect(filterCampuses(campuses, "")).toEqual(campuses);
    expect(filterCampuses(campuses, "   ")).toEqual(campuses);
  });

  it("matches the campus name, ignoring case", () => {
    expect(filterCampuses(campuses, "OBAFEMI").map((c) => c.id)).toEqual(["2"]);
  });

  it("matches the city", () => {
    expect(filterCampuses(campuses, "lagos").map((c) => c.id)).toEqual(["1"]);
  });

  it("handles a campus with no city", () => {
    expect(filterCampuses(campuses, "covenant").map((c) => c.id)).toEqual([
      "3",
    ]);
  });

  it("returns nothing when no campus matches", () => {
    expect(filterCampuses(campuses, "kano")).toEqual([]);
  });
});
