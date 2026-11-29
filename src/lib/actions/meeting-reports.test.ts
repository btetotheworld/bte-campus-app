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
  for (const method of ["select", "eq", "insert"]) {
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

import { fileMeetingReport } from "@/lib/actions/meeting-reports";

const meetingId = "88888888-8888-8888-8888-800000000001";
const actorId = "11111111-1111-1111-1111-100000000003";
const input = {
  meetingId,
  attendance_total: 14,
  first_timers: 3,
  practitioner_block: "Intro to APIs",
  demonstrators: "Bisi",
  blocked: "Nobody",
  submissions_noted: "None",
  shift_ran: "full",
  shift_reason: "should be dropped",
  shift_feedback: "",
  coordinator_flags: "",
};

function inserts() {
  return mocks.calls.filter((call) => call.method === "insert");
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.calls.length = 0;
  mocks.results.clear();
  mocks.session.mockResolvedValue({ id: actorId });
  mocks.results.set("meetings", {
    data: { id: meetingId, status: "scheduled" },
    error: null,
  });
  mocks.results.set("meeting_reports", {
    data: { id: "report-id" },
    error: null,
  });
});

describe("fileMeetingReport", () => {
  it("rejects a shortened Shift with no reason before the session", async () => {
    expect(
      (
        await fileMeetingReport({
          ...input,
          shift_ran: "shortened",
          shift_reason: "",
        })
      ).ok
    ).toBe(false);
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("requires a signed-in person", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await fileMeetingReport(input)).ok).toBe(false);
    expect(mocks.calls).toHaveLength(0);
  });

  it("does not file a report for a cancelled meeting", async () => {
    mocks.results.set("meetings", {
      data: { id: meetingId, status: "cancelled" },
      error: null,
    });
    expect((await fileMeetingReport(input)).ok).toBe(false);
    expect(inserts()).toHaveLength(0);
  });

  it("files as the caller and drops a reason when the Shift ran in full", async () => {
    expect(await fileMeetingReport(input)).toEqual({
      ok: true,
      data: { id: "report-id" },
    });
    expect(inserts()[0]?.args[0]).toMatchObject({
      meeting_id: meetingId,
      filed_by: actorId,
      attendance_total: 14,
      shift_ran: "full",
      shift_reason: null,
      coordinator_flags: null,
    });
    expect(inserts()[0]?.args[0]).not.toHaveProperty("filed_at");
    expect(mocks.revalidate).toHaveBeenCalledWith(
      `/campus/meetings/${meetingId}`
    );
  });

  it("explains a second report for the same meeting", async () => {
    mocks.results.set("meeting_reports", {
      data: null,
      error: { code: "23505", message: "duplicate" },
    });
    expect(await fileMeetingReport(input)).toEqual({
      ok: false,
      error: "A report has already been filed for this meeting.",
    });
  });

  it("explains a refusal from another chapter's lead", async () => {
    mocks.results.set("meeting_reports", {
      data: null,
      error: { code: "42501", message: "row-level security" },
    });
    const result = await fileMeetingReport(input);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("row-level security");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
