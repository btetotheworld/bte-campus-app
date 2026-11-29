import type { Metadata } from "next";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import type { approach_outcome } from "@/lib/db/types";
import { daysUntil, formatCalendarDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/bte/page-header";
import { StatTile } from "@/components/bte/stat-tile";
import {
  FellowshipTables,
  type ApproachRow,
  type DirectoryRow,
} from "./fellowship-tables";

export const metadata: Metadata = { title: "Fellowships and approaches" };

// Only a live approach has a window that still matters.
function windowNote(outcome: approach_outcome, closesAt: string) {
  if (outcome !== "live") return { note: null, overdue: false };
  const days = daysUntil(closesAt);
  if (days < 0) return { note: "Closed. Record the outcome.", overdue: true };
  if (days === 0) return { note: "Closes today", overdue: false };
  return {
    note: `${days} ${days === 1 ? "day" : "days"} left`,
    overdue: false,
  };
}

export default async function FellowshipsPage() {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "fellowships", "read")) {
    return (
      <ModuleGate
        access={access}
        module="fellowships"
        operation="read"
        title="Fellowships and approaches"
      >
        {null}
      </ModuleGate>
    );
  }

  const supabase = await createClient();
  const [fellowships, institutions, approaches] = await Promise.all([
    supabase
      .from("fellowships")
      .select("id, institution_id, name, leader_name, leader_role"),
    supabase.from("institutions").select("id, name"),
    supabase
      .from("fellowship_approaches")
      .select(
        "id, fellowship_id, institution_id, opened_by, opened_at, window_closes_at, outcome"
      )
      .order("opened_at", { ascending: false }),
  ]);
  if (fellowships.error || institutions.error || approaches.error) {
    throw new Error("Fellowships could not be loaded.");
  }

  const openerIds = [
    ...new Set((approaches.data ?? []).map((row) => row.opened_by)),
  ];
  const { data: openers } = openerIds.length
    ? await supabase.from("people").select("id, full_name").in("id", openerIds)
    : { data: [] };

  const institutionOf = new Map(
    (institutions.data ?? []).map((row) => [row.id, row.name])
  );
  const fellowshipOf = new Map(
    (fellowships.data ?? []).map((row) => [row.id, row.name])
  );
  const openerOf = new Map((openers ?? []).map((p) => [p.id, p.full_name]));

  // Live approaches first: they carry the peer-risk window.
  const approachRows: ApproachRow[] = [...(approaches.data ?? [])]
    .sort((a, b) => Number(b.outcome === "live") - Number(a.outcome === "live"))
    .map((row) => ({
      id: row.id,
      fellowship: fellowshipOf.get(row.fellowship_id) ?? "Not recorded",
      institution: institutionOf.get(row.institution_id) ?? "Not recorded",
      outcome: row.outcome,
      opened: formatCalendarDate(row.opened_at),
      closes: formatCalendarDate(row.window_closes_at),
      ...windowNote(row.outcome, row.window_closes_at),
      openedBy: openerOf.get(row.opened_by) ?? "Not visible to you",
    }));

  const directoryRows: DirectoryRow[] = (fellowships.data ?? [])
    .map((row) => ({
      id: row.id,
      fellowship: row.name,
      institution: institutionOf.get(row.institution_id) ?? "Not recorded",
      leader: row.leader_name
        ? row.leader_role
          ? `${row.leader_name}, ${row.leader_role}`
          : row.leader_name
        : "No leader recorded",
    }))
    .sort(
      (a, b) =>
        a.institution.localeCompare(b.institution) ||
        a.fellowship.localeCompare(b.fellowship)
    );

  const live = approachRows.filter((row) => row.outcome === "live");
  const overdue = live.filter((row) => row.overdue).length;

  return (
    <>
      <PageHeader
        title="Fellowships and approaches"
        description="Host fellowships by institution, and every approach made to one."
        crumbs={[{ href: "/campus/chapters", label: "Chapters" }]}
      />

      <div className="mb-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatTile
          label="Fellowships recorded"
          value={String(directoryRows.length)}
          hint="Across every institution."
        />
        <StatTile
          label="Live approaches"
          value={String(live.length)}
          hint="One per institution at most."
        />
        <StatTile
          label="Past their window"
          value={String(overdue)}
          hint={
            overdue
              ? "Live, but the two weeks have passed."
              : "Every live approach is inside its window."
          }
        />
      </div>

      <FellowshipTables approaches={approachRows} directory={directoryRows} />
    </>
  );
}
