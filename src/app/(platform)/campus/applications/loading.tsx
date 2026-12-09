import { DataTable } from "@/components/bte/data-table";
import { PageHeader } from "@/components/bte/page-header";

export default function ApplicationsLoading() {
  return (
    <div role="status" aria-label="Loading applications">
      <PageHeader title="Applications" />
      <DataTable
        caption="Loading applications"
        state="loading"
        rows={[]}
        getRowKey={() => "loading"}
        columns={[
          { key: "pair", header: "Pair", cell: () => null },
          { key: "institution", header: "Institution", cell: () => null },
          { key: "status", header: "Status", cell: () => null },
          { key: "rubric", header: "Rubric", cell: () => null },
        ]}
      />
    </div>
  );
}
