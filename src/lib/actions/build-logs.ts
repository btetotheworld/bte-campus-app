"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { getSessionPerson } from "@/lib/auth/session";
import { postBuildLogSchema } from "@/lib/schemas/build-logs";
import { createClient } from "@/lib/supabase/server";

export async function postBuildLog(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    postBuildLogSchema,
    input,
    async ({ chapterId, kind, body }) => {
      const actor = await getSessionPerson();
      if (!actor) {
        return { ok: false, error: "Sign in again before posting." };
      }

      const supabase = await createClient();

      // The post counts toward the chapter's most recent term. Terms carry no
      // dates, so most recent means the latest year, then the higher term.
      const { data: term, error: termError } = await supabase
        .from("terms")
        .select("id")
        .eq("chapter_id", chapterId)
        .order("academic_year", { ascending: false })
        .order("term_number", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (termError) {
        return {
          ok: false,
          error: "Your chapter could not be loaded. Refresh and try again.",
        };
      }

      // Who posted it is the session, never the form. The database only lets
      // a person post for themselves in a chapter they belong to.
      const { data, error } = await supabase
        .from("build_logs")
        .insert({
          chapter_id: chapterId,
          person_id: actor.id,
          term_id: term?.id ?? null,
          kind,
          body,
        })
        .select("id")
        .maybeSingle();
      if (error?.code === "42501") {
        return {
          ok: false,
          error: "You can only post build logs in a chapter you belong to.",
        };
      }
      if (error || !data) {
        return {
          ok: false,
          error: "The post was not saved. Refresh the page and try again.",
        };
      }

      revalidatePath("/campus/build-log");
      revalidatePath("/campus/members", "layout");
      return { ok: true, data };
    }
  );
}
