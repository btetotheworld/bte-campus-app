import { watToday } from "@/lib/format/dates";
import { createPublicClient } from "@/lib/supabase/public";

export type PublicCohort = {
  id: string;
  name: string;
  academic_year: string;
  applications_open_at: string | null;
  applications_close_at: string | null;
};

export type ApplicationWindow =
  | { state: "open"; cohort: PublicCohort }
  | { state: "closed"; next: PublicCohort | null };

/**
 * @info - Whether a cohort is taking applications on a WAT calendar day.
 * Mirrors cohort_is_open in migration 0011, which stays the rule that
 * counts: this only decides what the page says.
 */
export function applicationWindow(
  cohorts: PublicCohort[],
  today: string
): ApplicationWindow {
  const dated = cohorts.filter(
    (
      c
    ): c is PublicCohort & {
      applications_open_at: string;
      applications_close_at: string;
    } => Boolean(c.applications_open_at && c.applications_close_at)
  );
  const open = dated
    .filter(
      (c) => c.applications_open_at <= today && today <= c.applications_close_at
    )
    .sort((a, b) =>
      a.applications_close_at.localeCompare(b.applications_close_at)
    )[0];
  if (open) return { state: "open", cohort: open };

  const next = dated
    .filter((c) => c.applications_open_at > today)
    .sort((a, b) =>
      a.applications_open_at.localeCompare(b.applications_open_at)
    )[0];
  return { state: "closed", next: next ?? null };
}

/** @info - The calendar year a cohort ends in. "2026/2027" is 2027 */
export function cohortEndYear(academicYear: string): number | null {
  const end = Number(academicYear.split("/")[1]);
  return Number.isInteger(end) && end > 0 ? end : null;
}

// Reads as a visitor. Migration 0011 returns planned and active cohorts, and
// only their name, academic year, dates and status.
export async function loadApplicationWindow(): Promise<ApplicationWindow> {
  const { data, error } = await createPublicClient()
    .from("cohorts")
    .select(
      "id, name, academic_year, applications_open_at, applications_close_at"
    );
  if (error) throw new Error("Cohort dates could not be loaded.");
  return applicationWindow(data ?? [], watToday());
}
