import { cookies } from "next/headers";
import { cache } from "react";
import {
  APP_SESSION_COOKIE,
  readApplicationSession,
  type ApplicationSession,
} from "@/lib/auth/session-service";

/** @info - The BTE ID session behind this request, if the cookie is valid */
export const getBTESession = cache(
  async function getBTESession(): Promise<ApplicationSession | null> {
    const cookieStore = await cookies();
    return readApplicationSession(cookieStore.get(APP_SESSION_COOKIE)?.value);
  }
);
