import { DataTable } from "@/components/bte/data-table";
import { PageHeader } from "@/components/bte/page-header";

export default function SubmissionsLoading() {
  return (
    <div role="status" aria-label="Loading submissions">
      <PageHeader title="Submissions" />
      <DataTable
        caption="Loading submissions"
        state="loading"
        rows={[]}
        getRowKey={() => "loading"}
        columns={[
          { key: "chapter", header: "Work", cell: () => null },
          { key: "status", header: "Status", cell: () => null },
          { key: "submitted", header: "Submitted", cell: () => null },
        ]}
      />
    </div>
  );
}
