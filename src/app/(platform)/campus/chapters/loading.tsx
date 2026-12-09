import { DataTable } from "@/components/bte/data-table";
import { PageHeader } from "@/components/bte/page-header";

export default function ChaptersLoading() {
  return (
    <div role="status" aria-label="Loading chapters">
      <PageHeader title="Chapters" />
      <DataTable
        caption="Loading chapters"
        state="loading"
        rows={[]}
        getRowKey={() => "loading"}
        columns={[
          { key: "chapter", header: "Chapter", cell: () => null },
          { key: "institution", header: "Institution", cell: () => null },
          { key: "status", header: "Status", cell: () => null },
          { key: "gates", header: "Gates", cell: () => null },
        ]}
      />
    </div>
  );
}
