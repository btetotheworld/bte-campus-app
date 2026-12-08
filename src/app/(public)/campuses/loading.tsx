import { DataTable } from "@/components/bte/data-table";
import { PageHeader } from "@/components/bte/page-header";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading campuses">
      <PageHeader title="Find your campus" />
      <DataTable
        caption="Campuses with an active BTE Campus chapter"
        state="loading"
        rows={[]}
        getRowKey={() => "loading"}
        columns={[
          { key: "campus", header: "Campus", cell: () => null },
          { key: "city", header: "City", cell: () => null },
        ]}
      />
    </div>
  );
}
