import { beforeEach, describe, expect, it, vi } from "vitest";

type Result = { data: unknown; error: unknown };

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  revalidate: vi.fn(),
  results: new Map<string, Result>(),
  calls: [] as Array<{ table: string; method: string; args: unknown[] }>,
}));

function builder(table: string) {
  const chain: Record<string, unknown> = {};
  for (const method of ["select", "eq", "order", "limit", "insert"]) {
    chain[method] = (...args: unknown[]) => {
      mocks.calls.push({ table, method, args });
      return chain;
    };
  }
  chain.maybeSingle = async () =>
    mocks.results.get(table) ?? { data: null, error: { message: "unset" } };
  return chain;
}

vi.mock("@/lib/auth/session", () => ({ getSessionPerson: mocks.session }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: builder }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));

import { postBuildLog } from "@/lib/actions/build-logs";

const chapterId = "77777777-7777-7777-7777-700000000001";
const termId = "88888888-8888-8888-8888-800000000003";
const actorId = "11111111-1111-1111-1111-100000000012";
const input = { chapterId, kind: "stuck", body: "Stuck on the export." };

function inserts() {
  return mocks.calls.filter((call) => call.method === "insert");
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.calls.length = 0;
  mocks.results.clear();
  mocks.session.mockResolvedValue({ id: actorId });
  mocks.results.set("terms", { data: { id: termId }, error: null });
  mocks.results.set("build_logs", { data: { id: "log-id" }, error: null });
});

describe("postBuildLog", () => {
  it("rejects an empty body before the session", async () => {
    expect((await postBuildLog({ ...input, body: " " })).ok).toBe(false);
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("requires a signed-in person", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await postBuildLog(input)).ok).toBe(false);
    expect(mocks.calls).toHaveLength(0);
  });

  it("posts as the caller against the chapter's latest term", async () => {
    expect(await postBuildLog(input)).toEqual({
      ok: true,
      data: { id: "log-id" },
    });
    expect(inserts()[0]?.args[0]).toEqual({
      chapter_id: chapterId,
      person_id: actorId,
      term_id: termId,
      kind: "stuck",
      body: "Stuck on the export.",
    });
    const orders = mocks.calls
      .filter((call) => call.table === "terms" && call.method === "order")
      .map((call) => call.args);
    expect(orders).toEqual([
      ["academic_year", { ascending: false }],
      ["term_number", { ascending: false }],
    ]);
    expect(mocks.revalidate).toHaveBeenCalledWith("/campus/build-log");
  });

  it("posts with no term when the chapter has none yet", async () => {
    mocks.results.set("terms", { data: null, error: null });
    expect((await postBuildLog(input)).ok).toBe(true);
    expect(inserts()[0]?.args[0]).toMatchObject({ term_id: null });
  });

  it("does not post when the term lookup fails", async () => {
    mocks.results.set("terms", { data: null, error: { message: "down" } });
    expect((await postBuildLog(input)).ok).toBe(false);
    expect(inserts()).toHaveLength(0);
  });

  it("explains a post outside the caller's chapter", async () => {
    mocks.results.set("build_logs", {
      data: null,
      error: { code: "42501", message: "rls" },
    });
    expect(await postBuildLog(input)).toEqual({
      ok: false,
      error: "You can only post build logs in a chapter you belong to.",
    });
  });

  it("reports any other failure without claiming success", async () => {
    mocks.results.set("build_logs", {
      data: null,
      error: { code: "XX000", message: "boom" },
    });
    expect((await postBuildLog(input)).ok).toBe(false);
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
