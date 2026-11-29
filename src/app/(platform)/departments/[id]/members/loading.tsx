import { DataTable } from "@/components/bte/data-table";
import { PageHeader } from "@/components/bte/page-header";

export default function DepartmentMembersLoading() {
  return (
    <div role="status" aria-label="Loading members">
      <PageHeader title="Members" />
      <h2 className="mb-6 text-h2">Current members</h2>
      <DataTable
        caption="Loading members"
        state="loading"
        rows={[]}
        getRowKey={() => "loading"}
        columns={[
          { key: "person", header: "Person", cell: () => null },
          { key: "role", header: "Role", cell: () => null },
          { key: "started", header: "Started", cell: () => null },
        ]}
      />
    </div>
  );
}
