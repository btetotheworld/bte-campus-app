import Link from "next/link";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";

export default function ApplicationNotFound() {
  return (
    <>
      <PageHeader title="Application unavailable" />
      <EmptyState
        message="This application does not exist or you cannot access it."
        action={
          <Link href="/campus/applications" className="text-navy underline">
            Back to applications
          </Link>
        }
      />
    </>
  );
}
