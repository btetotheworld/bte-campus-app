import * as oidc from "openid-client";
import { bteClientId, bteClientSecret, bteIssuer } from "@/lib/auth/bte-env";

const REDISCOVER_AFTER_MS = 10 * 60 * 1000;

let cache: { config: oidc.Configuration; expiresAt: number } | null = null;

/** @info - Discovered BTE ID client, kept so metadata and keys are not refetched */
export async function getBTEConfig(): Promise<oidc.Configuration> {
  if (cache && cache.expiresAt > Date.now()) return cache.config;

  const config = await oidc.discovery(
    bteIssuer(),
    bteClientId(),
    undefined,
    oidc.ClientSecretBasic(bteClientSecret())
  );
  cache = { config, expiresAt: Date.now() + REDISCOVER_AFTER_MS };
  return config;
}

/** @info - Drops the cached discovery so the next call refetches it */
export function resetBTEConfig(): void {
  cache = null;
}
