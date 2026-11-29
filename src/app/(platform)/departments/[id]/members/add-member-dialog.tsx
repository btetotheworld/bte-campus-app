"use client";

import { FormDialog } from "@/components/bte/form-dialog";
import type { AssignableMembershipRole } from "@/lib/schemas/memberships";
import { AddMemberForm } from "./add-member-form";

export function AddMemberDialog({
  departmentId,
  departmentName,
  people,
  roles,
}: {
  departmentId: string;
  departmentName: string;
  people: { id: string; full_name: string }[];
  roles: readonly AssignableMembershipRole[];
}) {
  return (
    <FormDialog
      triggerLabel="Add a member"
      title={`Add a member to ${departmentName}`}
      description="The person must already have a record. Ending a membership later keeps it in their history."
    >
      {(close) => (
        <AddMemberForm
          departmentId={departmentId}
          people={people}
          roles={roles}
          onCancel={close}
          onAdded={close}
        />
      )}
    </FormDialog>
  );
}
