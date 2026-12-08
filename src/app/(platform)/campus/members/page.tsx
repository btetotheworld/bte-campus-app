import type { Metadata } from "next";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { formatCalendarDate, formatWatDateTime } from "@/lib/format/dates";
import { loadChapterNames } from "@/lib/campus/chapter-names";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/bte/page-header";
import { StatTile } from "@/components/bte/stat-tile";
import type { BuildLogItem } from "@/components/bte/build-log-list";
import { latestPostBy, loadPeopleNames, MEMBER_STATUS } from "./member-data";
import { MembersTable, type RosterRow } from "./members-table";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage() {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "chapter_members", "read")) {
    return (
      <ModuleGate
        access={access}
        module="chapter_members"
        operation="read"
        title="Members"
      >
        {null}
      </ModuleGate>
    );
  }

  // Row level security scopes every query: a coordinator sees every
  // chapter, a lead sees their own.
  const supabase = await createClient();
  const [members, logs] = await Promise.all([
    supabase
      .from("chapter_members")
      .select("id, chapter_id, person_id, status, joined_at"),
    supabase
      .from("build_logs")
      .select("id, chapter_id, person_id, kind, body, posted_at")
      .order("posted_at", { ascending: false }),
  ]);
  if (members.error || logs.error) {
    throw new Error("Members could not be loaded.");
  }

  const memberRows = members.data ?? [];
  const logRows = logs.data ?? [];
  const [chapterName, personName] = await Promise.all([
    loadChapterNames(supabase, [
      ...memberRows.map((m) => m.chapter_id),
      ...logRows.map((l) => l.chapter_id),
    ]),
    loadPeopleNames(supabase, [
      ...memberRows.map((m) => m.person_id),
      ...logRows.map((l) => l.person_id),
    ]),
  ]);
  const latest = latestPostBy(logRows);

  const roster: RosterRow[] = memberRows
    .map((m) => {
      const lastPost = latest.get(`${m.chapter_id}:${m.person_id}`);
      return {
        id: m.id,
        name: personName.get(m.person_id) ?? "Not visible to you",
        chapter: chapterName.get(m.chapter_id) ?? "Not visible to you",
        status: MEMBER_STATUS[m.status],
        joined: formatCalendarDate(m.joined_at),
        lastPost: lastPost ? formatWatDateTime(lastPost) : null,
      };
    })
    .sort(
      (a, b) =>
        a.chapter.localeCompare(b.chapter) || a.name.localeCompare(b.name)
    );

  const feed: BuildLogItem[] = logRows.map((log) => ({
    id: log.id,
    kind: log.kind,
    body: log.body,
    posted: formatWatDateTime(log.posted_at),
    author: personName.get(log.person_id) ?? "Not visible to you",
    chapter: chapterName.get(log.chapter_id) ?? "Not visible to you",
  }));

  const observers = memberRows.filter((m) => m.status === "observer").length;
  const stuck = logRows.filter((l) => l.kind === "stuck").length;

  return (
    <>
      <PageHeader
        title="Members"
        description="Who is on each chapter roster, and what they have been building between meetings."
      />

      <div className="mb-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatTile
          label="Members"
          value={String(memberRows.length - observers)}
          hint="On a roster with member status."
        />
        <StatTile
          label="Observers"
          value={String(observers)}
          hint="From attendance and build logs, not a lead's judgement."
        />
        <StatTile
          label="Build logs"
          value={String(logRows.length)}
          hint={
            stuck === 1 ? "1 of them is stuck." : `${stuck} of them are stuck.`
          }
        />
      </div>

      <MembersTable roster={roster} feed={feed} />
    </>
  );
}
