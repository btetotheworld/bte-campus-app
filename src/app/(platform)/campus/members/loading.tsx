import { DataTable } from "@/components/bte/data-table";
import { PageHeader } from "@/components/bte/page-header";

export default function MembersLoading() {
  return (
    <div role="status" aria-label="Loading members">
      <PageHeader title="Members" />
      <DataTable
        caption="Loading members"
        state="loading"
        rows={[]}
        getRowKey={() => "loading"}
        columns={[
          { key: "chapter", header: "Name", cell: () => null },
          { key: "status", header: "Status", cell: () => null },
          { key: "last", header: "Last build log", cell: () => null },
        ]}
      />
    </div>
  );
}
