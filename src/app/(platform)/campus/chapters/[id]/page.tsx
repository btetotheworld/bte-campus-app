import Link from "next/link";
import { notFound } from "next/navigation";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import {
  daysUntil,
  formatCalendarDate,
  formatWatDateTime,
} from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { DataTable } from "@/components/bte/data-table";
import { DefinitionList } from "@/components/bte/definition-list";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { StatusBadge } from "@/components/bte/status-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  blockingGate,
  CHAPTER_STATUS,
  gateStates,
  type GateState,
} from "../chapter-data";

export const metadata = { title: "Chapter" };

const CHAPTER_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "chapters", "read")) {
    return (
      <ModuleGate
        access={access}
        module="chapters"
        operation="read"
        title="Chapter"
      >
        {null}
      </ModuleGate>
    );
  }

  const { id } = await params;
  if (!CHAPTER_ID.test(id)) notFound();

  const supabase = await createClient();
  const { data: chapter, error } = await supabase
    .from("campus_chapters")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("The chapter could not be loaded.");
  if (!chapter) notFound();

  const [department, institution, fellowship, cohort, approval, confirmations] =
    await Promise.all([
      supabase
        .from("departments")
        .select("name")
        .eq("id", chapter.department_id)
        .maybeSingle(),
      supabase
        .from("institutions")
        .select("name")
        .eq("id", chapter.institution_id)
        .maybeSingle(),
      chapter.fellowship_id
        ? supabase
            .from("fellowships")
            .select("name")
            .eq("id", chapter.fellowship_id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      chapter.cohort_id
        ? supabase
            .from("cohorts")
            .select("name")
            .eq("id", chapter.cohort_id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase
        .from("chapter_approvals")
        .select("*")
        .eq("chapter_id", chapter.id)
        .maybeSingle(),
      supabase
        .from("open_meeting_confirmations")
        .select(
          "id, academic_year, host_signatory_name, host_signatory_role, signed_at, document_url"
        )
        .eq("chapter_id", chapter.id)
        .order("academic_year", { ascending: false }),
    ]);
  if (
    department.error ||
    institution.error ||
    fellowship.error ||
    cohort.error ||
    approval.error ||
    confirmations.error
  ) {
    throw new Error("The chapter details could not be loaded.");
  }

  const gates = approval.data ? gateStates(approval.data) : [];
  const personIds = [
    chapter.lead_person_id,
    chapter.assistant_person_id,
    ...gates.map((gate) => gate.confirmedBy),
  ].filter((value): value is string => Boolean(value));
  const { data: people } = personIds.length
    ? await supabase
        .from("people")
        .select("id, full_name")
        .in("id", [...new Set(personIds)])
    : { data: [] };
  const personOf = new Map((people ?? []).map((p) => [p.id, p.full_name]));
  const person = (personId: string | null, missing: string) =>
    personId ? (personOf.get(personId) ?? "Not visible to you") : missing;

  const name = department.data?.name ?? "Unnamed chapter";
  const status = CHAPTER_STATUS[chapter.status];
  const blocking = blockingGate(gates);
  const deadline =
    approval.data?.conditional && approval.data.conditional_deadline
      ? approval.data.conditional_deadline
      : null;
  const daysLeft = deadline ? daysUntil(deadline) : null;

  return (
    <>
      <PageHeader
        title={name}
        description={institution.data?.name}
        crumbs={[{ href: "/campus/chapters", label: "Chapters" }]}
        action={
          canAccess(access, "people", "read") ? (
            <Link
              href={`/departments/${chapter.department_id}/members`}
              className={buttonVariants({
                variant: "secondary",
                size: "touch",
                className: "focus-visible:outline-solid",
              })}
            >
              View members
            </Link>
          ) : undefined
        }
      />

      <DefinitionList
        items={[
          {
            label: "Status",
            value: <StatusBadge label={status.label} tone={status.tone} />,
          },
          {
            label: "Host fellowship",
            value: fellowship.data?.name ?? "No fellowship recorded.",
          },
          {
            label: "Campus lead",
            value: person(chapter.lead_person_id, "No campus lead assigned."),
          },
          {
            label: "Assistant lead",
            value: person(
              chapter.assistant_person_id,
              "No assistant lead assigned."
            ),
          },
          {
            label: "Cohort",
            value: cohort.data?.name ?? "No cohort recorded.",
          },
          {
            label: "Launched",
            value: chapter.launched_at
              ? formatCalendarDate(chapter.launched_at)
              : "This chapter has not launched.",
          },
        ]}
      />

      <section
        aria-labelledby="approval-gates"
        className="mt-12 border-t border-border pt-8"
      >
        <h2 id="approval-gates" className="mb-2 text-h2">
          Approval gates
        </h2>
        {approval.data ? (
          <>
            <p className="mb-6 max-w-prose text-body text-ink-secondary">
              {blocking
                ? `Gate ${blocking.number}, ${blocking.label.toLowerCase()}, is open. The chapter cannot go active until all eight gates are confirmed.`
                : "All eight gates are confirmed."}{" "}
              Gate 8 is confirmed last, and only by the founder.
            </p>
            {deadline && daysLeft !== null ? (
              <p className="mb-6 flex flex-wrap items-center gap-2 text-body text-ink">
                <StatusBadge
                  label={
                    daysLeft < 0
                      ? `${Math.abs(daysLeft)} days overdue`
                      : `${daysLeft} days left`
                  }
                  tone={daysLeft < 0 ? "danger" : "warning"}
                />
                Conditional approval. The deadline is{" "}
                {formatCalendarDate(deadline)}.
              </p>
            ) : null}
            <DataTable
              caption={`Approval gates for ${name}`}
              rows={gates}
              getRowKey={(gate) => gate.flag}
              columns={[
                {
                  key: "gate",
                  header: "Gate",
                  cell: (gate: GateState) => `${gate.number}. ${gate.label}`,
                },
                {
                  key: "status",
                  header: "Status",
                  cell: (gate) =>
                    gate.confirmed ? (
                      <StatusBadge label="Confirmed" tone="success" />
                    ) : (
                      <StatusBadge label="Open" />
                    ),
                },
                {
                  key: "by",
                  header: "Confirmed by",
                  cell: (gate) =>
                    gate.confirmed
                      ? person(gate.confirmedBy, "Not recorded")
                      : "",
                },
                {
                  key: "at",
                  header: "Confirmed at",
                  cell: (gate) =>
                    gate.confirmedAt ? formatWatDateTime(gate.confirmedAt) : "",
                },
                {
                  key: "evidence",
                  header: "Evidence",
                  cell: (gate) => gate.evidence ?? "No evidence recorded",
                },
              ]}
            />
          </>
        ) : (
          <EmptyState message="This chapter has no approval checklist yet." />
        )}
      </section>

      <section
        aria-labelledby="open-meeting"
        className="mt-12 border-t border-border pt-8"
      >
        <h2 id="open-meeting" className="mb-2 text-h2">
          Open-meeting confirmations
        </h2>
        <p className="mb-6 max-w-prose text-body text-ink-secondary">
          The host fellowship confirms the open meeting once each academic year.
        </p>
        <DataTable
          caption={`Open-meeting confirmations for ${name}`}
          state={(confirmations.data ?? []).length ? "populated" : "empty"}
          empty={
            <EmptyState message="The host fellowship has not signed an open-meeting confirmation yet." />
          }
          rows={confirmations.data ?? []}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "year",
              header: "Academic year",
              cell: (row) => row.academic_year,
            },
            {
              key: "signatory",
              header: "Signed by",
              cell: (row) =>
                row.host_signatory_role
                  ? `${row.host_signatory_name}, ${row.host_signatory_role}`
                  : row.host_signatory_name,
            },
            {
              key: "signed",
              header: "Signed",
              cell: (row) => formatCalendarDate(row.signed_at),
            },
            {
              key: "document",
              header: "Document",
              cell: (row) =>
                // Only plain web links are rendered. A stored value is data.
                row.document_url?.startsWith("https://") ? (
                  <a
                    href={row.document_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-navy underline focus-visible:outline-solid"
                  >
                    Open document
                  </a>
                ) : (
                  "No document attached"
                ),
            },
          ]}
        />
      </section>
    </>
  );
}
