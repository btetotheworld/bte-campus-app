import Link from "next/link";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";

export default function SubmissionNotFound() {
  return (
    <>
      <PageHeader title="Submission unavailable" />
      <EmptyState
        message="This submission does not exist or you cannot access it."
        action={
          <Link href="/campus/submissions" className="text-navy underline">
            Back to submissions
          </Link>
        }
      />
    </>
  );
}
