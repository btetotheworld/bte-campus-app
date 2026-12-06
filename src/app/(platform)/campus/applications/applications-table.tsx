"use client";

import { useState } from "react";
import Link from "next/link";
import type { application_status } from "@/lib/db/types";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { SegmentedControl } from "@/components/bte/segmented-control";
import { StatusBadge } from "@/components/bte/status-badge";
import { APPLICATION_STATUS } from "./application-data";

export type ApplicationRow = {
  id: string;
  cohortId: string;
  lead: string;
  assistant: string;
  institution: string;
  status: application_status;
  submitted: string;
  rubric: string;
  clock: { label: string; overdue: boolean } | null;
};

export function ApplicationsTable({
  rows,
  cohorts,
}: {
  rows: ApplicationRow[];
  cohorts: { id: string; name: string }[];
}) {
  // Open on the newest cohort that has submissions, not an empty one.
  const [cohort, setCohort] = useState(
    () =>
      cohorts.find((c) => rows.some((row) => row.cohortId === c.id))?.id ??
      "all"
  );
  const shown =
    cohort === "all" ? rows : rows.filter((row) => row.cohortId === cohort);

  return (
    <section aria-label="Applications" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <SegmentedControl
          ariaLabel="Choose a cohort"
          value={cohort}
          onValueChange={setCohort}
          options={[
            ...cohorts.map((c) => ({ value: c.id, label: c.name })),
            { value: "all", label: "All cohorts" },
          ]}
        />
        <p className="max-w-prose text-sm text-ink-muted">
          Drafts are not listed until the pair submits.
        </p>
      </div>
      <DataTable
        caption="Submitted applications"
        state={shown.length ? "populated" : "empty"}
        empty={
          <EmptyState message="No pair has submitted an application in this cohort yet." />
        }
        rows={shown}
        getRowKey={(row) => row.id}
        columns={[
          {
            key: "pair",
            header: "Pair",
            cell: (row) => (
              <div className="flex flex-col gap-1 py-3">
                <Link
                  href={`/campus/applications/${row.id}`}
                  className="text-navy underline focus-visible:outline-solid"
                >
                  {row.lead}
                </Link>
                <span className="text-sm text-ink-muted">{row.assistant}</span>
              </div>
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
              <div className="flex flex-col items-start gap-1 py-3">
                <StatusBadge
                  label={APPLICATION_STATUS[row.status].label}
                  tone={APPLICATION_STATUS[row.status].tone}
                />
                {row.clock ? (
                  <span
                    className={
                      row.clock.overdue
                        ? "text-sm text-danger"
                        : "text-sm text-warning"
                    }
                  >
                    {row.clock.label}
                  </span>
                ) : null}
              </div>
            ),
          },
          {
            key: "submitted",
            header: "Submitted",
            cell: (row) => row.submitted,
          },
          { key: "rubric", header: "Rubric", cell: (row) => row.rubric },
        ]}
      />
    </section>
  );
}
