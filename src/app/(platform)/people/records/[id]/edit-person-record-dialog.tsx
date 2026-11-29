"use client";

import { FormDialog } from "@/components/bte/form-dialog";
import { PersonRecordForm } from "./edit/person-record-form";

export function EditPersonRecordDialog({
  person,
}: {
  person: { id: string; full_name: string; phone: string | null };
}) {
  return (
    <FormDialog
      triggerLabel="Edit person record"
      title="Edit person record"
      description={`Change ${person.full_name}'s name or phone number. Status and access are changed elsewhere.`}
    >
      {(close) => (
        <PersonRecordForm person={person} onCancel={close} onSaved={close} />
      )}
    </FormDialog>
  );
}
