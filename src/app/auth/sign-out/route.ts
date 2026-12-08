import { NextResponse, type NextRequest } from "next/server";
import * as oidc from "openid-client";
import { getBTEConfig } from "@/lib/auth/bte-oidc";
import {
  APP_SESSION_COOKIE,
  readApplicationSession,
} from "@/lib/auth/session-service";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const session = await readApplicationSession(
    request.cookies.get(APP_SESSION_COOKIE)?.value
  );

  // The Supabase session is a second door into the same rows, so close both
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch (error) {
    console.error("Supabase sign out failed:", error);
  }

  // Revoking the grant server side is what makes signing out stay inside this app
  if (session?.refreshToken) {
    try {
      const config = await getBTEConfig();
      await oidc.tokenRevocation(config, session.refreshToken, {
        token_type_hint: "refresh_token",
      });
    } catch (error) {
      console.error("BTE ID token revocation failed:", error);
    }
  }

  // 303 turns the form POST into a GET at the sign in page
  const response = NextResponse.redirect(new URL("/sign-in", origin), 303);
  response.cookies.delete(APP_SESSION_COOKIE);
  return response;
}
