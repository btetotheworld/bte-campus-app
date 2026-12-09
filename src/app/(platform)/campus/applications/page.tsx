import type { Metadata } from "next";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { daysUntil, formatWatDateTime } from "@/lib/format/dates";
import { RUBRIC_MAX } from "@/lib/schemas/application-scores";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/bte/page-header";
import { StatTile } from "@/components/bte/stat-tile";
import { deadlineText } from "./application-data";
import { ApplicationsTable, type ApplicationRow } from "./applications-table";

export const metadata: Metadata = { title: "Applications" };

export default async function ApplicationsPage() {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "campus_applications", "read")) {
    return (
      <ModuleGate
        access={access}
        module="campus_applications"
        operation="read"
        title="Applications"
      >
        {null}
      </ModuleGate>
    );
  }

  const supabase = await createClient();
  const [applications, cohorts, institutions] = await Promise.all([
    supabase
      .from("applications")
      .select(
        "id, cohort_id, institution_id, campus_name, lead_person_id, assistant_person_id, assistant_name, status, submitted_at, conditional_deadline"
      )
      .neq("status", "draft")
      .order("submitted_at", { ascending: false }),
    supabase
      .from("cohorts")
      .select("id, name, academic_year")
      .order("academic_year", { ascending: false }),
    supabase.from("institutions").select("id, name"),
  ]);
  if (applications.error || cohorts.error || institutions.error) {
    throw new Error("Applications could not be loaded.");
  }

  const apps = applications.data ?? [];
  const appIds = apps.map((a) => a.id);
  const personIds = [
    ...new Set(apps.flatMap((a) => [a.lead_person_id, a.assistant_person_id])),
  ].filter((id): id is string => Boolean(id));

  // Scores are readable by the founder and program coordinator only. For
  // anyone else this comes back empty, and the column says so.
  const [people, scores] = await Promise.all([
    personIds.length
      ? supabase.from("people").select("id, full_name").in("id", personIds)
      : Promise.resolve({ data: [], error: null }),
    appIds.length
      ? supabase
          .from("application_scores")
          .select("application_id, weighted_total")
          .in("application_id", appIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (people.error || scores.error) {
    throw new Error("Application details could not be loaded.");
  }

  const personOf = new Map((people.data ?? []).map((p) => [p.id, p.full_name]));
  const institutionOf = new Map(
    (institutions.data ?? []).map((i) => [i.id, i.name])
  );
  const scoresOf = new Map<string, number[]>();
  for (const score of scores.data ?? []) {
    const list = scoresOf.get(score.application_id) ?? [];
    list.push(score.weighted_total ?? 0);
    scoresOf.set(score.application_id, list);
  }

  const rows: ApplicationRow[] = apps.map((app) => {
    const totals = scoresOf.get(app.id);
    return {
      id: app.id,
      cohortId: app.cohort_id,
      lead: personOf.get(app.lead_person_id) ?? "Not visible to you",
      assistant: app.assistant_person_id
        ? `with ${personOf.get(app.assistant_person_id) ?? "an assistant"}`
        : app.assistant_name
          ? `with ${app.assistant_name}, not yet on the platform`
          : "No assistant named",
      // A campus typed by the applicant stays unconfirmed until the
      // coordinator links it to an institution.
      institution: app.institution_id
        ? (institutionOf.get(app.institution_id) ?? "Not recorded")
        : app.campus_name
          ? `${app.campus_name} (unconfirmed)`
          : "Not recorded",
      status: app.status,
      submitted: app.submitted_at
        ? formatWatDateTime(app.submitted_at)
        : "Not submitted",
      rubric: totals?.length
        ? totals.length === 1
          ? `${totals[0]} of ${RUBRIC_MAX}`
          : `${totals.join(", ")} of ${RUBRIC_MAX}`
        : "Not scored",
      clock:
        app.status === "conditional" && app.conditional_deadline
          ? deadlineText(daysUntil(app.conditional_deadline))
          : null,
    };
  });

  const awaiting = rows.filter(
    (r) => r.status === "submitted" || r.status === "under_review"
  ).length;
  const interviewing = rows.filter((r) => r.status === "interview").length;
  const conditional = rows.filter((r) => r.status === "conditional").length;

  return (
    <>
      <PageHeader
        title="Applications"
        description="Every submitted pair, by cohort. Open one to read it and score it against the rubric."
      />

      <div className="mb-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatTile
          label="Awaiting review"
          value={String(awaiting)}
          hint="Submitted or under review."
        />
        <StatTile
          label="At interview"
          value={String(interviewing)}
          hint="Interviewed as a pair."
        />
        <StatTile
          label="Conditional offers"
          value={String(conditional)}
          hint="Sixty days to name an assistant."
        />
      </div>

      <ApplicationsTable
        rows={rows}
        cohorts={(cohorts.data ?? []).map((c) => ({ id: c.id, name: c.name }))}
      />
    </>
  );
}
