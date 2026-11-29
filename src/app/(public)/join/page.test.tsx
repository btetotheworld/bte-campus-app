import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ department: vi.fn() }));
vi.mock("./join-data", () => ({ loadJoinDepartment: mocks.department }));

import JoinApplicationPage from "./page";

const DEPARTMENT_ID = "3f2b8c1e-6d4a-4f7b-9c2e-1a5d8e7f9b30";

function page(department?: string | string[]) {
  return JoinApplicationPage({
    searchParams: Promise.resolve(department ? { department } : {}),
  });
}

describe("JoinApplicationPage", () => {
  beforeEach(() => {
    mocks.department.mockReset();
    mocks.department.mockResolvedValue(null);
  });
  afterEach(cleanup);

  it("shows the general application and explains the unavailable account setup", async () => {
    render(await page());
    expect(
      screen.getByRole("heading", { name: "Apply to join BTE" })
    ).toBeVisible();
    expect(
      screen.getByText(/Account setup is currently unavailable/)
    ).toBeVisible();
    expect(screen.queryByLabelText("Department")).not.toBeInTheDocument();
    expect(mocks.department).toHaveBeenCalledWith(undefined);
  });

  it("locks the department when the link names a public department", async () => {
    mocks.department.mockResolvedValue({
      id: DEPARTMENT_ID,
      name: "BTE Campus Team",
    });
    render(await page(DEPARTMENT_ID));
    expect(
      screen.getByRole("heading", { name: "Apply to join BTE Campus Team" })
    ).toBeVisible();
    expect(screen.getByLabelText("Department")).toHaveValue("BTE Campus Team");
    expect(
      document.querySelector('input[type="hidden"][name="departmentId"]')
    ).toHaveValue(DEPARTMENT_ID);
  });

  it("falls back to the general application when the department is not public", async () => {
    render(await page(DEPARTMENT_ID));
    expect(
      screen.getByText(/That department is not open for applications/)
    ).toBeVisible();
    expect(screen.queryByLabelText("Department")).not.toBeInTheDocument();
  });

  it("ignores a repeated department parameter", async () => {
    render(await page([DEPARTMENT_ID, DEPARTMENT_ID]));
    expect(mocks.department).toHaveBeenCalledWith(undefined);
    expect(
      screen.getByRole("heading", { name: "Apply to join BTE" })
    ).toBeVisible();
  });
});
