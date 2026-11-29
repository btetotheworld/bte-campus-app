import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { maybeSingle, eq, select, from };
});

vi.mock("@/lib/supabase/public", () => ({
  createPublicClient: () => ({ from: mocks.from }),
}));

import { loadJoinDepartment } from "./join-data";

const DEPARTMENT_ID = "3f2b8c1e-6d4a-4f7b-9c2e-1a5d8e7f9b30";

describe("loadJoinDepartment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([undefined, "", "not-a-uuid", "55555555"])(
    "returns null for %s without reading the database",
    async (id) => {
      expect(await loadJoinDepartment(id)).toBeNull();
      expect(mocks.from).not.toHaveBeenCalled();
    }
  );

  it("reads only the id and name of the requested department", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: { id: DEPARTMENT_ID, name: "BTE Campus Team" },
      error: null,
    });
    expect(await loadJoinDepartment(DEPARTMENT_ID)).toEqual({
      id: DEPARTMENT_ID,
      name: "BTE Campus Team",
    });
    expect(mocks.from).toHaveBeenCalledWith("departments");
    expect(mocks.select).toHaveBeenCalledWith("id, name");
    expect(mocks.eq).toHaveBeenCalledWith("id", DEPARTMENT_ID);
  });

  it("returns null when the department is not public", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await loadJoinDepartment(DEPARTMENT_ID)).toBeNull();
  });

  it("throws when the read fails so the error state shows", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: null,
      error: { message: "boom" },
    });
    await expect(loadJoinDepartment(DEPARTMENT_ID)).rejects.toThrow(
      "The department could not be loaded."
    );
  });
});
