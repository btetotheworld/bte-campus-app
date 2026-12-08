import { PageHeader } from "@/components/bte/page-header";
import { Skeleton } from "@/components/ui/skeleton";

// Skeleton tiles, never placeholder numbers that look real (D-005).
export default function BuildLogLoading() {
  return (
    <div role="status" aria-label="Loading your build log">
      <PageHeader title="Build log" />
      <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
