import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  approve: vi.fn(),
  decline: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/actions/people", () => ({
  approveJoinApplication: mocks.approve,
  declineJoinApplication: mocks.decline,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

import { ApplicationDecisionForm } from "./application-decision-form";

describe("ApplicationDecisionForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.approve.mockResolvedValue({
      ok: false,
      error: "The application could not be approved.",
    });
  });
  afterEach(cleanup);

  it("uses the first active department when the requested department is archived", async () => {
    render(
      <ApplicationDecisionForm
        applicationId="application-id"
        departmentId="archived-department"
        departments={[
          { id: "active-department", name: "Active department" },
          { id: "another-department", name: "Another department" },
        ]}
      />
    );

    expect(
      screen.getByRole("combobox", { name: "Department" })
    ).toHaveTextContent("Active department");
    fireEvent.click(screen.getByRole("button", { name: "Approve application" }));

    await waitFor(() => {
      expect(mocks.approve).toHaveBeenCalledWith({
        applicationId: "application-id",
        departmentId: "active-department",
        role: "member",
      });
    });
  });

  it("keeps the requested department selected when it is active", () => {
    render(
      <ApplicationDecisionForm
        applicationId="application-id"
        departmentId="another-department"
        departments={[
          { id: "active-department", name: "Active department" },
          { id: "another-department", name: "Another department" },
        ]}
      />
    );

    expect(
      screen.getByRole("combobox", { name: "Department" })
    ).toHaveTextContent("Another department");
  });
});
