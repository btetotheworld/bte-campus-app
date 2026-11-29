import Link from "next/link";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";

export default function MeetingNotFound() {
  return (
    <>
      <PageHeader title="Meeting unavailable" />
      <EmptyState
        message="This meeting does not exist or you cannot access it."
        action={
          <Link href="/campus/meetings" className="text-navy underline">
            Back to meetings
          </Link>
        }
      />
    </>
  );
}
