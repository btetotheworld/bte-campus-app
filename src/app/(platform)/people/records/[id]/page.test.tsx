import { cleanup, screen } from "@testing-library/react";
import { renderWithQuery } from "@/test/render-with-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ access: vi.fn(), record: vi.fn() }));
vi.mock("@/lib/auth/permissions", () => ({ loadPlatformAccess: mocks.access }));
vi.mock("../record-data", () => ({
  loadPersonRecord: mocks.record,
  personStatusLabels: { pending: "Pending" },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("./verify-person-button", () => ({
  VerifyPersonButton: () => <button type="button">Verify person</button>,
}));
import PersonRecordPage from "./page";
const params = Promise.resolve({ id: "person-id" });
describe("PersonRecordPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.access.mockResolvedValue({
      isFounder: false,
      permissions: [{ module: "people", operation: "read" }],
    });
    mocks.record.mockResolvedValue({
      id: "person-id",
      full_name: "Example Person",
      status: "pending",
      kind: "community",
      created_at: "2026-09-09T12:00:00Z",
      verified_at: null,
      contact: null,
    });
  });
  afterEach(cleanup);
  it("lets read-only users view non-contact facts without a verify or edit action", async () => {
    renderWithQuery(await PersonRecordPage({ params }));
    expect(
      screen.getByRole("heading", { name: "Example Person" })
    ).toBeVisible();
    expect(
      screen.getByText(
        /You do not have access to this person's contact details/
      )
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Verify person" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit person record" })
    ).not.toBeInTheDocument();
    expect(screen.getByText(/13:00 WAT/)).toBeVisible();
    expect(screen.getByText(/Pending hides the public profile/)).toBeVisible();
  });
  it("blocks callers without read permission before loading the record", async () => {
    mocks.access.mockResolvedValue({ isFounder: false, permissions: [] });
    renderWithQuery(await PersonRecordPage({ params }));
    expect(mocks.record).not.toHaveBeenCalled();
  });
  it("shows verify as the primary action for pending records", async () => {
    mocks.access.mockResolvedValue({ isFounder: true, permissions: [] });
    renderWithQuery(await PersonRecordPage({ params }));
    expect(screen.getByRole("button", { name: "Verify person" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Edit person record" })
    ).not.toBeInTheDocument();
  });
  it("shows editing only to authorized editors with contact access", async () => {
    mocks.access.mockResolvedValue({ isFounder: true, permissions: [] });
    const record = await mocks.record();
    mocks.record.mockResolvedValue({
      ...record,
      status: "verified",
      contact: { email: "example@example.org", phone: null },
    });
    renderWithQuery(await PersonRecordPage({ params }));
    // Editing opens in a modal from a button, not a separate page.
    expect(
      screen.getByRole("button", { name: "Edit person record" })
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Verify person" })
    ).not.toBeInTheDocument();
  });
});
