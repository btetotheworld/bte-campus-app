import { beforeEach, describe, expect, it, vi } from "vitest";

type Result = { data: unknown; error: unknown };

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  access: vi.fn(),
  revalidate: vi.fn(),
  results: new Map<string, Result>(),
  calls: [] as Array<{ table: string; method: string; args: unknown[] }>,
}));

// Each table resolves to one configured result, whichever chain is used.
function builder(table: string) {
  const chain: Record<string, unknown> = {};
  const record =
    (method: string) =>
    (...args: unknown[]) => {
      mocks.calls.push({ table, method, args });
      return chain;
    };
  for (const method of ["select", "eq", "is", "in", "insert", "update"]) {
    chain[method] = record(method);
  }
  const result = () =>
    mocks.results.get(table) ?? { data: null, error: { message: "unset" } };
  chain.maybeSingle = async () => result();
  chain.then = (resolve: (value: Result) => unknown) => resolve(result());
  return chain;
}

vi.mock("@/lib/auth/session", () => ({ getSessionPerson: mocks.session }));
vi.mock("@/lib/auth/permissions", () => ({ getSessionAccess: mocks.access }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: builder }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));

import { assignMembership, endMembership } from "@/lib/actions/memberships";

const departmentId = "11111111-1111-1111-1111-100000000001";
const personId = "11111111-1111-1111-1111-100000000002";
const membershipId = "11111111-1111-1111-1111-100000000003";
const actorId = "11111111-1111-1111-1111-100000000009";

const peopleManager = {
  isFounder: false,
  permissions: [{ module: "people", operation: "update" }],
};

function called(table: string, method: string) {
  return mocks.calls.filter(
    (call) => call.table === table && call.method === method
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.calls.length = 0;
  mocks.results.clear();
  mocks.session.mockResolvedValue({ id: actorId });
  mocks.access.mockResolvedValue(peopleManager);
  mocks.results.set("departments", {
    data: { id: departmentId, archived_at: null },
    error: null,
  });
  mocks.results.set("people", {
    data: { id: personId, status: "verified" },
    error: null,
  });
  mocks.results.set("platform_roles", { data: [], error: null });
});

describe("assignMembership", () => {
  const input = { departmentId, personId, role: "member" };

  beforeEach(() => {
    mocks.results.set("memberships", {
      data: { id: membershipId },
      error: null,
    });
  });

  it("rejects invalid input before checking the session", async () => {
    expect((await assignMembership({ ...input, role: "founder" })).ok).toBe(
      false
    );
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("requires a signed-in person", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await assignMembership(input)).ok).toBe(false);
    expect(mocks.calls).toHaveLength(0);
  });

  it("requires people update", async () => {
    mocks.access.mockResolvedValue({
      isFounder: false,
      permissions: [{ module: "people", operation: "read" }],
    });
    expect((await assignMembership(input)).ok).toBe(false);
    expect(mocks.calls).toHaveLength(0);
  });

  it("adds a member with only the assignment fields", async () => {
    expect(await assignMembership(input)).toEqual({
      ok: true,
      data: { id: membershipId },
    });
    expect(called("memberships", "insert")[0]?.args[0]).toEqual({
      person_id: personId,
      department_id: departmentId,
      role: "member",
    });
    expect(mocks.revalidate).toHaveBeenCalledWith(
      `/departments/${departmentId}/members`
    );
  });

  it("keeps the coordinator role for founders", async () => {
    const result = await assignMembership({ ...input, role: "coordinator" });
    expect(result).toEqual({
      ok: false,
      error: "Only a founder can assign or end this role.",
    });
    expect(called("memberships", "insert")).toHaveLength(0);
  });

  it("stops a people manager assigning a chapter lead", async () => {
    const result = await assignMembership({ ...input, role: "campus_lead" });
    expect(result.ok).toBe(false);
    expect(called("memberships", "insert")).toHaveLength(0);
  });

  it("lets the program coordinator assign a chapter lead", async () => {
    mocks.results.set("platform_roles", {
      data: [{ role: "program_coordinator" }],
      error: null,
    });
    const result = await assignMembership({ ...input, role: "assistant_lead" });
    expect(result.ok).toBe(true);
  });

  it("refuses an archived department", async () => {
    mocks.results.set("departments", {
      data: { id: departmentId, archived_at: "2026-01-01T00:00:00Z" },
      error: null,
    });
    expect((await assignMembership(input)).ok).toBe(false);
    expect(called("memberships", "insert")).toHaveLength(0);
  });

  it("refuses an inactive person", async () => {
    mocks.results.set("people", {
      data: { id: personId, status: "inactive" },
      error: null,
    });
    expect((await assignMembership(input)).ok).toBe(false);
    expect(called("memberships", "insert")).toHaveLength(0);
  });

  it("explains a duplicate live role", async () => {
    mocks.results.set("memberships", {
      data: null,
      error: { code: "23505", message: "duplicate key" },
    });
    expect(await assignMembership(input)).toEqual({
      ok: false,
      error: "This person already holds that role in this department.",
    });
  });

  it("does not leak a raw database error", async () => {
    mocks.results.set("memberships", {
      data: null,
      error: { code: "42501", message: "private SQL error" },
    });
    const result = await assignMembership(input);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("private SQL error");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});

describe("endMembership", () => {
  const live = {
    id: membershipId,
    role: "member",
    department_id: departmentId,
    ended_at: null,
  };

  beforeEach(() => {
    mocks.results.set("memberships", { data: live, error: null });
  });

  it("requires people update", async () => {
    mocks.access.mockResolvedValue({ isFounder: false, permissions: [] });
    expect((await endMembership({ membershipId })).ok).toBe(false);
    expect(mocks.calls).toHaveLength(0);
  });

  it("sets ended_at instead of deleting the row", async () => {
    const result = await endMembership({ membershipId });
    expect(result.ok).toBe(true);
    const update = called("memberships", "update")[0]?.args[0] as {
      ended_at: string;
    };
    expect(update.ended_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(called("memberships", "is")[0]?.args).toEqual(["ended_at", null]);
  });

  it("refuses a membership that already ended", async () => {
    mocks.results.set("memberships", {
      data: { ...live, ended_at: "2026-01-01" },
      error: null,
    });
    expect((await endMembership({ membershipId })).ok).toBe(false);
    expect(called("memberships", "update")).toHaveLength(0);
  });

  it("leaves removing a lead to the founder", async () => {
    mocks.results.set("memberships", {
      data: { ...live, role: "campus_lead" },
      error: null,
    });
    mocks.results.set("platform_roles", {
      data: [{ role: "program_coordinator" }],
      error: null,
    });
    expect(await endMembership({ membershipId })).toEqual({
      ok: false,
      error: "Only a founder can assign or end this role.",
    });
    expect(called("memberships", "update")).toHaveLength(0);
  });

  it("lets a founder remove a lead", async () => {
    mocks.access.mockResolvedValue({ isFounder: true, permissions: [] });
    mocks.results.set("memberships", {
      data: { ...live, role: "campus_lead" },
      error: null,
    });
    expect((await endMembership({ membershipId })).ok).toBe(true);
  });
});
