import { cookies } from "next/headers";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import {
  APP_SESSION_COOKIE,
  readApplicationSession,
} from "@/lib/auth/session-service";
import { mintSupabaseToken } from "@/lib/auth/supabase-token";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

/** @info - Supabase client authenticated as the BTE ID person behind this request */
export async function createClient() {
  const cookieStore = await cookies();
  const session = await readApplicationSession(
    cookieStore.get(APP_SESSION_COOKIE)?.value
  );

  // Derived per request, so a stale cookie can never leave Postgres seeing anon
  const token = session
    ? await mintSupabaseToken({
        sub: session.bteSub,
        email: session.email,
        bteSid: session.bteSid,
      })
    : null;

  return createSupabaseClient<Database>(supabaseUrl(), supabaseAnonKey(), {
    global: {
      headers: token ? { Authorization: `Bearer ${token.token}` } : {},
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
