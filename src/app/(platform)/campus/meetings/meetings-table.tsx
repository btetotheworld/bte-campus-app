"use client";

import { useState } from "react";
import Link from "next/link";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { SegmentedControl } from "@/components/bte/segmented-control";
import { StatusBadge } from "@/components/bte/status-badge";
import type { ReportState } from "./meeting-data";

export type MeetingRow = {
  id: string;
  chapter: string;
  meeting: string;
  scheduled: string;
  state: ReportState;
};

export type FlagRow = {
  meetingId: string;
  chapter: string;
  meeting: string;
  flags: string;
  filed: string;
  filedAt: string;
  read: boolean;
};

const VIEWS = [
  { value: "meetings", label: "Meetings" },
  { value: "flags", label: "Flags" },
];

function Stacked({ main, sub }: { main: React.ReactNode; sub: string }) {
  return (
    <div className="flex flex-col gap-1 py-3">
      {main}
      <span className="text-sm text-ink-muted">{sub}</span>
    </div>
  );
}

export function MeetingsTable({
  meetings,
  flags,
}: {
  meetings: MeetingRow[];
  flags: FlagRow[];
}) {
  const unread = flags.filter((flag) => !flag.read).length;
  // Flags are read before anything else (Coordinator Handbook 2.2).
  const [view, setView] = useState(unread ? "flags" : "meetings");

  return (
    <section aria-label="Meetings" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <SegmentedControl
          ariaLabel="Choose a table"
          value={view}
          onValueChange={setView}
          options={VIEWS}
        />
        <p className="max-w-prose text-sm text-ink-muted">
          {view === "flags"
            ? "Flags a lead raised in a report, unread first."
            : "Every meeting, newest first, with where its report stands."}
        </p>
      </div>

      {view === "flags" ? (
        <DataTable
          caption="Coordinator flags"
          state={flags.length ? "populated" : "empty"}
          empty={
            <EmptyState message="No lead has raised a flag in a report." />
          }
          rows={flags}
          getRowKey={(row) => row.meetingId}
          columns={[
            {
              key: "meeting",
              header: "Meeting",
              cell: (row) => (
                <Stacked
                  main={
                    <Link
                      href={`/campus/meetings/${row.meetingId}`}
                      className="text-navy underline focus-visible:outline-solid"
                    >
                      {row.chapter}
                    </Link>
                  }
                  sub={row.meeting}
                />
              ),
            },
            { key: "flags", header: "Flag", cell: (row) => row.flags },
            { key: "filed", header: "Filed", cell: (row) => row.filed },
            {
              key: "read",
              header: "Read",
              cell: (row) =>
                row.read ? (
                  <StatusBadge label="Read" />
                ) : (
                  <StatusBadge label="Unread" tone="warning" />
                ),
            },
          ]}
        />
      ) : (
        <DataTable
          caption="Meetings"
          state={meetings.length ? "populated" : "empty"}
          empty={<EmptyState message="No meetings have been scheduled yet." />}
          rows={meetings}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "meeting",
              header: "Meeting",
              cell: (row) => (
                <Stacked
                  main={
                    <Link
                      href={`/campus/meetings/${row.id}`}
                      className="text-navy underline focus-visible:outline-solid"
                    >
                      {row.chapter}
                    </Link>
                  }
                  sub={row.meeting}
                />
              ),
            },
            {
              key: "scheduled",
              header: "Scheduled",
              cell: (row) => row.scheduled,
            },
            {
              key: "report",
              header: "Report",
              cell: (row) => (
                <div className="flex flex-col items-start gap-1 py-3">
                  <StatusBadge label={row.state.label} tone={row.state.tone} />
                  {row.state.detail ? (
                    <span
                      className={
                        row.state.kind === "not_filed"
                          ? "text-sm text-danger"
                          : "text-sm text-ink-muted"
                      }
                    >
                      {row.state.detail}
                    </span>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      )}
    </section>
  );
}
