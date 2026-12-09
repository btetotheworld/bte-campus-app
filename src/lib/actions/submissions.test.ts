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
  for (const method of ["select", "insert"]) {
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

import { submitWork } from "@/lib/actions/submissions";

const chapterId = "77777777-7777-7777-7777-700000000001";
const actorId = "11111111-1111-1111-1111-100000000006";
const input = {
  chapterId,
  title: "Attendance tracker",
  description: "Logs who came each week.",
  links: "https://example.org/tracker",
  media_urls: "",
  unfinished: "",
};

function inserts() {
  return mocks.calls.filter((call) => call.method === "insert");
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.calls.length = 0;
  mocks.results.clear();
  mocks.session.mockResolvedValue({ id: actorId });
  mocks.results.set("submissions", { data: { id: "sub-id" }, error: null });
});

describe("submitWork", () => {
  it("rejects a missing title before the session", async () => {
    expect((await submitWork({ ...input, title: "" })).ok).toBe(false);
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("requires a signed-in person", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await submitWork(input)).ok).toBe(false);
    expect(mocks.calls).toHaveLength(0);
  });

  it("submits as the caller and never sets a status", async () => {
    expect(await submitWork(input)).toEqual({
      ok: true,
      data: { id: "sub-id" },
    });
    expect(inserts()[0]?.args[0]).toEqual({
      chapter_id: chapterId,
      person_id: actorId,
      title: "Attendance tracker",
      description: "Logs who came each week.",
      links: "https://example.org/tracker",
      media_urls: null,
      unfinished: null,
    });
    expect(mocks.revalidate).toHaveBeenCalledWith(
      "/campus/submissions",
      "layout"
    );
  });

  it("explains the observer rule from the database", async () => {
    mocks.results.set("submissions", {
      data: null,
      error: {
        code: "P0001",
        message:
          "Observers may not submit work. Post a build log to return to member status",
      },
    });
    const result = await submitWork(input);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain("Observers cannot submit");
  });

  it("explains a chapter the caller is not a member of", async () => {
    mocks.results.set("submissions", {
      data: null,
      error: { code: "42501", message: "rls" },
    });
    expect(await submitWork(input)).toEqual({
      ok: false,
      error: "You can only submit work to a chapter you are a member of.",
    });
  });

  it("reports any other failure without claiming success", async () => {
    mocks.results.set("submissions", {
      data: null,
      error: { code: "XX000", message: "boom" },
    });
    expect((await submitWork(input)).ok).toBe(false);
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
