import { notFound } from "next/navigation";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { formatCalendarDate, formatWatDateTime } from "@/lib/format/dates";
import { loadChapterNames } from "@/lib/campus/chapter-names";
import { createClient } from "@/lib/supabase/server";
import { BuildLogList } from "@/components/bte/build-log-list";
import { DefinitionList } from "@/components/bte/definition-list";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { StatusBadge } from "@/components/bte/status-badge";
import { OBSERVER_NOTE } from "@/lib/campus/observer";
import { loadPeopleNames, MEMBER_STATUS } from "../member-data";

export const metadata = { title: "Member" };

const ROSTER_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "chapter_members", "read")) {
    return (
      <ModuleGate
        access={access}
        module="chapter_members"
        operation="read"
        title="Member"
      >
        {null}
      </ModuleGate>
    );
  }

  const { id } = await params;
  if (!ROSTER_ID.test(id)) notFound();

  const supabase = await createClient();
  const { data: member, error } = await supabase
    .from("chapter_members")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("The roster entry could not be loaded.");
  if (!member) notFound();

  const [logs, chapterName, personName] = await Promise.all([
    supabase
      .from("build_logs")
      .select("id, kind, body, posted_at")
      .eq("chapter_id", member.chapter_id)
      .eq("person_id", member.person_id)
      .order("posted_at", { ascending: false }),
    loadChapterNames(supabase, [member.chapter_id]),
    loadPeopleNames(supabase, [member.person_id]),
  ]);
  if (logs.error) throw new Error("Build logs could not be loaded.");

  const name = personName.get(member.person_id) ?? "Member";
  const chapter = chapterName.get(member.chapter_id) ?? "Chapter";
  const status = MEMBER_STATUS[member.status];

  return (
    <>
      <PageHeader
        title={name}
        description={chapter}
        crumbs={[{ href: "/campus/members", label: "Members" }]}
      />

      <DefinitionList
        items={[
          {
            label: "Status",
            value: <StatusBadge label={status.label} tone={status.tone} />,
          },
          { label: "Joined", value: formatCalendarDate(member.joined_at) },
          {
            label: "Status last changed",
            value: member.status_changed_at
              ? formatWatDateTime(member.status_changed_at)
              : "Not changed since joining",
          },
          { label: "Build logs", value: String(logs.data.length) },
        ]}
      />

      {member.status === "observer" ? (
        <p className="mt-6 max-w-prose text-sm text-ink-muted">
          {OBSERVER_NOTE}
        </p>
      ) : null}

      <section
        aria-labelledby="build-logs"
        className="mt-12 border-t border-border pt-8"
      >
        <h2 id="build-logs" className="mb-6 text-h2">
          Build logs
        </h2>
        {logs.data.length ? (
          <BuildLogList
            label={`Build logs by ${name}`}
            items={logs.data.map((log) => ({
              id: log.id,
              kind: log.kind,
              body: log.body,
              posted: formatWatDateTime(log.posted_at),
            }))}
          />
        ) : (
          <EmptyState
            message={`${name} has not posted a build log in this chapter yet.`}
          />
        )}
      </section>
    </>
  );
}
