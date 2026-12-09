import type { Metadata } from "next";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { getSessionPerson } from "@/lib/auth/session";
import { formatWatDateTime } from "@/lib/format/dates";
import { loadChapterNames } from "@/lib/campus/chapter-names";
import { OBSERVER_NOTE } from "@/lib/campus/observer";
import { createClient } from "@/lib/supabase/server";
import { BuildLogList } from "@/components/bte/build-log-list";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { FlagCard } from "@/components/bte/flag-card";
import { StatTile } from "@/components/bte/stat-tile";
import type { build_log_kind } from "@/lib/db/types";
import { PostBuildLogDialog } from "./post-build-log-dialog";

export const metadata: Metadata = { title: "Build log" };

export default async function BuildLogPage() {
  const access = await loadPlatformAccess();
  const person = await getSessionPerson();
  if (!person || !canAccess(access, "build_logs", "create")) {
    return (
      <ModuleGate
        access={access}
        module="build_logs"
        operation="create"
        title="Build log"
      >
        {null}
      </ModuleGate>
    );
  }

  // Row level security returns only this person's own roster rows and posts.
  const supabase = await createClient();
  const [rosters, logs] = await Promise.all([
    supabase
      .from("chapter_members")
      .select("chapter_id, status")
      .eq("person_id", person.id),
    supabase
      .from("build_logs")
      .select("id, chapter_id, kind, body, posted_at")
      .eq("person_id", person.id)
      .order("posted_at", { ascending: false }),
  ]);
  if (rosters.error || logs.error) {
    throw new Error("Your build log could not be loaded.");
  }

  const chapterIds = [
    ...new Set([
      ...(rosters.data ?? []).map((r) => r.chapter_id),
      ...(logs.data ?? []).map((l) => l.chapter_id),
    ]),
  ];
  const chapterName = await loadChapterNames(supabase, chapterIds);

  const myChapters = (rosters.data ?? []).map((r) => ({
    id: r.chapter_id,
    name: chapterName.get(r.chapter_id) ?? "Your chapter",
    status: r.status,
  }));
  const observerIn = myChapters.filter((c) => c.status === "observer");
  const showChapter = chapterIds.length > 1;
  const chapterOptions = myChapters.map(({ id, name }) => ({ id, name }));
  const count = (kind: build_log_kind) =>
    String(logs.data.filter((log) => log.kind === kind).length);

  // D-005 dashboard: tiles, then flags to act on, then the person's own posts.
  return (
    <>
      <PageHeader
        title="Build log"
        description="What you shipped, what you learned, and where you are stuck. Stuck is as useful to post as shipped."
        action={
          myChapters.length ? (
            <PostBuildLogDialog chapters={chapterOptions} />
          ) : undefined
        }
      />

      {/* Stuck sits level with shipped and learned (SLICE_BRIEFS.md members). */}
      <section
        aria-label="Your posts by kind"
        className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-3"
      >
        <StatTile label="Shipped" value={count("shipped")} />
        <StatTile label="Learned" value={count("learned")} />
        <StatTile label="Stuck" value={count("stuck")} />
      </section>

      <section aria-labelledby="attention" className="mb-12">
        <h2 id="attention" className="mb-6 text-h2">
          Needs attention
        </h2>
        {!myChapters.length ? (
          <EmptyState message="You are not on a chapter roster yet, so there is nowhere to post a build log." />
        ) : observerIn.length ? (
          <div className="flex flex-col gap-6">
            {observerIn.map((chapter) => (
              <FlagCard
                key={chapter.id}
                severity="warning"
                title={`You are an observer in ${chapter.name}`}
                body={OBSERVER_NOTE}
              />
            ))}
          </div>
        ) : (
          <EmptyState message="Nothing needs you today." />
        )}
      </section>

      {myChapters.length || logs.data.length ? (
        <section aria-labelledby="your-logs">
          <h2 id="your-logs" className="mb-6 text-h2">
            Your build logs
          </h2>
          {logs.data.length ? (
            <BuildLogList
              label="Your build logs"
              items={logs.data.map((log) => ({
                id: log.id,
                kind: log.kind,
                body: log.body,
                posted: formatWatDateTime(log.posted_at),
                chapter: showChapter
                  ? (chapterName.get(log.chapter_id) ?? "Your chapter")
                  : undefined,
              }))}
            />
          ) : (
            <EmptyState message="You have not posted a build log yet. One line about what you are working on is enough." />
          )}
        </section>
      ) : null}
    </>
  );
}
