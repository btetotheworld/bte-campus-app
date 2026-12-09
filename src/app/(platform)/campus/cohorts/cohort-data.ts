export type CohortRow = {
  id: string;
  name: string;
  academic_year: string;
  status: string;
  applications_open_at: string | null;
  applications_close_at: string | null;
};

/** @info - Whether a cohort is taking applications on a WAT calendar day */
export function applicationState(cohort: CohortRow, today: string): string {
  const { applications_open_at: opens, applications_close_at: closes } = cohort;
  if (cohort.status === "completed") return "Completed";
  if (!opens || !closes) return "No dates set";
  if (today < opens) return "Not open yet";
  if (today > closes) return "Closed";
  return "Open now";
}
