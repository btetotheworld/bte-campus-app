import { describe, expect, it, vi } from "vitest";

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));

import { isPublicPath } from "./middleware";

describe("isPublicPath", () => {
  it.each([
    "/sign-in",
    "/forgot-password",
    "/auth/callback",
    "/styleguide",
    "/team",
    "/team/55555555-5555-5555-5555-500000000001",
    "/profiles/11111111-1111-1111-1111-100000000001",
    "/join",
  ])("lets visitors open %s", (pathname) => {
    expect(isPublicPath(pathname)).toBe(true);
  });

  it.each([
    "/",
    "/people",
    "/people/11111111-1111-1111-1111-100000000001",
    "/people/applications",
    "/departments",
    "/departments/55555555-5555-5555-5555-500000000001",
    "/profile",
    "/teams",
    "/joint",
    "/campus/chapters",
  ])("keeps %s behind sign-in", (pathname) => {
    expect(isPublicPath(pathname)).toBe(false);
  });
});
