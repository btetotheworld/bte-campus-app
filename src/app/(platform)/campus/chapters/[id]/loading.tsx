import { DefinitionList } from "@/components/bte/definition-list";
import { PageHeader } from "@/components/bte/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function ChapterLoading() {
  return (
    <div role="status" aria-label="Loading chapter">
      <PageHeader title="Chapter" />
      <DefinitionList
        items={[
          { label: "Status", value: <Skeleton className="h-4 w-20" /> },
          {
            label: "Host fellowship",
            value: <Skeleton className="h-4 w-24" />,
          },
          { label: "Campus lead", value: <Skeleton className="h-4 w-24" /> },
          { label: "Assistant lead", value: <Skeleton className="h-4 w-24" /> },
        ]}
      />
    </div>
  );
}
