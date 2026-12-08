import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import * as oidc from "openid-client";
import { getIronSession } from "iron-session";

import { BTE_SCOPES, bteRedirectUri, bteResource } from "@/lib/auth/bte-env";
import { bteFlowOptions, type BTEFlowSession } from "@/lib/auth/bte-flow";
import { getBTEConfig } from "@/lib/auth/bte-oidc";
import { safeReturnTo } from "@/lib/auth/return-to";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const config = await getBTEConfig();

  const verifier = oidc.randomPKCECodeVerifier();
  const state = oidc.randomState();

  // The verifier and state have to survive the trip to BTE ID and back
  const flowSession = await getIronSession<BTEFlowSession>(
    await cookies(),
    bteFlowOptions()
  );
  flowSession.verifier = verifier;
  flowSession.state = state;
  flowSession.returnTo = safeReturnTo(request.nextUrl.searchParams.get("next"));
  await flowSession.save();

  const url = oidc.buildAuthorizationUrl(config, {
    redirect_uri: bteRedirectUri(request.nextUrl.origin),
    scope: BTE_SCOPES,
    // Signing out no longer ends the BTE ID session, so signing in must not reuse it
    prompt: "login",
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: "S256",
    state,
    resource: bteResource(),
  });

  return NextResponse.redirect(url);
}
