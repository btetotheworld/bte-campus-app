import type { membership_role } from "@/lib/db/types";

export const MEMBERSHIP_ROLE_LABELS: Record<membership_role, string> = {
  founder: "Founder",
  coordinator: "Coordinator",
  campus_lead: "Campus lead",
  assistant_lead: "Assistant lead",
  practitioner: "Practitioner",
  member: "Member",
};
