"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { canAccess } from "@/lib/auth/nav-access";
import { getSessionAccess } from "@/lib/auth/permissions";
import { getSessionPerson } from "@/lib/auth/session";
import { endAuthority } from "@/lib/schemas/memberships";
import { setPersonExitStatusSchema } from "@/lib/schemas/person-status";
import { createClient } from "@/lib/supabase/server";

const ALREADY = {
  hidden: "This person is already hidden.",
  inactive: "This person is already inactive.",
} as const;

export async function setPersonExitStatus(
  input: unknown
): Promise<ActionResult<{ status: "hidden" | "inactive" }>> {
  return runAction(
    setPersonExitStatusSchema,
    input,
    async ({ personId, status }) => {
      const actor = await getSessionPerson();
      if (!actor) {
        return {
          ok: false,
          error: "Sign in again before changing a person's status.",
        };
      }
      if (actor.id === personId) {
        return {
          ok: false,
          error:
            "You cannot change your own status. Ask another people manager.",
        };
      }
      const access = await getSessionAccess(actor.id);
      if (!canAccess(access, "people", "update")) {
        return {
          ok: false,
          error:
            "You cannot change a person's status. Ask a people manager for help.",
        };
      }

      const supabase = await createClient();
      const { data: person, error: personError } = await supabase
        .from("people")
        .select("id, status")
        .eq("id", personId)
        .maybeSingle();
      if (personError || !person) {
        return {
          ok: false,
          error:
            "This person record could not be found. Refresh and try again.",
        };
      }
      if (person.status === status) {
        return { ok: false, error: ALREADY[status] };
      }
      if (person.status === "inactive") {
        return { ok: false, error: ALREADY.inactive };
      }
      // Pending is already unlisted, and only pending can be verified, so
      // hiding a pending person would strand them outside the verify path.
      if (status === "hidden" && person.status !== "verified") {
        return {
          ok: false,
          error:
            "Only a verified person can be hidden. A pending person is already left out of member listings.",
        };
      }

      // Inactive ends every live role, so it needs the same authority as
      // ending each of them. Removing a lead is the founder's alone.
      if (status === "inactive" && !access.isFounder) {
        const { data: memberships, error: membershipsError } = await supabase
          .from("memberships")
          .select("role")
          .eq("person_id", personId)
          .is("ended_at", null);
        if (membershipsError) {
          return {
            ok: false,
            error:
              "This person's memberships could not be checked. Refresh and try again.",
          };
        }
        if (
          (memberships ?? []).some(
            (row) => endAuthority(row.role) === "founder"
          )
        ) {
          return {
            ok: false,
            error:
              "Only a founder can make a coordinator, campus lead or assistant lead inactive.",
          };
        }
      }

      // Making a founder inactive would lock the organisation out.
      if (status === "inactive") {
        const { data: roles, error: rolesError } = await supabase
          .from("platform_roles")
          .select("role")
          .eq("person_id", personId);
        if (rolesError) {
          return {
            ok: false,
            error:
              "This person's roles could not be checked. Refresh and try again.",
          };
        }
        if ((roles ?? []).some((row) => row.role === "founder")) {
          return {
            ok: false,
            error: "A founder cannot be made inactive.",
          };
        }
      }

      // Runs as the signed-in admin so the audit trigger records who did it.
      const { data, error } = await supabase
        .from("people")
        .update({ status })
        .eq("id", personId)
        .select("id")
        .maybeSingle();
      if (error || !data) {
        return {
          ok: false,
          error:
            "The status was not changed. Refresh the record and try again.",
        };
      }

      revalidatePath("/people");
      revalidatePath("/people/records");
      revalidatePath(`/people/records/${personId}`);
      return { ok: true, data: { status } };
    }
  );
}
