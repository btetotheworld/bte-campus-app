import { beforeEach, describe, expect, it, vi } from "vitest";

type Result = { data: unknown; error: unknown };

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  access: vi.fn(),
  revalidate: vi.fn(),
  results: new Map<string, Result[]>(),
  calls: [] as Array<{ table: string; method: string; args: unknown[] }>,
}));

// Each table returns its configured results in order, one per query.
function builder(table: string) {
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "is", "update"]) {
    chain[method] = (...args: unknown[]) => {
      mocks.calls.push({ table, method, args });
      return chain;
    };
  }
  const next = () =>
    mocks.results.get(table)?.shift() ?? {
      data: null,
      error: { message: "unset" },
    };
  chain.maybeSingle = async () => next();
  chain.then = (resolve: (value: Result) => unknown) => resolve(next());
  return chain;
}

vi.mock("@/lib/auth/session", () => ({ getSessionPerson: mocks.session }));
vi.mock("@/lib/auth/permissions", () => ({ getSessionAccess: mocks.access }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: builder }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));

import { setPersonExitStatus } from "@/lib/actions/person-status";

const personId = "11111111-1111-1111-1111-100000000002";
const actorId = "11111111-1111-1111-1111-100000000009";

function updates() {
  return mocks.calls.filter(
    (call) => call.table === "people" && call.method === "update"
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.calls.length = 0;
  mocks.results.clear();
  mocks.session.mockResolvedValue({ id: actorId });
  mocks.access.mockResolvedValue({
    isFounder: false,
    permissions: [{ module: "people", operation: "update" }],
  });
  mocks.results.set("people", [
    { data: { id: personId, status: "verified" }, error: null },
    { data: { id: personId }, error: null },
  ]);
  mocks.results.set("platform_roles", [{ data: [], error: null }]);
  mocks.results.set("memberships", [
    { data: [{ role: "member" }], error: null },
  ]);
});

describe("setPersonExitStatus", () => {
  it("rejects a status outside the exit path", async () => {
    expect(
      (await setPersonExitStatus({ personId, status: "verified" })).ok
    ).toBe(false);
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("requires a signed-in person", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await setPersonExitStatus({ personId, status: "hidden" })).ok).toBe(
      false
    );
    expect(mocks.calls).toHaveLength(0);
  });

  it("refuses to change the caller's own status", async () => {
    mocks.session.mockResolvedValue({ id: personId });
    expect(
      (await setPersonExitStatus({ personId, status: "inactive" })).ok
    ).toBe(false);
    expect(mocks.calls).toHaveLength(0);
  });

  it("requires people update", async () => {
    mocks.access.mockResolvedValue({
      isFounder: false,
      permissions: [{ module: "people", operation: "read" }],
    });
    expect((await setPersonExitStatus({ personId, status: "hidden" })).ok).toBe(
      false
    );
    expect(mocks.calls).toHaveLength(0);
  });

  it("hides a person without checking platform roles", async () => {
    expect(await setPersonExitStatus({ personId, status: "hidden" })).toEqual({
      ok: true,
      data: { status: "hidden" },
    });
    expect(updates()[0]?.args[0]).toEqual({ status: "hidden" });
    expect(mocks.calls.some((call) => call.table === "platform_roles")).toBe(
      false
    );
    expect(mocks.revalidate).toHaveBeenCalledWith(
      `/people/records/${personId}`
    );
  });

  it("makes a person inactive", async () => {
    const result = await setPersonExitStatus({ personId, status: "inactive" });
    expect(result.ok).toBe(true);
    expect(updates()[0]?.args[0]).toEqual({ status: "inactive" });
  });

  it("never makes a founder inactive", async () => {
    mocks.results.set("platform_roles", [
      { data: [{ role: "founder" }], error: null },
    ]);
    expect(await setPersonExitStatus({ personId, status: "inactive" })).toEqual(
      { ok: false, error: "A founder cannot be made inactive." }
    );
    expect(updates()).toHaveLength(0);
  });

  it("fails closed when roles cannot be read", async () => {
    mocks.results.set("platform_roles", [
      { data: null, error: { message: "offline" } },
    ]);
    expect(
      (await setPersonExitStatus({ personId, status: "inactive" })).ok
    ).toBe(false);
    expect(updates()).toHaveLength(0);
  });

  it("never hides a pending person, who would lose the verify path", async () => {
    mocks.results.set("people", [
      { data: { id: personId, status: "pending" }, error: null },
    ]);
    expect((await setPersonExitStatus({ personId, status: "hidden" })).ok).toBe(
      false
    );
    expect(updates()).toHaveLength(0);
  });

  it("leaves making a chapter lead inactive to the founder", async () => {
    mocks.results.set("memberships", [
      { data: [{ role: "member" }, { role: "campus_lead" }], error: null },
    ]);
    expect(await setPersonExitStatus({ personId, status: "inactive" })).toEqual(
      {
        ok: false,
        error:
          "Only a founder can make a coordinator, campus lead or assistant lead inactive.",
      }
    );
    expect(updates()).toHaveLength(0);
  });

  it("lets a founder make a chapter lead inactive", async () => {
    mocks.access.mockResolvedValue({ isFounder: true, permissions: [] });
    mocks.results.set("memberships", [
      { data: [{ role: "campus_lead" }], error: null },
    ]);
    expect(
      (await setPersonExitStatus({ personId, status: "inactive" })).ok
    ).toBe(true);
  });

  it.each([
    ["hidden", "hidden"],
    ["inactive", "inactive"],
    ["inactive", "hidden"],
  ])("refuses to move a %s person to %s", async (current, status) => {
    mocks.results.set("people", [
      { data: { id: personId, status: current }, error: null },
    ]);
    expect((await setPersonExitStatus({ personId, status })).ok).toBe(false);
    expect(updates()).toHaveLength(0);
  });

  it("does not claim success when no row is updated", async () => {
    mocks.results.set("people", [
      { data: { id: personId, status: "verified" }, error: null },
      { data: null, error: { message: "private SQL error" } },
    ]);
    const result = await setPersonExitStatus({ personId, status: "hidden" });
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("private SQL error");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
