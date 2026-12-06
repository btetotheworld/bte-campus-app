import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

// A client with no viewer cookies, for public pages. It always reads as the
// anonymous role, so a signed-in viewer's permissions cannot widen results.
export function createPublicClient() {
  return createClient<Database>(supabaseUrl(), supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
