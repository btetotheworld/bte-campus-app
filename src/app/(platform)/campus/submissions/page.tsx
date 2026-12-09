import type { Metadata } from "next";
import Link from "next/link";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { getSessionPerson } from "@/lib/auth/session";
import { loadChapterNames } from "@/lib/campus/chapter-names";
import { OBSERVER_NOTE } from "@/lib/campus/observer";
import { formatWatDateTime } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { StatusBadge } from "@/components/bte/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { SUBMISSION_STATUS } from "./submission-data";
import { SubmitWorkDialog } from "./submit-work-dialog";

export const metadata: Metadata = { title: "Submissions" };

export default async function SubmissionsPage() {
  const access = await loadPlatformAccess();
  const person = await getSessionPerson();
  if (!person || !canAccess(access, "submissions", "read")) {
    return (
      <ModuleGate
        access={access}
        module="submissions"
        operation="read"
        title="Submissions"
      >
        {null}
      </ModuleGate>
    );
  }

  // Row level security decides what comes back: a member sees only their
  // own work, the showcase owner sees every submission.
  const supabase = await createClient();
  // The founder holds every permission but is not a student, so the page
  // speaks to them as a reader of other people's work.
  const canSubmit =
    !access.isFounder && canAccess(access, "submissions", "create");
  const [submissions, rosters] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, chapter_id, person_id, title, status, submitted_at")
      .order("submitted_at", { ascending: false }),
    canSubmit
      ? supabase
          .from("chapter_members")
          .select("chapter_id, status")
          .eq("person_id", person.id)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (submissions.error || rosters.error) {
    throw new Error("Submissions could not be loaded.");
  }

  const rows = submissions.data ?? [];
  const myRosters = rosters.data ?? [];
  const onlyMine = rows.every((row) => row.person_id === person.id);
  const chapterName = await loadChapterNames(supabase, [
    ...rows.map((r) => r.chapter_id),
    ...myRosters.map((r) => r.chapter_id),
  ]);

  let personName = new Map<string, string>();
  if (!onlyMine) {
    const { data, error } = await supabase
      .from("people")
      .select("id, full_name")
      .in("id", [...new Set(rows.map((r) => r.person_id))]);
    if (error) throw new Error("Names could not be loaded.");
    personName = new Map((data ?? []).map((p) => [p.id, p.full_name]));
  }

  // Only members submit. An observer is told why, never shown a dead button.
  const memberChapters = myRosters
    .filter((r) => r.status === "member")
    .map((r) => ({
      id: r.chapter_id,
      name: chapterName.get(r.chapter_id) ?? "Your chapter",
    }));
  const observerOnly = canSubmit && !memberChapters.length && myRosters.length;

  return (
    <>
      <PageHeader
        title="Submissions"
        description={
          canSubmit
            ? "Work you have submitted. Unfinished work is welcome."
            : "Work chapter members have submitted."
        }
        action={
          memberChapters.length ? (
            <SubmitWorkDialog chapters={memberChapters} />
          ) : undefined
        }
      />

      {observerOnly ? (
        <Alert className="mb-8">
          <AlertTitle>You cannot submit work as an observer</AlertTitle>
          <AlertDescription>
            {OBSERVER_NOTE}{" "}
            <Link
              href="/campus/build-log"
              className="text-navy underline focus-visible:outline-solid"
            >
              Open your build log
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}

      <DataTable
        caption="Submissions"
        state={rows.length ? "populated" : "empty"}
        empty={
          <EmptyState
            message={
              canSubmit
                ? memberChapters.length
                  ? "You have not submitted any work yet. Unfinished work is welcome."
                  : myRosters.length
                    ? "You have not submitted any work yet."
                    : "You are not on a chapter roster yet, so there is nowhere to submit work."
                : "No work has been submitted yet."
            }
          />
        }
        rows={rows}
        getRowKey={(row) => row.id}
        columns={[
          {
            key: "title",
            header: "Work",
            cell: (row) => (
              <div className="flex flex-col gap-1 py-3">
                <Link
                  href={`/campus/submissions/${row.id}`}
                  className="text-navy underline focus-visible:outline-solid"
                >
                  {row.title}
                </Link>
                <span className="text-sm text-ink-muted">
                  {[
                    onlyMine
                      ? null
                      : (personName.get(row.person_id) ?? "Not visible to you"),
                    chapterName.get(row.chapter_id) ?? "Not visible to you",
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </div>
            ),
          },
          {
            key: "status",
            header: "Status",
            cell: (row) => (
              <StatusBadge
                label={SUBMISSION_STATUS[row.status].label}
                tone={SUBMISSION_STATUS[row.status].tone}
              />
            ),
          },
          {
            key: "submitted",
            header: "Submitted",
            cell: (row) => formatWatDateTime(row.submitted_at),
          },
        ]}
      />
    </>
  );
}
