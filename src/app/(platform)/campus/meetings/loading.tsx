import { DataTable } from "@/components/bte/data-table";
import { PageHeader } from "@/components/bte/page-header";

export default function MeetingsLoading() {
  return (
    <div role="status" aria-label="Loading meetings">
      <PageHeader title="Meetings" />
      <DataTable
        caption="Loading meetings"
        state="loading"
        rows={[]}
        getRowKey={() => "loading"}
        columns={[
          { key: "chapter", header: "Meeting", cell: () => null },
          { key: "scheduled", header: "Scheduled", cell: () => null },
          { key: "report", header: "Report", cell: () => null },
        ]}
      />
    </div>
  );
}
