import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ department: vi.fn() }));
vi.mock("../public-directory-data", () => ({
  loadPublicDepartment: mocks.department,
  publicRoleLabel: (role: string) => role,
}));

import PublicDepartmentPage from "./page";

const DEPARTMENT_ID = "3f2b8c1e-6d4a-4f7b-9c2e-1a5d8e7f9b30";

describe("PublicDepartmentPage", () => {
  afterEach(cleanup);

  it("links visitors to apply with this department locked", async () => {
    mocks.department.mockResolvedValue({
      id: DEPARTMENT_ID,
      name: "BTE Campus Team",
      kind: "team",
      team: [],
    });
    render(
      await PublicDepartmentPage({
        params: Promise.resolve({ id: DEPARTMENT_ID }),
      })
    );
    expect(
      screen.getByRole("link", { name: "Apply to join this department" })
    ).toHaveAttribute("href", `/join?department=${DEPARTMENT_ID}`);
    expect(
      screen.getByText("This department has no public team members yet.")
    ).toBeVisible();
  });
});
