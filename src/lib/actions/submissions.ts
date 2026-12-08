"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { getSessionPerson } from "@/lib/auth/session";
import { submitWorkSchema } from "@/lib/schemas/submissions";
import { createClient } from "@/lib/supabase/server";

export async function submitWork(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  return runAction(submitWorkSchema, input, async ({ chapterId, ...work }) => {
    const actor = await getSessionPerson();
    if (!actor) {
      return { ok: false, error: "Sign in again before submitting." };
    }

    // Who submitted it is the session, never the form. The database only
    // accepts work from a member of the chapter, and refuses observers.
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("submissions")
      .insert({ chapter_id: chapterId, person_id: actor.id, ...work })
      .select("id")
      .maybeSingle();

    if (error?.message?.includes("Observers may not submit work")) {
      return {
        ok: false,
        error:
          "Observers cannot submit work. Your build log is the place to keep posting.",
      };
    }
    if (
      error?.code === "42501" ||
      error?.message?.includes("Only a member of this chapter")
    ) {
      return {
        ok: false,
        error: "You can only submit work to a chapter you are a member of.",
      };
    }
    if (error || !data) {
      return {
        ok: false,
        error: "Your work was not submitted. Refresh the page and try again.",
      };
    }

    revalidatePath("/campus/submissions", "layout");
    return { ok: true, data };
  });
}
