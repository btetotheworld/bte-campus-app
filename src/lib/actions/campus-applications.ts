"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { getBTESession } from "@/lib/auth/bte-session";
import {
  campusApplicationDraftSchema,
  startCampusApplicationSchema,
} from "@/lib/schemas/campus-application";
import { createClient } from "@/lib/supabase/server";

// Messages raised by migration 0011 are written for the applicant, so they
// are shown as they are. Anything else gets a general message.
const RAISED = "P0001";

/** @info - Starts, or reopens, the signed-in student's lead application */
export async function startCampusApplication(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  return runAction(startCampusApplicationSchema, input, async (data) => {
    const session = await getBTESession();
    if (!session) {
      return { ok: false, error: "Sign in with BTE ID before applying." };
    }

    const supabase = await createClient();
    const { data: id, error } = await supabase.rpc("start_campus_application", {
      p_full_name: data.fullName,
      p_email: data.email,
      p_campus_name: data.campusName,
      p_campus_city: data.campusCity,
    });

    if (error?.code === RAISED) return { ok: false, error: error.message };
    if (error || !id) {
      return {
        ok: false,
        error: "Your application was not started. Try again.",
      };
    }

    revalidatePath("/apply", "layout");
    return { ok: true, data: { id } };
  });
}

/** @info - Saves the draft, and submits it when asked */
export async function saveCampusApplication(
  input: unknown
): Promise<ActionResult<{ id: string; submitted: boolean }>> {
  return runAction(campusApplicationDraftSchema, input, async (data) => {
    const session = await getBTESession();
    if (!session) {
      return { ok: false, error: "Sign in with BTE ID again to save." };
    }

    // Row level security limits this to the applicant's own application,
    // and the database refuses edits once it is submitted.
    const supabase = await createClient();
    const { data: saved, error } = await supabase
      .from("applications")
      .update({
        campus_name: data.campusName,
        campus_city: data.campusCity,
        lead_graduation_year: data.leadGraduationYear,
        assistant_name: data.assistantName,
        assistant_email: data.assistantEmail,
        assistant_graduation_year: data.assistantGraduationYear,
        track_record: data.trackRecord,
        video_url: data.videoUrl,
        answer_problem: data.answerProblem,
        answer_faith_method: data.answerFaithMethod,
        answer_failure: data.answerFailure,
        availability_note: data.availabilityNote,
        ...(data.submit ? { status: "submitted" as const } : {}),
      })
      .eq("id", data.applicationId)
      .select("id, status")
      .maybeSingle();

    if (error?.code === RAISED) return { ok: false, error: error.message };
    if (error || !saved) {
      return {
        ok: false,
        error:
          "Your application was not saved. Refresh the page and try again.",
      };
    }

    revalidatePath("/apply", "layout");
    return {
      ok: true,
      data: { id: saved.id, submitted: saved.status !== "draft" },
    };
  });
}
