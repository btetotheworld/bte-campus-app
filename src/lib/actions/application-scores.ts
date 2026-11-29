"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { getSessionPerson } from "@/lib/auth/session";
import { scoreApplicationSchema } from "@/lib/schemas/application-scores";
import { createClient } from "@/lib/supabase/server";

// Scores are readable and writable by the founder and the program
// coordinator only (RBAC.md section 8). The policy checks the same roles.
const SCORERS = ["founder", "program_coordinator"] as const;

export async function scoreApplication(
  input: unknown
): Promise<ActionResult<{ weighted_total: number }>> {
  return runAction(
    scoreApplicationSchema,
    input,
    async ({ applicationId, ...score }) => {
      const actor = await getSessionPerson();
      if (!actor) {
        return { ok: false, error: "Sign in again before scoring." };
      }

      const supabase = await createClient();
      const { data: roles, error: rolesError } = await supabase
        .from("platform_roles")
        .select("role")
        .eq("person_id", actor.id)
        .in("role", [...SCORERS]);
      if (rolesError || !roles?.length) {
        return {
          ok: false,
          error:
            "Only the program coordinator or a founder can score applications.",
        };
      }

      const { data: application, error: applicationError } = await supabase
        .from("applications")
        .select("id, status")
        .eq("id", applicationId)
        .maybeSingle();
      if (applicationError || !application) {
        return {
          ok: false,
          error: "This application could not be found. Refresh and try again.",
        };
      }
      if (application.status === "draft") {
        return {
          ok: false,
          error:
            "This application is still a draft. Score it once it is submitted.",
        };
      }

      // One score per reviewer. Scoring again replaces your own score.
      const { data, error } = await supabase
        .from("application_scores")
        .upsert(
          {
            application_id: applicationId,
            reviewer_id: actor.id,
            ...score,
            scored_at: new Date().toISOString(),
          },
          { onConflict: "application_id,reviewer_id" }
        )
        .select("weighted_total")
        .maybeSingle();
      if (error || !data) {
        return {
          ok: false,
          error:
            "The score was not saved. Refresh the application and try again.",
        };
      }

      revalidatePath("/campus/applications");
      revalidatePath(`/campus/applications/${applicationId}`);
      return { ok: true, data: { weighted_total: data.weighted_total ?? 0 } };
    }
  );
}
