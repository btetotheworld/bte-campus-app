"use client";

import { useState, type FormEvent } from "react";
import { updateCohortWindow } from "@/lib/actions/cohorts";
import { queryKeys } from "@/lib/query/keys";
import {
  mutationErrorMessage,
  useActionMutation,
} from "@/lib/query/use-action-mutation";
import { updateCohortWindowSchema } from "@/lib/schemas/cohorts";
import { FormDialog } from "@/components/bte/form-dialog";
import { FormField } from "@/components/bte/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Field = "opensOn" | "closesOn";

function EditCohortDatesForm({
  cohortId,
  opensOn,
  closesOn,
  onDone,
}: {
  cohortId: string;
  opensOn: string;
  closesOn: string;
  onDone: () => void;
}) {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const save = useActionMutation(updateCohortWindow, {
    invalidates: [queryKeys.cohorts.all],
    onSuccess: () => onDone(),
  });
  const error = mutationErrorMessage(
    save.error,
    "The request could not be completed. Refresh the cohort list before trying again."
  );

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    const data = new FormData(event.currentTarget);
    const parsed = updateCohortWindowSchema.safeParse({
      cohortId,
      opensOn: String(data.get("opensOn") ?? ""),
      closesOn: String(data.get("closesOn") ?? ""),
    });
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0] as Field] ??= issue.message;
      }
      setErrors(next);
      save.reset();
      return;
    }
    setErrors({});
    save.mutate(parsed.data);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The dates were not saved</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <FormField
        id="opensOn"
        label="Applications open"
        hint="The first day a student can submit, in West Africa Time."
        error={errors.opensOn}
      >
        <Input
          id="opensOn"
          name="opensOn"
          type="date"
          defaultValue={opensOn}
          aria-invalid={errors.opensOn ? true : undefined}
        />
      </FormField>
      <FormField
        id="closesOn"
        label="Applications close"
        hint="The last day a student can submit."
        error={errors.closesOn}
      >
        <Input
          id="closesOn"
          name="closesOn"
          type="date"
          defaultValue={closesOn}
          aria-invalid={errors.closesOn ? true : undefined}
        />
      </FormField>
      <div className="flex gap-3">
        <Button type="submit" loading={save.isPending}>
          Save dates
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={save.isPending}
          onClick={onDone}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** @info - Button and dialog for changing one cohort's application window */
export function EditCohortDates({
  cohortId,
  cohortName,
  opensOn,
  closesOn,
}: {
  cohortId: string;
  cohortName: string;
  opensOn: string | null;
  closesOn: string | null;
}) {
  return (
    <FormDialog
      triggerLabel="Edit dates"
      triggerVariant="secondary"
      title={`Application dates for the ${cohortName}`}
      description="Students can start and submit an application only between these dates."
    >
      {(close) => (
        <EditCohortDatesForm
          cohortId={cohortId}
          opensOn={opensOn ?? ""}
          closesOn={closesOn ?? ""}
          onDone={close}
        />
      )}
    </FormDialog>
  );
}
