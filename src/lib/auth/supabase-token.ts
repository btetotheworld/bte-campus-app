import { SignJWT } from "jose";
import { supabaseJwtSecret } from "@/lib/auth/bte-env";

export const SUPABASE_TOKEN_TTL_SECONDS = 60 * 60;

export type SupabaseToken = {
  token: string;
  expiresAt: number;
};

/**
 * @info - Signs a Supabase JWT carrying the verified BTE ID identity
 */
export async function mintSupabaseToken(input: {
  sub: string;
  email: string | null;
  bteSid: string | null;
}): Promise<SupabaseToken> {
  const secret = new TextEncoder().encode(supabaseJwtSecret());
  const issuedAt = Math.floor(Date.now() / 1000);
  const expiresAt = issuedAt + SUPABASE_TOKEN_TTL_SECONDS;

  const token = await new SignJWT({
    role: "authenticated",
    bte_sid: input.bteSid ?? undefined,
    email: input.email ?? undefined,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(input.sub)
    .setAudience("authenticated")
    .setIssuedAt(issuedAt)
    .setExpirationTime(expiresAt)
    .sign(secret);

  return { token, expiresAt: expiresAt * 1000 };
}
