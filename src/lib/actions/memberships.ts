"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/run-action";
import type { ActionResult } from "@/lib/actions/result";
import { canAccess } from "@/lib/auth/nav-access";
import { getSessionAccess } from "@/lib/auth/permissions";
import { getSessionPerson } from "@/lib/auth/session";
import {
  assignAuthority,
  assignMembershipSchema,
  endAuthority,
  endMembershipSchema,
  type MembershipAuthority,
} from "@/lib/schemas/memberships";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const AUTHORITY_ERRORS: Record<
  Exclude<MembershipAuthority, "people">,
  string
> = {
  founder: "Only a founder can assign or end this role.",
  chapter_lead_assigner:
    "Only the program coordinator or a founder can assign a campus lead or assistant lead.",
};

async function holdsAuthority(
  supabase: Supabase,
  actorId: string,
  isFounder: boolean,
  authority: MembershipAuthority
): Promise<boolean> {
  if (authority === "people" || isFounder) return true;
  if (authority === "founder") return false;
  // The database's can_assign_chapter_lead() reads the same two roles.
  const { data, error } = await supabase
    .from("platform_roles")
    .select("role")
    .eq("person_id", actorId)
    .in("role", ["founder", "program_coordinator"]);
  return !error && (data ?? []).length > 0;
}

function revalidateDepartment(departmentId: string) {
  revalidatePath(`/departments/${departmentId}`);
  revalidatePath(`/departments/${departmentId}/members`);
}

export async function assignMembership(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  return runAction(
    assignMembershipSchema,
    input,
    async ({ departmentId, personId, role }) => {
      const actor = await getSessionPerson();
      if (!actor) {
        return { ok: false, error: "Sign in again before adding a member." };
      }
      const access = await getSessionAccess(actor.id);
      if (!canAccess(access, "people", "update")) {
        return {
          ok: false,
          error: "You cannot add members. Ask a people manager for help.",
        };
      }

      const supabase = await createClient();
      const authority = assignAuthority(role);
      if (
        authority !== "people" &&
        !(await holdsAuthority(supabase, actor.id, access.isFounder, authority))
      ) {
        return { ok: false, error: AUTHORITY_ERRORS[authority] };
      }

      const { data: department, error: departmentError } = await supabase
        .from("departments")
        .select("id, archived_at")
        .eq("id", departmentId)
        .maybeSingle();
      if (departmentError || !department) {
        return {
          ok: false,
          error: "This department could not be found. Refresh and try again.",
        };
      }
      if (department.archived_at) {
        return {
          ok: false,
          error: "This department is archived. Members cannot be added to it.",
        };
      }

      const { data: person, error: personError } = await supabase
        .from("people")
        .select("id, status")
        .eq("id", personId)
        .maybeSingle();
      if (personError || !person) {
        return {
          ok: false,
          error: "This person could not be found. Refresh and try again.",
        };
      }
      if (person.status === "inactive") {
        return {
          ok: false,
          error: "This person is inactive and cannot be added to a department.",
        };
      }

      const { data, error } = await supabase
        .from("memberships")
        .insert({ person_id: personId, department_id: departmentId, role })
        .select("id")
        .maybeSingle();
      if (error?.code === "23505") {
        return {
          ok: false,
          error: "This person already holds that role in this department.",
        };
      }
      if (error || !data) {
        return {
          ok: false,
          error: "The member was not added. Refresh the page and try again.",
        };
      }

      revalidateDepartment(departmentId);
      return { ok: true, data };
    }
  );
}

export async function endMembership(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  return runAction(endMembershipSchema, input, async ({ membershipId }) => {
    const actor = await getSessionPerson();
    if (!actor) {
      return { ok: false, error: "Sign in again before ending a membership." };
    }
    const access = await getSessionAccess(actor.id);
    if (!canAccess(access, "people", "update")) {
      return {
        ok: false,
        error: "You cannot end memberships. Ask a people manager for help.",
      };
    }

    const supabase = await createClient();
    const { data: membership, error: membershipError } = await supabase
      .from("memberships")
      .select("id, role, department_id, ended_at")
      .eq("id", membershipId)
      .maybeSingle();
    if (membershipError || !membership || membership.ended_at) {
      return {
        ok: false,
        error:
          "This membership has already ended or could not be found. Refresh and try again.",
      };
    }

    const authority = endAuthority(membership.role);
    if (
      authority !== "people" &&
      !(await holdsAuthority(supabase, actor.id, access.isFounder, authority))
    ) {
      return { ok: false, error: AUTHORITY_ERRORS[authority] };
    }

    // Ending keeps the row. Membership history is never deleted.
    const { data, error } = await supabase
      .from("memberships")
      .update({ ended_at: new Date().toISOString().slice(0, 10) })
      .eq("id", membershipId)
      .is("ended_at", null)
      .select("id")
      .maybeSingle();
    if (error || !data) {
      return {
        ok: false,
        error: "The membership was not ended. Refresh the page and try again.",
      };
    }

    revalidateDepartment(membership.department_id);
    return { ok: true, data };
  });
}
