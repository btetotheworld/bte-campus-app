"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { startCampusApplication } from "@/lib/actions/campus-applications";
import { queryKeys } from "@/lib/query/keys";
import {
  mutationErrorMessage,
  useActionMutation,
} from "@/lib/query/use-action-mutation";
import { startCampusApplicationSchema } from "@/lib/schemas/campus-application";
import { FormField } from "@/components/bte/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Field = "fullName" | "email" | "campusName" | "campusCity";

export function StartApplicationForm({
  defaults,
}: {
  defaults: Record<Field, string>;
}) {
  const router = useRouter();
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const start = useActionMutation(startCampusApplication, {
    invalidates: [queryKeys.campusApplications.all],
    refresh: false,
    onSuccess: () => router.push("/apply/application"),
  });
  const error = mutationErrorMessage(start.error);
  // Success keeps the button locked while the draft page loads.
  const pending = start.isPending || start.isSuccess;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const text = (name: Field) => String(data.get(name) ?? "");
    const parsed = startCampusApplicationSchema.safeParse({
      fullName: text("fullName"),
      email: text("email"),
      campusName: text("campusName"),
      campusCity: text("campusCity"),
    });
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0] as Field] ??= issue.message;
      }
      setErrors(next);
      start.reset();
      return;
    }

    setErrors({});
    start.mutate(parsed.data);
  }

  const fields: Array<{
    name: Field;
    label: string;
    type?: string;
    autoComplete?: string;
    hint?: string;
  }> = [
    { name: "fullName", label: "Full name", autoComplete: "name" },
    {
      name: "email",
      label: "Email address",
      type: "email",
      autoComplete: "email",
    },
    {
      name: "campusName",
      label: "Campus",
      autoComplete: "organization",
      hint: "The full name of your university, polytechnic or college.",
    },
    { name: "campusCity", label: "City", autoComplete: "address-level2" },
  ];

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex max-w-prose flex-col gap-6"
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Your application was not started</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {fields.map((field) => (
        <FormField
          key={field.name}
          id={field.name}
          label={field.label}
          hint={field.hint}
          error={errors[field.name]}
        >
          <Input
            id={field.name}
            name={field.name}
            type={field.type ?? "text"}
            autoComplete={field.autoComplete}
            defaultValue={defaults[field.name]}
            aria-invalid={errors[field.name] ? true : undefined}
            aria-describedby={
              errors[field.name]
                ? `${field.name}-error`
                : field.hint
                  ? `${field.name}-hint`
                  : undefined
            }
          />
        </FormField>
      ))}
      <div>
        <Button
          type="submit"
          size="touch"
          disabled={pending}
          className="focus-visible:outline-solid"
        >
          {pending ? "Starting your application" : "Start your application"}
        </Button>
      </div>
    </form>
  );
}
