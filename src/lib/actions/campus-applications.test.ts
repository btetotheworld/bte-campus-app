import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  revalidate: vi.fn(),
  rpc: vi.fn(),
  update: vi.fn(),
  result: { data: null as unknown, error: null as unknown },
}));

vi.mock("@/lib/auth/bte-session", () => ({ getBTESession: mocks.session }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc: mocks.rpc,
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

import {
  saveCampusApplication,
  startCampusApplication,
} from "@/lib/actions/campus-applications";

const start = {
  fullName: "Tolu Ade",
  email: "tolu@example.com",
  campusName: "Lagos State University",
  campusCity: "Lagos",
};

const draft = {
  applicationId: "99999999-9999-4999-8999-999999999999",
  submit: true,
  campusName: "Lagos State University",
  campusCity: "Lagos",
  leadGraduationYear: "2027",
  assistantName: "",
  assistantEmail: "",
  assistantGraduationYear: "",
  trackRecord: "Ran a build club.",
  videoUrl: "",
  answerProblem: "p",
  answerFaithMethod: "f",
  answerFailure: "x",
  availabilityNote: "Evenings",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.mockResolvedValue({ bteSub: "sub" });
  mocks.rpc.mockResolvedValue({ data: "app-id", error: null });
  mocks.result = { data: { id: "app-id", status: "submitted" }, error: null };
});

describe("startCampusApplication", () => {
  it("needs a BTE ID session", async () => {
    mocks.session.mockResolvedValue(null);
    const result = await startCampusApplication(start);
    expect(result).toEqual({
      ok: false,
      error: "Sign in with BTE ID before applying.",
    });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("starts through the database function", async () => {
    expect(await startCampusApplication(start)).toEqual({
      ok: true,
      data: { id: "app-id" },
    });
    expect(mocks.rpc).toHaveBeenCalledWith("start_campus_application", {
      p_full_name: "Tolu Ade",
      p_email: "tolu@example.com",
      p_campus_name: "Lagos State University",
      p_campus_city: "Lagos",
    });
  });

  it("shows the database's closed message", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "Applications are closed." },
    });
    expect(await startCampusApplication(start)).toEqual({
      ok: false,
      error: "Applications are closed.",
    });
  });
});

describe("saveCampusApplication", () => {
  it("submits by setting the status, never the timestamp", async () => {
    expect(await saveCampusApplication(draft)).toEqual({
      ok: true,
      data: { id: "app-id", submitted: true },
    });
    const values = mocks.update.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(values.status).toBe("submitted");
    expect(values).not.toHaveProperty("submitted_at");
    expect(values.lead_graduation_year).toBe(2027);
  });

  it("saves a draft without touching the status", async () => {
    mocks.result = { data: { id: "app-id", status: "draft" }, error: null };
    await saveCampusApplication({ ...draft, submit: false });
    const values = mocks.update.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(values).not.toHaveProperty("status");
  });

  it("passes on why the database refused the submission", async () => {
    mocks.result = {
      data: null,
      error: {
        code: "P0001",
        message:
          "The lead must graduate in 2027 or later to serve the whole year.",
      },
    };
    expect(await saveCampusApplication(draft)).toEqual({
      ok: false,
      error: "The lead must graduate in 2027 or later to serve the whole year.",
    });
  });

  it("hides any other database error", async () => {
    mocks.result = { data: null, error: { code: "42501", message: "rls" } };
    const result = await saveCampusApplication(draft);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).not.toContain("rls");
  });
});
