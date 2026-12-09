import { notFound } from "next/navigation";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { loadChapterNames } from "@/lib/campus/chapter-names";
import { formatWatDateTime } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { DefinitionList } from "@/components/bte/definition-list";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { StatusBadge } from "@/components/bte/status-badge";
import { SUBMISSION_STATUS } from "../submission-data";

export const metadata = { title: "Submission" };

const SUBMISSION_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Prose({ text }: { text: string }) {
  return <span className="whitespace-pre-line">{text}</span>;
}

export default async function SubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "submissions", "read")) {
    return (
      <ModuleGate
        access={access}
        module="submissions"
        operation="read"
        title="Submission"
      >
        {null}
      </ModuleGate>
    );
  }

  const { id } = await params;
  if (!SUBMISSION_ID.test(id)) notFound();

  const supabase = await createClient();
  const { data: submission, error } = await supabase
    .from("submissions")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("The submission could not be loaded.");
  if (!submission) notFound();

  const [review, chapterName, author] = await Promise.all([
    supabase
      .from("reviews")
      .select("body, returned_at")
      .eq("submission_id", submission.id)
      .maybeSingle(),
    loadChapterNames(supabase, [submission.chapter_id]),
    supabase
      .from("people")
      .select("full_name")
      .eq("id", submission.person_id)
      .maybeSingle(),
  ]);
  if (review.error || author.error) {
    throw new Error("The submission details could not be loaded.");
  }

  const status = SUBMISSION_STATUS[submission.status];
  const returned = review.data?.returned_at ? review.data : null;

  return (
    <>
      <PageHeader
        title={submission.title}
        description={[
          author.data?.full_name,
          chapterName.get(submission.chapter_id),
        ]
          .filter(Boolean)
          .join(", ")}
        crumbs={[{ href: "/campus/submissions", label: "Submissions" }]}
      />

      <DefinitionList
        items={[
          {
            label: "Status",
            value: <StatusBadge label={status.label} tone={status.tone} />,
          },
          {
            label: "Submitted",
            value: formatWatDateTime(submission.submitted_at),
          },
          {
            label: "What was built",
            value: <Prose text={submission.description} />,
          },
          {
            label: "Not finished yet",
            value: submission.unfinished ? (
              <Prose text={submission.unfinished} />
            ) : (
              "Nothing noted."
            ),
          },
          {
            label: "Links",
            value: submission.links ? (
              <Prose text={submission.links} />
            ) : (
              "None given."
            ),
          },
          {
            label: "Screenshots or video",
            value: submission.media_urls ? (
              <Prose text={submission.media_urls} />
            ) : (
              "None given."
            ),
          },
        ]}
      />

      <section
        aria-labelledby="review"
        className="mt-12 border-t border-border pt-8"
      >
        <h2 id="review" className="mb-6 text-h2">
          The review
        </h2>
        {returned ? (
          <div className="flex flex-col gap-6">
            <p className="max-w-prose text-body whitespace-pre-line text-ink">
              {returned.body}
            </p>
            <p className="text-sm text-ink-muted">
              Returned {formatWatDateTime(returned.returned_at ?? "")}.
            </p>
          </div>
        ) : (
          <EmptyState message="No written review has been returned for this work yet." />
        )}
      </section>
    </>
  );
}
