import type { Metadata } from "next";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { formatCalendarDate, watToday } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { applicationState, type CohortRow } from "./cohort-data";
import { EditCohortDates } from "./edit-cohort-dates";

export const metadata: Metadata = { title: "Cohorts" };

export default async function CohortsPage() {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "cohorts", "read")) {
    return (
      <ModuleGate
        access={access}
        module="cohorts"
        operation="read"
        title="Cohorts"
      >
        {null}
      </ModuleGate>
    );
  }
  const canEdit = canAccess(access, "cohorts", "update");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cohorts")
    .select(
      "id, name, academic_year, status, applications_open_at, applications_close_at"
    )
    .order("academic_year", { ascending: false });
  const cohorts = data ?? [];
  const today = watToday();
  const date = (value: string | null) =>
    value ? formatCalendarDate(value) : "Not set";

  return (
    <>
      <PageHeader
        title="Cohorts"
        description="Each cohort's application window. The public apply page opens and closes on these dates."
      />
      <DataTable
        caption="Cohorts and their application dates"
        state={error ? "error" : cohorts.length ? "populated" : "empty"}
        rows={cohorts}
        getRowKey={(cohort) => cohort.id}
        empty={<EmptyState message="There are no cohorts yet." />}
        columns={[
          { key: "name", header: "Cohort", cell: (cohort) => cohort.name },
          {
            key: "year",
            header: "Academic year",
            cell: (cohort) => cohort.academic_year,
          },
          {
            key: "opens",
            header: "Applications open",
            cell: (cohort) => date(cohort.applications_open_at),
          },
          {
            key: "closes",
            header: "Applications close",
            cell: (cohort) => date(cohort.applications_close_at),
          },
          {
            key: "state",
            header: "Applications",
            cell: (cohort) => applicationState(cohort, today),
          },
          ...(canEdit
            ? [
                {
                  key: "edit",
                  header: "Dates",
                  cell: (cohort: CohortRow) =>
                    cohort.status === "completed" ? (
                      "Completed"
                    ) : (
                      <EditCohortDates
                        cohortId={cohort.id}
                        cohortName={cohort.name}
                        opensOn={cohort.applications_open_at}
                        closesOn={cohort.applications_close_at}
                      />
                    ),
                },
              ]
            : []),
        ]}
      />
    </>
  );
}
