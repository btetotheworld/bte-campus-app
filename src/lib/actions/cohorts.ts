"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { getSessionPerson } from "@/lib/auth/session";
import { updateCohortWindowSchema } from "@/lib/schemas/cohorts";
import { createClient } from "@/lib/supabase/server";

/** @info - Sets when a cohort's applications open and close */
export async function updateCohortWindow(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    updateCohortWindowSchema,
    input,
    async ({ cohortId, opensOn, closesOn }) => {
      const person = await getSessionPerson();
      if (!person) {
        return { ok: false, error: "Sign in again before changing dates." };
      }
      const access = await loadPlatformAccess();
      if (!canAccess(access, "cohorts", "update")) {
        return {
          ok: false,
          error: "You cannot change cohort dates. Ask the program coordinator.",
        };
      }

      // Row level security (migration 0012) is the real check; this select
      // tells a refused update apart from a missing cohort.
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("cohorts")
        .update({
          applications_open_at: opensOn,
          applications_close_at: closesOn,
        })
        .eq("id", cohortId)
        .select("id")
        .maybeSingle();

      if (error?.code === "23514") {
        return {
          ok: false,
          error: "Applications must close on or after the day they open.",
        };
      }
      if (error || !data) {
        return {
          ok: false,
          error:
            "The dates were not saved. Refresh the cohort list before trying again.",
        };
      }

      // The public pages read these dates too.
      revalidatePath("/campus/cohorts");
      revalidatePath("/apply");
      revalidatePath("/");
      return { ok: true, data };
    }
  );
}
