import { DefinitionList } from "@/components/bte/definition-list";
import { PageHeader } from "@/components/bte/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function ApplicationLoading() {
  return (
    <div role="status" aria-label="Loading application">
      <PageHeader title="Application" />
      <DefinitionList
        items={[
          { label: "Status", value: <Skeleton className="h-4 w-20" /> },
          { label: "Submitted", value: <Skeleton className="h-4 w-24" /> },
          { label: "Campus lead", value: <Skeleton className="h-4 w-24" /> },
          { label: "Assistant lead", value: <Skeleton className="h-4 w-24" /> },
        ]}
      />
    </div>
  );
}
