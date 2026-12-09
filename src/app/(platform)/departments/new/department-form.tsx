"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormField } from "@/components/bte/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createDepartmentSchema } from "@/lib/schemas/departments";
import { createDepartment } from "@/lib/actions/departments";
import { queryKeys } from "@/lib/query/keys";
import {
  mutationErrorMessage,
  useActionMutation,
} from "@/lib/query/use-action-mutation";

export function DepartmentForm({ onCancel }: { onCancel?: () => void } = {}) {
  const router = useRouter();
  const nameRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState("team");
  const [nameError, setNameError] = useState<string>();
  const create = useActionMutation(createDepartment, {
    invalidates: [queryKeys.departments.all],
    // Navigate first, then refresh, so the new department page loads fresh.
    refresh: false,
    onSuccess: (data) => {
      router.push(`/departments/${data.id}`);
      router.refresh();
    },
  });
  const error =
    mutationErrorMessage(
      create.error,
      "The request could not be completed. Check the department list before trying again."
    ) ?? undefined;
  const pending = create.isPending;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    create.reset();
    setNameError(undefined);
    const parsed = createDepartmentSchema.safeParse({
      name: nameRef.current?.value ?? "",
      kind,
    });
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message);
      nameRef.current?.focus();
      return;
    }
    create.mutate(parsed.data);
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={
        onCancel ? "flex flex-col gap-6" : "flex max-w-prose flex-col gap-6"
      }
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The department was not confirmed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <FormField id="name" label="Department name" error={nameError}>
        <Input
          ref={nameRef}
          id="name"
          name="name"
          required
          disabled={pending}
          className="focus-visible:outline-solid"
          aria-invalid={!!nameError}
          aria-describedby={nameError ? "name-error" : undefined}
        />
      </FormField>
      <FormField id="kind" label="Department kind">
        <Select value={kind} onValueChange={setKind} disabled={pending}>
          <SelectTrigger
            id="kind"
            className="w-full focus-visible:outline-solid"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="team">Team</SelectItem>
            <SelectItem value="campus_chapter">Campus chapter</SelectItem>
          </SelectContent>
        </Select>
      </FormField>
      <div
        className={
          onCancel
            ? "flex flex-row-reverse flex-wrap items-center justify-start gap-3"
            : "flex items-center gap-4"
        }
      >
        <Button
          type="submit"
          loading={pending}
          size="touch"
          className="focus-visible:outline-solid"
        >
          Create department
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="secondary"
            size="touch"
            disabled={pending}
            onClick={onCancel}
            className="focus-visible:outline-solid"
          >
            Cancel
          </Button>
        ) : (
          <Link href="/departments" className="text-sm text-navy underline">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
