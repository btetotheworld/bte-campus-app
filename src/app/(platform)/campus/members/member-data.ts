import type { member_status } from "@/lib/db/types";
import type { StatusTone } from "@/components/bte/status-badge";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

// Observer is reversible, so it is never called inactive
// (SLICE_BRIEFS.md members). The tone matches the styleguide roster.
export const MEMBER_STATUS: Record<
  member_status,
  { label: string; tone: StatusTone }
> = {
  member: { label: "Member", tone: "success" },
  observer: { label: "Observer", tone: "warning" },
};

/** Full names, keyed by person id. Names RLS hides are simply absent. */
export async function loadPeopleNames(
  supabase: Supabase,
  personIds: string[]
): Promise<Map<string, string>> {
  const ids = [...new Set(personIds)];
  if (!ids.length) return new Map();

  const { data, error } = await supabase
    .from("people")
    .select("id, full_name")
    .in("id", ids);
  if (error) throw new Error("Names could not be loaded.");
  return new Map((data ?? []).map((p) => [p.id, p.full_name]));
}

/**
 * The latest build log per person per chapter, as an ISO timestamp. Keyed
 * `chapterId:personId`. Order of the input does not matter.
 */
export function latestPostBy(
  logs: Array<{ chapter_id: string; person_id: string; posted_at: string }>
): Map<string, string> {
  const latest = new Map<string, string>();
  for (const log of logs) {
    const key = `${log.chapter_id}:${log.person_id}`;
    const seen = latest.get(key);
    if (!seen || log.posted_at > seen) latest.set(key, log.posted_at);
  }
  return latest;
}
