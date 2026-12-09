import type { build_log_kind } from "@/lib/db/types";
import { StatusBadge } from "@/components/bte/status-badge";

// Stuck is a first-class post, shown level with shipped and learned
// (SLICE_BRIEFS.md members). Every kind gets the same neutral badge.
export const BUILD_LOG_KIND_LABELS: Record<build_log_kind, string> = {
  shipped: "Shipped",
  learned: "Learned",
  stuck: "Stuck",
};

export type BuildLogItem = {
  id: string;
  kind: build_log_kind;
  body: string;
  posted: string;
  /** Who posted it. Left out on a person's own list. */
  author?: string;
  /** Which chapter. Left out when the list is for one chapter. */
  chapter?: string;
};

export function BuildLogList({
  items,
  label,
}: {
  items: BuildLogItem[];
  label: string;
}) {
  return (
    <ol aria-label={label} className="flex flex-col">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-col gap-2 border-b border-border py-6"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusBadge label={BUILD_LOG_KIND_LABELS[item.kind]} />
            {item.author ? (
              <span className="text-body font-semibold text-ink">
                {item.author}
              </span>
            ) : null}
            <span className="text-sm text-ink-muted">
              {[item.chapter, item.posted].filter(Boolean).join(", ")}
            </span>
          </div>
          <p className="max-w-prose text-body whitespace-pre-line text-ink">
            {item.body}
          </p>
        </li>
      ))}
    </ol>
  );
}
