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
  for (const method of ["select", "eq", "in", "upsert"]) {
    chain[method] = (...args: unknown[]) => {
      mocks.calls.push({ table, method, args });
      return chain;
    };
  }
  const result = () =>
    mocks.results.get(table) ?? { data: null, error: { message: "unset" } };
  chain.maybeSingle = async () => result();
  chain.then = (resolve: (value: Result) => unknown) => resolve(result());
  return chain;
}

vi.mock("@/lib/auth/session", () => ({ getSessionPerson: mocks.session }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: builder }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));

import { scoreApplication } from "@/lib/actions/application-scores";

const applicationId = "66666666-6666-6666-6666-600000000003";
const actorId = "11111111-1111-1111-1111-100000000002";
const input = {
  applicationId,
  score_groundwork: 3,
  score_track_record: 2,
  score_written: 2,
  score_video: 1,
  score_pair: 2,
  score_availability: 3,
  score_technical: 0,
  red_flags: "  ",
  decision: "hold",
};

function upserts() {
  return mocks.calls.filter((call) => call.method === "upsert");
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.calls.length = 0;
  mocks.results.clear();
  mocks.session.mockResolvedValue({ id: actorId });
  mocks.results.set("platform_roles", {
    data: [{ role: "program_coordinator" }],
    error: null,
  });
  mocks.results.set("applications", {
    data: { id: applicationId, status: "submitted" },
    error: null,
  });
  mocks.results.set("application_scores", {
    data: { weighted_total: 26 },
    error: null,
  });
});

describe("scoreApplication", () => {
  it("rejects an incomplete score before checking the session", async () => {
    const missing: Record<string, unknown> = { ...input };
    delete missing.score_pair;
    expect((await scoreApplication(missing)).ok).toBe(false);
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("requires a signed-in person", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await scoreApplication(input)).ok).toBe(false);
    expect(mocks.calls).toHaveLength(0);
  });

  it("keeps scoring to the founder and the program coordinator", async () => {
    mocks.results.set("platform_roles", { data: [], error: null });
    expect(await scoreApplication(input)).toEqual({
      ok: false,
      error:
        "Only the program coordinator or a founder can score applications.",
    });
    expect(upserts()).toHaveLength(0);
  });

  it("does not score a draft", async () => {
    mocks.results.set("applications", {
      data: { id: applicationId, status: "draft" },
      error: null,
    });
    expect((await scoreApplication(input)).ok).toBe(false);
    expect(upserts()).toHaveLength(0);
  });

  it("saves the caller's own score and lets the database total it", async () => {
    expect(await scoreApplication(input)).toEqual({
      ok: true,
      data: { weighted_total: 26 },
    });
    const [row, options] = upserts()[0]?.args as [
      Record<string, unknown>,
      { onConflict: string },
    ];
    expect(row).toMatchObject({
      application_id: applicationId,
      reviewer_id: actorId,
      score_groundwork: 3,
      red_flags: null,
      decision: "hold",
    });
    expect(row).not.toHaveProperty("weighted_total");
    expect(options.onConflict).toBe("application_id,reviewer_id");
    expect(mocks.revalidate).toHaveBeenCalledWith(
      `/campus/applications/${applicationId}`
    );
  });

  it("does not leak a raw database error", async () => {
    mocks.results.set("application_scores", {
      data: null,
      error: { message: "private SQL error" },
    });
    const result = await scoreApplication(input);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("private SQL error");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
