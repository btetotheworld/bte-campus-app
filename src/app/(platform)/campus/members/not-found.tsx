import Link from "next/link";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";

export default function MemberNotFound() {
  return (
    <>
      <PageHeader title="Member unavailable" />
      <EmptyState
        message="This roster entry does not exist or you cannot access it."
        action={
          <Link href="/campus/members" className="text-navy underline">
            Back to members
          </Link>
        }
      />
    </>
  );
}
