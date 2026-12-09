import type { SessionOptions } from "iron-session";
import { bteCookiePassword } from "@/lib/auth/bte-env";

export const BTE_FLOW_COOKIE = "bte_flow";
export const BTE_FLOW_TTL_SECONDS = 10 * 60;

export type BTEFlowSession = {
  verifier?: string;
  state?: string;
  returnTo?: string;
};

/** @info - Short lived cookie carrying the PKCE verifier and state across the redirect */
export function bteFlowOptions(): SessionOptions {
  return {
    cookieName: BTE_FLOW_COOKIE,
    password: bteCookiePassword(),
    ttl: BTE_FLOW_TTL_SECONDS,
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  };
}
