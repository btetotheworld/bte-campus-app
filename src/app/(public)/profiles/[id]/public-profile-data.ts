import { notFound } from "next/navigation";
import type { badge_kind } from "@/lib/db/types";
import { personRecordIdSchema } from "@/lib/schemas/edit-person-record";
import { createPublicClient } from "@/lib/supabase/public";

export type PublicProfile = {
  id: string;
  fullName: string;
  bio: string | null;
  socialLinks: string[];
  badges: Array<{ kind: badge_kind; awardedAt: string }>;
};

const badgeLabels = {
  called: "Called",
  filled: "Filled",
  skilled: "Skilled",
} satisfies Record<badge_kind, string>;

export function publicBadgeLabel(kind: badge_kind): string {
  return badgeLabels[kind];
}

export async function loadPublicProfile(id: string): Promise<PublicProfile> {
  if (!personRecordIdSchema.safeParse(id).success) notFound();
  // This client never receives viewer cookies, so it reads as a visitor.
  // Migration 0009 returns only opted-in, verified team people and their
  // badges. Visitors cannot read status or kind, so do not filter on them.
  const supabase = createPublicClient();
  const { data: person, error: personError } = await supabase
    .from("people")
    .select("id, full_name, bio, social_links")
    .eq("id", id)
    .maybeSingle();
  if (personError) throw new Error("The public profile could not be loaded.");
  if (!person) notFound();
  const { data: badges, error: badgesError } = await supabase
    .from("badges")
    .select("badge, awarded_at")
    .eq("person_id", person.id)
    .order("awarded_at");
  if (badgesError) throw new Error("The public profile could not be loaded.");
  return {
    id: person.id,
    fullName: person.full_name,
    bio: person.bio,
    socialLinks: person.social_links,
    badges: (badges ?? []).map((badge) => ({
      kind: badge.badge,
      awardedAt: badge.awarded_at,
    })),
  };
}
