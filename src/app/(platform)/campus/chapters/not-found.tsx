import Link from "next/link";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";

export default function ChapterNotFound() {
  return (
    <>
      <PageHeader title="Chapter unavailable" />
      <EmptyState
        message="This chapter does not exist or you cannot access it."
        action={
          <Link href="/campus/chapters" className="text-navy underline">
            Back to chapters
          </Link>
        }
      />
    </>
  );
}
