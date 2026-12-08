import { sealData, unsealData } from "iron-session";
import { bteCookiePassword } from "@/lib/auth/bte-env";

export const APP_SESSION_COOKIE = "bte_session";
export const APP_SESSION_MAX_AGE = 30 * 24 * 60 * 60;

export type ApplicationSession = {
  bteSub: string;
  email: string | null;
  name: string | null;
  picture: string | null;
  emailVerified: boolean;
  bteSid: string | null;
  accessToken: string;
  refreshToken: string | null;
  accessTokenExpiresAt: number;
};

export type NewApplicationSession = Omit<
  ApplicationSession,
  "accessTokenExpiresAt"
> & {
  accessTokenExpiresIn: number;
};

/** @info - Cookie flags for the session cookie, shared by every writer */
export function applicationSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: APP_SESSION_MAX_AGE,
  };
}

/** @info - Seals the person and their tokens into the session cookie value */
export async function createApplicationSession(
  input: NewApplicationSession
): Promise<string> {
  const { accessTokenExpiresIn, ...rest } = input;
  const session: ApplicationSession = {
    ...rest,
    accessTokenExpiresAt: Date.now() + accessTokenExpiresIn * 1000,
  };
  return sealApplicationSession(session);
}

/** @info - Re-seals an existing session, e.g. after refreshing the database token */
export async function sealApplicationSession(
  session: ApplicationSession
): Promise<string> {
  return sealData(session, {
    password: bteCookiePassword(),
    ttl: APP_SESSION_MAX_AGE,
  });
}

/** @info - Reads the session cookie, treating a tampered or expired seal as signed out */
export async function readApplicationSession(
  token: string | undefined
): Promise<ApplicationSession | null> {
  if (!token) return null;
  try {
    const session = await unsealData<ApplicationSession>(token, {
      password: bteCookiePassword(),
      ttl: APP_SESSION_MAX_AGE,
    });
    if (typeof session?.bteSub !== "string") return null;
    return session;
  } catch {
    // A cookie that will not unseal is not a session, so the caller sees signed out
    return null;
  }
}
