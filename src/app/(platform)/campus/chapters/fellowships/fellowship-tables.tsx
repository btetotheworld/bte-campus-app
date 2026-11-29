"use client";

import { useState } from "react";
import type { approach_outcome } from "@/lib/db/types";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { SegmentedControl } from "@/components/bte/segmented-control";
import { StatusBadge, type StatusTone } from "@/components/bte/status-badge";

export type ApproachRow = {
  id: string;
  fellowship: string;
  institution: string;
  outcome: approach_outcome;
  opened: string;
  closes: string;
  note: string | null;
  overdue: boolean;
  openedBy: string;
};

export type DirectoryRow = {
  id: string;
  fellowship: string;
  institution: string;
  leader: string;
};

const OUTCOME: Record<approach_outcome, { label: string; tone: StatusTone }> = {
  live: { label: "Live", tone: "warning" },
  accepted: { label: "Accepted", tone: "success" },
  declined: { label: "Declined", tone: "neutral" },
  lapsed: { label: "Lapsed", tone: "neutral" },
};

const VIEWS = [
  { value: "approaches", label: "Approaches" },
  { value: "directory", label: "Fellowship directory" },
];

function Stacked({ main, sub }: { main: string; sub: string }) {
  return (
    <div className="flex flex-col gap-1 py-3">
      <span className="text-ink">{main}</span>
      <span className="text-sm text-ink-muted">{sub}</span>
    </div>
  );
}

export function FellowshipTables({
  approaches,
  directory,
}: {
  approaches: ApproachRow[];
  directory: DirectoryRow[];
}) {
  const [view, setView] = useState("approaches");

  return (
    <section aria-label="Fellowships" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <SegmentedControl
          ariaLabel="Choose a table"
          value={view}
          onValueChange={setView}
          options={VIEWS}
        />
        <p className="max-w-prose text-sm text-ink-muted">
          {view === "approaches"
            ? "Only one approach per institution can be live at a time."
            : "Every host fellowship recorded, by institution."}
        </p>
      </div>

      {view === "approaches" ? (
        <DataTable
          caption="Fellowship approaches"
          state={approaches.length ? "populated" : "empty"}
          empty={
            <EmptyState message="No fellowship has been approached yet." />
          }
          rows={approaches}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "fellowship",
              header: "Fellowship",
              cell: (row) => (
                <Stacked main={row.fellowship} sub={row.institution} />
              ),
            },
            {
              key: "outcome",
              header: "Outcome",
              cell: (row) => (
                <StatusBadge
                  label={OUTCOME[row.outcome].label}
                  tone={OUTCOME[row.outcome].tone}
                />
              ),
            },
            { key: "opened", header: "Opened", cell: (row) => row.opened },
            {
              key: "window",
              header: "Window closes",
              cell: (row) =>
                row.note ? (
                  <div className="flex flex-col gap-1 py-3">
                    <span className="text-ink">{row.closes}</span>
                    <span
                      className={
                        row.overdue
                          ? "text-sm text-warning"
                          : "text-sm text-ink-muted"
                      }
                    >
                      {row.note}
                    </span>
                  </div>
                ) : (
                  row.closes
                ),
            },
            { key: "by", header: "Opened by", cell: (row) => row.openedBy },
          ]}
        />
      ) : (
        <DataTable
          caption="Fellowship directory"
          state={directory.length ? "populated" : "empty"}
          empty={
            <EmptyState message="No fellowships have been recorded yet." />
          }
          rows={directory}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "fellowship",
              header: "Fellowship",
              cell: (row) => (
                <Stacked main={row.fellowship} sub={row.institution} />
              ),
            },
            { key: "leader", header: "Leader", cell: (row) => row.leader },
          ]}
        />
      )}
    </section>
  );
}
