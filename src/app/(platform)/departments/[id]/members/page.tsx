import Link from "next/link";
import { notFound } from "next/navigation";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { getSessionPerson } from "@/lib/auth/session";
import { MEMBERSHIP_ROLE_LABELS } from "@/lib/people/membership-roles";
import {
  ASSIGNABLE_MEMBERSHIP_ROLES,
  assignAuthority,
  type AssignableMembershipRole,
} from "@/lib/schemas/memberships";
import { createClient } from "@/lib/supabase/server";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { AddMemberDialog } from "./add-member-dialog";
import { EndMembershipButton } from "./end-membership-button";

export const metadata = { title: "Department members" };

const DEPARTMENT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// started_at is a calendar date, so it is shown as written, not shifted.
function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

// Lists only the roles this person may assign. The action enforces the same
// rule, so this is presentation.
async function assignableRoles(
  supabase: Awaited<ReturnType<typeof createClient>>,
  isFounder: boolean
): Promise<AssignableMembershipRole[]> {
  if (isFounder) return [...ASSIGNABLE_MEMBERSHIP_ROLES];
  const actor = await getSessionPerson();
  const { data } = actor
    ? await supabase
        .from("platform_roles")
        .select("role")
        .eq("person_id", actor.id)
        .eq("role", "program_coordinator")
    : { data: [] };
  const isCoordinator = (data ?? []).length > 0;
  return ASSIGNABLE_MEMBERSHIP_ROLES.filter((role) => {
    const authority = assignAuthority(role);
    if (authority === "people") return true;
    return authority === "chapter_lead_assigner" && isCoordinator;
  });
}

export default async function DepartmentMembersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await loadPlatformAccess();
  for (const gated of ["departments", "people"] as const) {
    if (!canAccess(access, gated, "read")) {
      return (
        <ModuleGate
          access={access}
          module={gated}
          operation="read"
          title="Department members"
        >
          {null}
        </ModuleGate>
      );
    }
  }

  const { id } = await params;
  if (!DEPARTMENT_ID.test(id)) notFound();

  const supabase = await createClient();
  const { data: department, error: departmentError } = await supabase
    .from("departments")
    .select("id, name, archived_at")
    .eq("id", id)
    .maybeSingle();
  if (departmentError) throw new Error("The department could not be loaded.");
  if (!department) notFound();

  const canUpdate = canAccess(access, "people", "update");
  const canAdd = canUpdate && !department.archived_at;
  const crumbs = [
    { href: "/departments", label: "Departments" },
    { href: `/departments/${department.id}`, label: department.name },
  ];

  const { data: memberships, error: membershipsError } = await supabase
    .from("memberships")
    .select("id, person_id, role, started_at")
    .eq("department_id", department.id)
    .is("ended_at", null)
    .order("started_at", { ascending: true });

  const personIds = [...new Set((memberships ?? []).map((m) => m.person_id))];
  const { data: members, error: membersError } = personIds.length
    ? await supabase.from("people").select("id, full_name").in("id", personIds)
    : { data: [], error: null };

  const { data: candidates, error: candidatesError } = canAdd
    ? await supabase
        .from("people")
        .select("id, full_name")
        .neq("status", "inactive")
        .order("full_name")
    : { data: [], error: null };

  const roles = canAdd ? await assignableRoles(supabase, access.isFounder) : [];

  const names = new Map((members ?? []).map((p) => [p.id, p.full_name]));
  const rows = (memberships ?? []).map((membership) => ({
    ...membership,
    name: names.get(membership.person_id) ?? "Name not available",
    roleLabel: MEMBERSHIP_ROLE_LABELS[membership.role],
  }));
  const listFailed = Boolean(membershipsError || membersError);

  return (
    <>
      <PageHeader
        title="Members"
        description={
          canUpdate && department.archived_at
            ? `People who currently hold a role in ${department.name}. This department is archived, so nobody can be added.`
            : `People who currently hold a role in ${department.name}.`
        }
        crumbs={crumbs}
        action={
          canAdd && !candidatesError && candidates && candidates.length > 0 ? (
            <AddMemberDialog
              departmentId={department.id}
              departmentName={department.name}
              people={candidates}
              roles={roles}
            />
          ) : undefined
        }
      />

      {canAdd && candidatesError ? (
        <p role="alert" className="mb-8 max-w-prose text-body text-danger">
          The list of people to add could not be loaded. Refresh the page.
        </p>
      ) : null}
      {canAdd && !candidatesError && candidates?.length === 0 ? (
        <p className="mb-8 max-w-prose text-body text-ink-secondary">
          There are no active people to add yet.
        </p>
      ) : null}

      <section aria-labelledby="current-members">
        <h2 id="current-members" className="mb-6 text-h2">
          Current members
        </h2>
        <DataTable
          caption={`Current members of ${department.name}`}
          state={
            listFailed ? "error" : rows.length === 0 ? "empty" : "populated"
          }
          errorMessage="The member list could not be loaded. Refresh the page."
          empty={
            <EmptyState message="This department has no current members." />
          }
          rows={rows}
          getRowKey={(row) => row.id}
          columns={[
            {
              key: "person",
              header: "Person",
              cell: (row) => (
                <Link
                  href={`/people/records/${row.person_id}`}
                  className="text-navy underline"
                >
                  {row.name}
                </Link>
              ),
            },
            { key: "role", header: "Role", cell: (row) => row.roleLabel },
            {
              key: "started",
              header: "Started",
              cell: (row) => formatDate(row.started_at),
            },
            ...(canUpdate
              ? [
                  {
                    key: "end",
                    header: "Membership",
                    cell: (row: (typeof rows)[number]) => (
                      <EndMembershipButton
                        membershipId={row.id}
                        personName={row.name}
                        roleLabel={row.roleLabel}
                        departmentName={department.name}
                      />
                    ),
                  },
                ]
              : []),
          ]}
        />
      </section>
    </>
  );
}
