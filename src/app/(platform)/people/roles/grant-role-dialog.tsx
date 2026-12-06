"use client";

import { FormDialog } from "@/components/bte/form-dialog";
import { GrantRoleForm } from "@/app/(platform)/people/roles/grant-role-form";

export function GrantRoleDialog({
  people,
}: {
  people: { id: string; full_name: string }[];
}) {
  return (
    <FormDialog
      triggerLabel="Grant a role"
      title="Grant a platform role"
      description="Choose an existing person and the role to give them. Nobody gets an account from a grant."
    >
      {(close) => (
        <GrantRoleForm people={people} onCancel={close} onGranted={close} />
      )}
    </FormDialog>
  );
}
