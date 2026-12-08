const DEFAULT_ISSUER = "https://id-staging.believerstechexpo.com";

/** @info - Scopes BTE ID must grant; offline_access is what returns a refresh token */
export const BTE_SCOPES = "openid profile email offline_access";

function readEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to .env.local before anyone signs in with BTE ID.`
    );
  }
  return value;
}

/** @info - BTE ID issuer, defaulting to staging when unset */
export function bteIssuer(): URL {
  return new URL(process.env.BTE_OIDC_ISSUER ?? DEFAULT_ISSUER);
}

/** @info - Client id this app is registered under with BTE ID */
export function bteClientId(): string {
  return readEnv("BTE_CLIENT_ID");
}

/** @info - Client secret BTE ID uses to authenticate this app */
export function bteClientSecret(): string {
  return readEnv("BTE_CLIENT_SECRET");
}

/** @info - Audience the access token must carry for the Core API to accept it */
export function bteResource(): string {
  return readEnv("BTE_CORE_API_RESOURCE");
}

/** @info - Cookie encryption key derived so no extra secret has to be managed */
export function bteCookiePassword(): string {
  // iron-session runs HKDF over this, so a stable suffix is enough
  return `${bteClientSecret()}:bte-session-cookie`.padEnd(32, "0");
}

/** @info - Address BTE ID sends people back to, as registered with them */
export function bteRedirectUri(origin: string): string {
  return process.env.BTE_REDIRECT_URI ?? `${origin}/auth/callback`;
}

/** @info - Local Supabase signing key, used to mint the database token */
export function supabaseJwtSecret(): string {
  return readEnv("SUPABASE_JWT_SECRET");
}
