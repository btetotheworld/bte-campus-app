import Link from "next/link";
import { notFound } from "next/navigation";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { canAccess } from "@/lib/auth/nav-access";
import { PageHeader } from "@/components/bte/page-header";
import { DefinitionList } from "@/components/bte/definition-list";
import { StatusBadge } from "@/components/bte/status-badge";
import { createClient } from "@/lib/supabase/server";
import { ArchiveDepartmentButton } from "../archive-department-button";

export const metadata = { title: "Department" };

const DEPARTMENT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function DepartmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await loadPlatformAccess();
  if (!canAccess(access, "departments", "read")) {
    return (
      <ModuleGate
        access={access}
        module="departments"
        operation="read"
        title="Departments"
      >
        {null}
      </ModuleGate>
    );
  }
  const { id } = await params;
  if (!DEPARTMENT_ID.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("departments")
    .select("id, name, kind, archived_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("The department could not be loaded.");
  if (!data) notFound();
  return (
    <>
      <PageHeader
        title={data.name}
        crumbs={[{ href: "/departments", label: "Departments" }]}
        action={
          !data.archived_at && canAccess(access, "departments", "update") ? (
            <ArchiveDepartmentButton id={data.id} name={data.name} />
          ) : undefined
        }
      />
      <DefinitionList
        items={[
          {
            label: "Status",
            value: (
              <StatusBadge label={data.archived_at ? "Archived" : "Active"} />
            ),
          },
          {
            label: "Kind",
            value: data.kind === "team" ? "Team" : "Campus chapter",
          },
          ...(data.archived_at
            ? [
                {
                  label: "Archived at",
                  value:
                    new Intl.DateTimeFormat("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Africa/Lagos",
                    }).format(new Date(data.archived_at)) + " WAT",
                },
              ]
            : []),
        ]}
      />
      {canAccess(access, "people", "read") ? (
        <section
          aria-labelledby="department-members"
          className="mt-12 flex flex-col items-start gap-2 border-t border-border pt-8"
        >
          <h2 id="department-members" className="text-h2">
            Members
          </h2>
          <p className="max-w-prose text-body text-ink-secondary">
            See who holds a role here
            {canAccess(access, "people", "update") && !data.archived_at
              ? ", add people, or end a membership."
              : "."}
          </p>
          <Link
            href={`/departments/${data.id}/members`}
            className="inline-flex min-h-(--control-height-touch) items-center text-navy underline focus-visible:outline-solid"
          >
            View members
          </Link>
        </section>
      ) : null}
    </>
  );
}
