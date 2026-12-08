"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BuildLogList,
  type BuildLogItem,
} from "@/components/bte/build-log-list";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { SegmentedControl } from "@/components/bte/segmented-control";
import { StatusBadge, type StatusTone } from "@/components/bte/status-badge";

export type RosterRow = {
  id: string;
  name: string;
  chapter: string;
  status: { label: string; tone: StatusTone };
  joined: string;
  lastPost: string | null;
};

const VIEWS = [
  { value: "roster", label: "Roster" },
  { value: "feed", label: "Build logs" },
];

export function MembersTable({
  roster,
  feed,
}: {
  roster: RosterRow[];
  feed: BuildLogItem[];
}) {
  const [view, setView] = useState("roster");

  return (
    <section aria-label="Members" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <SegmentedControl
          ariaLabel="Choose a view"
          value={view}
          onValueChange={setView}
          options={VIEWS}
        />
        <p className="max-w-prose text-sm text-ink-muted">
          {view === "feed"
            ? "Every build log, most recent first."
            : "Every person on a chapter roster, with their last build log."}
        </p>
      </div>

      {view === "feed" ? (
        feed.length ? (
          <BuildLogList items={feed} label="Build logs" />
        ) : (
          <EmptyState message="No one has posted a build log yet." />
        )
      ) : (
        <DataTable
          caption="Chapter roster"
          state={roster.length ? "populated" : "empty"}
          empty={<EmptyState message="No one is on a chapter roster yet." />}
          rows={roster}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "name",
              header: "Name",
              cell: (row) => (
                <div className="flex flex-col gap-1 py-3">
                  <Link
                    href={`/campus/members/${row.id}`}
                    className="text-navy underline focus-visible:outline-solid"
                  >
                    {row.name}
                  </Link>
                  <span className="text-sm text-ink-muted">{row.chapter}</span>
                </div>
              ),
            },
            {
              key: "status",
              header: "Status",
              cell: (row) => (
                <StatusBadge label={row.status.label} tone={row.status.tone} />
              ),
            },
            { key: "joined", header: "Joined", cell: (row) => row.joined },
            {
              key: "last",
              header: "Last build log",
              cell: (row) =>
                row.lastPost ?? (
                  <span className="text-ink-muted">None yet</span>
                ),
            },
          ]}
        />
      )}
    </section>
  );
}
