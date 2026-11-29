"use client";

import { FormDialog } from "@/components/bte/form-dialog";
import { DepartmentForm } from "./new/department-form";

export function CreateDepartmentDialog() {
  return (
    <FormDialog
      triggerLabel="Create department"
      title="Create a department"
      description="A department is a team or a campus chapter. You will go to its record once it is created."
    >
      {(close) => <DepartmentForm onCancel={close} />}
    </FormDialog>
  );
}
