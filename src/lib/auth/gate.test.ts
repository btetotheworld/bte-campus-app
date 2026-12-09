import { describe, expect, it } from "vitest";

import { isPublicPath, shouldLeaveSignIn } from "@/lib/auth/gate";

describe("shouldLeaveSignIn", () => {
  it("sends a signed-in visitor on to the app", () => {
    expect(shouldLeaveSignIn(new URLSearchParams("next=%2F"))).toBe(true);
  });

  it.each(["unlinked", "inactive", "sign-out-failed"])(
    "keeps a signed-in visitor on sign-in when the reason is %s",
    (reason) => {
      // Leaving would loop: the platform layout sends them straight back
      expect(
        shouldLeaveSignIn(new URLSearchParams(`next=%2F&reason=${reason}`))
      ).toBe(false);
    }
  );
});

describe("isPublicPath", () => {
  it.each([
    "/",
    "/campuses",
    "/sign-in",
    "/auth/callback",
    "/auth/start",
    "/auth/recovery",
    "/auth/sign-out",
    "/auth/backchannel-logout",
    "/styleguide",
    "/team",
    "/team/55555555-5555-5555-5555-500000000001",
    "/profiles/11111111-1111-1111-1111-100000000001",
    "/join",
    "/apply",
  ])("lets visitors open %s", (pathname) => {
    expect(isPublicPath(pathname)).toBe(true);
  });

  it.each([
    "/dashboard",
    "/campuses-admin",
    "/people",
    "/people/11111111-1111-1111-1111-100000000001",
    "/people/applications",
    "/departments",
    "/departments/55555555-5555-5555-5555-500000000001",
    "/profile",
    "/teams",
    "/joint",
    "/campus/chapters",
    "/apply/application",
    "/applying",
  ])("keeps %s behind sign-in", (pathname) => {
    expect(isPublicPath(pathname)).toBe(false);
  });
});
