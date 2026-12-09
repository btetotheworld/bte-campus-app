import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading campuses">
      <div className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-24 w-full rounded-public lg:col-span-7" />
        <Skeleton className="hidden h-24 w-full rounded-public lg:col-span-5 lg:block" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}
