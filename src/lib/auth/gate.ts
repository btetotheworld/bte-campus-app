import { NextResponse, type NextRequest } from "next/server";
import { DASHBOARD_PATH, PATHNAME_HEADER } from "@/lib/auth/sign-in-path";
import {
  APP_SESSION_COOKIE,
  readApplicationSession,
} from "@/lib/auth/session-service";

function nextWithPathname(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

const PUBLIC_PREFIXES = [
  "/sign-in",
  "/login",
  "/auth/callback",
  "/auth/start",
  "/auth/recovery",
  "/auth/sign-out",
  "/auth/backchannel-logout",
  // Pages open to visitors; their data comes from a cookie-free client
  "/campuses",
  "/team",
  "/profiles",
  "/join",
];

/** @info - Says whether a path may be opened without a BTE ID session */
export function isPublicPath(pathname: string): boolean {
  const isAuthRoute = PUBLIC_PREFIXES.some((prefix) => {
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
  });
  if (isAuthRoute) return true;
  // The public home page. Exact match: every other path stays behind sign-in
  if (pathname === "/") return true;
  // The lead application's landing page. Exact match: the draft under it
  // needs a BTE ID session, because starting one is a create action
  if (pathname === "/apply") return true;
  return pathname === "/styleguide" || pathname.startsWith("/styleguide/");
}

/**
 * @info - Says whether a signed-in visitor to /sign-in goes on to the app.
 * A reason means the app sent them here on purpose, for example a BTE ID
 * login with no person record behind it. Bouncing them to / would send
 * them straight back here, so they stay and read why.
 */
export function shouldLeaveSignIn(searchParams: URLSearchParams): boolean {
  return !searchParams.has("reason");
}

/** @info - Sends anyone without a BTE ID session to sign in */
export async function gate(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const session = await readApplicationSession(
    request.cookies.get(APP_SESSION_COOKIE)?.value
  );

  if (!session && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (
    session &&
    pathname === "/sign-in" &&
    shouldLeaveSignIn(request.nextUrl.searchParams)
  ) {
    const url = request.nextUrl.clone();
    url.pathname = DASHBOARD_PATH;
    url.search = "";
    return NextResponse.redirect(url);
  }

  return nextWithPathname(request);
}
