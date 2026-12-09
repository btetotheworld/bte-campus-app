import { z } from "zod";
import type { membership_role } from "@/lib/db/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Founder is a platform role. It is never assigned through a department.
export const ASSIGNABLE_MEMBERSHIP_ROLES = [
  "coordinator",
  "campus_lead",
  "assistant_lead",
  "practitioner",
  "member",
] as const satisfies readonly membership_role[];

export type AssignableMembershipRole =
  (typeof ASSIGNABLE_MEMBERSHIP_ROLES)[number];

export const assignMembershipSchema = z.strictObject({
  departmentId: z.string().regex(UUID, "Choose a department and try again."),
  personId: z.string().regex(UUID, "Choose a person from the list."),
  role: z.enum(ASSIGNABLE_MEMBERSHIP_ROLES, {
    error: "Choose a role from the list.",
  }),
});

export const endMembershipSchema = z.strictObject({
  membershipId: z.string().regex(UUID, "Choose a membership and try again."),
});

export type AssignMembershipInput = z.infer<typeof assignMembershipSchema>;
export type EndMembershipInput = z.infer<typeof endMembershipSchema>;

/**
 * Who may assign or end a membership role. docs/RBAC.md section 10.
 *
 * - `founder`: the coordinator membership carries campus-wide permissions,
 *   so only a founder hands it out or takes it away.
 * - `chapter_lead_assigner`: chapter leads are assigned by the coordinator
 *   or founder, never by a lead or a people manager.
 * - `people`: anyone holding people update.
 */
export type MembershipAuthority =
  "founder" | "chapter_lead_assigner" | "people";

export function assignAuthority(role: membership_role): MembershipAuthority {
  if (role === "founder" || role === "coordinator") return "founder";
  if (role === "campus_lead" || role === "assistant_lead") {
    return "chapter_lead_assigner";
  }
  return "people";
}

// Removing a lead is the founder's sole authority (RBAC.md section 6).
export function endAuthority(role: membership_role): MembershipAuthority {
  if (
    role === "founder" ||
    role === "coordinator" ||
    role === "campus_lead" ||
    role === "assistant_lead"
  ) {
    return "founder";
  }
  return "people";
}
