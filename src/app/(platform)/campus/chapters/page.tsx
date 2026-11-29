import type { Metadata } from "next";
import Link from "next/link";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { formatCalendarDate } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { StatusBadge } from "@/components/bte/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { CHAPTER_STATUS, GATES } from "./chapter-data";

export const metadata: Metadata = { title: "Chapters" };

export default async function ChaptersPage() {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "chapters", "read")) {
    return (
      <ModuleGate
        access={access}
        module="chapters"
        operation="read"
        title="Chapters"
      >
        {null}
      </ModuleGate>
    );
  }

  const supabase = await createClient();
  const { data: chapters, error } = await supabase
    .from("campus_chapters")
    .select(
      "id, department_id, institution_id, lead_person_id, assistant_person_id, status, launched_at"
    );
  if (error) throw new Error("Chapters could not be loaded.");

  const rows = chapters ?? [];
  const ids = (key: "department_id" | "institution_id") => [
    ...new Set(rows.map((row) => row[key])),
  ];
  const personIds = [
    ...new Set(
      rows.flatMap((row) => [row.lead_person_id, row.assistant_person_id])
    ),
  ].filter((id): id is string => Boolean(id));

  const [departments, institutions, people, approvals] = rows.length
    ? await Promise.all([
        supabase
          .from("departments")
          .select("id, name")
          .in("id", ids("department_id")),
        supabase
          .from("institutions")
          .select("id, name")
          .in("id", ids("institution_id")),
        personIds.length
          ? supabase.from("people").select("id, full_name").in("id", personIds)
          : Promise.resolve({ data: [], error: null }),
        supabase
          .from("chapter_approvals")
          .select(`chapter_id, ${GATES.map((gate) => gate.flag).join(", ")}`)
          .in(
            "chapter_id",
            rows.map((row) => row.id)
          ),
      ])
    : [];
  if (
    departments?.error ||
    institutions?.error ||
    people?.error ||
    approvals?.error
  ) {
    throw new Error("Chapter details could not be loaded.");
  }

  const nameOf = new Map(
    (departments?.data ?? []).map((row) => [row.id, row.name])
  );
  const institutionOf = new Map(
    (institutions?.data ?? []).map((row) => [row.id, row.name])
  );
  const personOf = new Map(
    (people?.data ?? []).map((row) => [row.id, row.full_name])
  );
  const gatesClear = new Map(
    (
      (approvals?.data ?? []) as unknown as Array<
        { chapter_id: string } & Record<string, boolean>
      >
    ).map((row) => [
      row.chapter_id,
      GATES.filter((gate) => row[gate.flag]).length,
    ])
  );

  const table = rows
    .map((row) => ({
      ...row,
      name: nameOf.get(row.department_id) ?? "Unnamed chapter",
      institution: institutionOf.get(row.institution_id) ?? "Not recorded",
      lead: row.lead_person_id
        ? (personOf.get(row.lead_person_id) ?? "Not visible to you")
        : "No lead assigned",
      gates: gatesClear.get(row.id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Chapters"
        description="Every campus chapter, its status and how far it is through the eight approval gates."
        action={
          <Link
            href="/campus/chapters/fellowships"
            className={buttonVariants({
              variant: "secondary",
              size: "touch",
              className: "focus-visible:outline-solid",
            })}
          >
            Fellowships and approaches
          </Link>
        }
      />
      <DataTable
        caption="Campus chapters"
        state={table.length === 0 ? "empty" : "populated"}
        empty={<EmptyState message="There are no campus chapters yet." />}
        rows={table}
        getRowKey={(row) => row.id}
        columns={[
          {
            key: "chapter",
            header: "Chapter",
            cell: (row) => (
              <Link
                href={`/campus/chapters/${row.id}`}
                className="text-navy underline focus-visible:outline-solid"
              >
                {row.name}
              </Link>
            ),
          },
          {
            key: "institution",
            header: "Institution",
            cell: (row) => row.institution,
          },
          {
            key: "status",
            header: "Status",
            cell: (row) => (
              <StatusBadge
                label={CHAPTER_STATUS[row.status].label}
                tone={CHAPTER_STATUS[row.status].tone}
              />
            ),
          },
          { key: "lead", header: "Campus lead", cell: (row) => row.lead },
          {
            key: "gates",
            header: "Gates",
            cell: (row) =>
              row.gates === undefined
                ? "No checklist yet"
                : `${row.gates} of ${GATES.length}`,
          },
          {
            key: "launched",
            header: "Launched",
            cell: (row) =>
              row.launched_at
                ? formatCalendarDate(row.launched_at)
                : "Not launched",
          },
        ]}
      />
    </>
  );
}
