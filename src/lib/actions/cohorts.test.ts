import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  access: vi.fn(),
  revalidate: vi.fn(),
  update: vi.fn(),
  result: { data: null as unknown, error: null as unknown },
}));

vi.mock("@/lib/auth/session", () => ({ getSessionPerson: mocks.session }));
vi.mock("@/lib/auth/permissions", () => ({ loadPlatformAccess: mocks.access }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => {
      const chain = {
        update: (values: unknown) => {
          mocks.update(values);
          return chain;
        },
        eq: () => chain,
        select: () => chain,
        maybeSingle: async () => mocks.result,
      };
      return chain;
    },
  }),
}));

import { updateCohortWindow } from "@/lib/actions/cohorts";

const input = {
  cohortId: "44444444-4444-4444-8444-400000000003",
  opensOn: "2026-12-16",
  closesOn: "2027-01-30",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.mockResolvedValue({ id: "person" });
  mocks.access.mockResolvedValue({
    isFounder: false,
    permissions: [{ module: "cohorts", operation: "update" }],
  });
  mocks.result = { data: { id: input.cohortId }, error: null };
});

describe("updateCohortWindow", () => {
  it("saves both dates and refreshes the public pages", async () => {
    expect(await updateCohortWindow(input)).toEqual({
      ok: true,
      data: { id: input.cohortId },
    });
    expect(mocks.update).toHaveBeenCalledWith({
      applications_open_at: "2026-12-16",
      applications_close_at: "2027-01-30",
    });
    expect(mocks.revalidate).toHaveBeenCalledWith("/apply");
  });

  it("refuses someone without cohorts update before writing", async () => {
    mocks.access.mockResolvedValue({ isFounder: false, permissions: [] });
    const result = await updateCohortWindow(input);
    expect(result.ok).toBe(false);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("refuses a backwards window before the session", async () => {
    const result = await updateCohortWindow({
      ...input,
      closesOn: "2026-12-01",
    });
    expect(result).toEqual({
      ok: false,
      error: "Applications must close on or after the day they open",
    });
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("explains the database's backwards-window refusal", async () => {
    mocks.result = { data: null, error: { code: "23514", message: "check" } };
    const result = await updateCohortWindow(input);
    expect(result).toEqual({
      ok: false,
      error: "Applications must close on or after the day they open.",
    });
  });
});
