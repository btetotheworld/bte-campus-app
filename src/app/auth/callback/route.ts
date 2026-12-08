import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import * as oidc from "openid-client";
import { getIronSession } from "iron-session";

import { bteRedirectUri, bteResource } from "@/lib/auth/bte-env";
import { bteFlowOptions, type BTEFlowSession } from "@/lib/auth/bte-flow";
import { getBTEConfig } from "@/lib/auth/bte-oidc";
import { safeReturnTo } from "@/lib/auth/return-to";
import {
  APP_SESSION_COOKIE,
  applicationSessionCookieOptions,
  createApplicationSession,
} from "@/lib/auth/session-service";

export const runtime = "nodejs";

function claimValue(claims: oidc.IDToken, name: string): string | null {
  const value = claims[name];
  return typeof value === "string" ? value : null;
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const flowSession = await getIronSession<BTEFlowSession>(
    await cookies(),
    bteFlowOptions()
  );

  try {
    // BTE ID sends error and error_description instead of a code
    if (request.nextUrl.searchParams.has("error")) {
      throw new Error(
        `BTE ID refused the sign-in: ${request.nextUrl.searchParams.get("error")}`
      );
    }

    const code = request.nextUrl.searchParams.get("code");
    if (!code) {
      throw new Error("The callback arrived without an authorization code");
    }

    const { verifier, state, returnTo } = flowSession;
    if (!verifier || !state) {
      throw new Error(
        "The sign-in attempt expired, or started in another browser"
      );
    }

    const config = await getBTEConfig();
    const redirectUri = bteRedirectUri(origin);
    const tokens = await oidc.authorizationCodeGrant(
      config,
      new URL(request.url),
      {
        expectedState: state,
        pkceCodeVerifier: verifier,
        idTokenExpected: true,
      },
      {
        // Both are required back at the token endpoint, the library sends neither
        redirect_uri: redirectUri,
        resource: bteResource(),
      }
    );

    const claims = tokens.claims();
    if (!claims?.sub) {
      throw new Error("The ID token carried no subject");
    }
    if (!tokens.access_token) {
      throw new Error("BTE ID returned no access token");
    }
    // Without offline_access there is no refresh token; the person can still sign in
    if (!tokens.refresh_token) {
      console.warn(
        "BTE ID returned no refresh token. Ask for the offline_access scope."
      );
    }

    const sessionToken = await createApplicationSession({
      bteSub: claims.sub,
      email: claimValue(claims, "email"),
      name: claimValue(claims, "name"),
      picture: claimValue(claims, "picture"),
      emailVerified: claims.email_verified === true,
      bteSid: claimValue(claims, "sid"),
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? null,
      accessTokenExpiresIn: tokens.expires_in ?? 600,
    });

    // The code and its verifier are single use, so the login cookie must go
    await flowSession.destroy();

    const response = NextResponse.redirect(
      new URL(safeReturnTo(returnTo), origin)
    );
    response.cookies.set(
      APP_SESSION_COOKIE,
      sessionToken,
      applicationSessionCookieOptions()
    );
    return response;
  } catch (error) {
    await flowSession.destroy();
    console.error("BTE callback failed:", error);
    return NextResponse.redirect(new URL("/sign-in?reason=bte", origin));
  }
}
