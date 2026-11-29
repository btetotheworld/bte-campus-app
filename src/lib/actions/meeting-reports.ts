"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { getSessionPerson } from "@/lib/auth/session";
import { fileMeetingReportSchema } from "@/lib/schemas/meeting-reports";
import { createClient } from "@/lib/supabase/server";

export async function fileMeetingReport(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    fileMeetingReportSchema,
    input,
    async ({ meetingId, ...report }) => {
      const actor = await getSessionPerson();
      if (!actor) {
        return { ok: false, error: "Sign in again before filing a report." };
      }

      const supabase = await createClient();
      const { data: meeting, error: meetingError } = await supabase
        .from("meetings")
        .select("id, status")
        .eq("id", meetingId)
        .maybeSingle();
      if (meetingError || !meeting) {
        return {
          ok: false,
          error: "This meeting could not be found. Refresh and try again.",
        };
      }
      if (meeting.status === "cancelled") {
        return {
          ok: false,
          error: "This meeting was cancelled, so it has no report.",
        };
      }

      // Who filed it and when are set here, never taken from the form.
      // The database only lets this chapter's leads write the row.
      const { data, error } = await supabase
        .from("meeting_reports")
        .insert({
          meeting_id: meetingId,
          filed_by: actor.id,
          ...report,
          shift_reason:
            report.shift_ran === "full" ? null : report.shift_reason,
        })
        .select("id")
        .maybeSingle();
      if (error?.code === "23505") {
        return {
          ok: false,
          error: "A report has already been filed for this meeting.",
        };
      }
      if (error?.code === "42501") {
        return {
          ok: false,
          error:
            "Only this chapter's campus lead or assistant lead can file its report.",
        };
      }
      if (error || !data) {
        return {
          ok: false,
          error: "The report was not saved. Refresh the meeting and try again.",
        };
      }

      revalidatePath("/campus/meetings");
      revalidatePath(`/campus/meetings/${meetingId}`);
      return { ok: true, data };
    }
  );
}
