"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveCampusApplication } from "@/lib/actions/campus-applications";
import { queryKeys } from "@/lib/query/keys";
import {
  mutationErrorMessage,
  useActionMutation,
} from "@/lib/query/use-action-mutation";
import { campusApplicationDraftSchema } from "@/lib/schemas/campus-application";
import { FormField } from "@/components/bte/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type ApplicationDraft = {
  id: string;
  campusName: string;
  campusCity: string;
  leadGraduationYear: string;
  assistantName: string;
  assistantEmail: string;
  assistantGraduationYear: string;
  trackRecord: string;
  videoUrl: string;
  answerProblem: string;
  answerFaithMethod: string;
  answerFailure: string;
  availabilityNote: string;
};

type Field = Exclude<keyof ApplicationDraft, "id">;

type FieldSpec = {
  name: Field;
  label: string;
  hint?: string;
  long?: boolean;
  type?: string;
  inputMode?: "numeric";
  autoComplete?: string;
};

const SECTIONS: Array<{ id: string; title: string; fields: FieldSpec[] }> = [
  {
    id: "campus",
    title: "Your campus",
    fields: [
      { name: "campusName", label: "Campus", autoComplete: "organization" },
      { name: "campusCity", label: "City", autoComplete: "address-level2" },
      {
        name: "leadGraduationYear",
        label: "Your graduation year",
        inputMode: "numeric",
        hint: "The year you expect to finish your programme.",
      },
    ],
  },
  {
    id: "assistant",
    title: "Your assistant lead",
    fields: [
      {
        name: "assistantName",
        label: "Assistant lead's full name",
        hint: "Optional for now. The student who would lead with you and take over after you.",
      },
      {
        name: "assistantEmail",
        label: "Assistant lead's email address",
        type: "email",
        hint: "Optional.",
      },
      {
        name: "assistantGraduationYear",
        label: "Assistant lead's graduation year",
        inputMode: "numeric",
        hint: "Needed if you name an assistant lead.",
      },
    ],
  },
  {
    id: "about-you",
    title: "About you",
    fields: [
      {
        name: "trackRecord",
        label: "What have you built or led?",
        hint: "Projects, clubs, events or teams. Say what you did yourself.",
        long: true,
      },
      {
        name: "answerProblem",
        label: "What problem on your campus would your chapter work on?",
        long: true,
      },
      {
        name: "answerFaithMethod",
        label: "How does your faith shape the way you build and lead?",
        long: true,
      },
      {
        name: "answerFailure",
        label:
          "Tell us about something that did not work, and what you learned.",
        long: true,
      },
      {
        name: "availabilityNote",
        label: "When are you available each week?",
        long: true,
      },
      {
        name: "videoUrl",
        label: "Video introduction",
        type: "url",
        hint: "Optional. A link to a short video of you introducing yourself, starting with https://.",
      },
    ],
  },
];

export function ApplicationForm({ draft }: { draft: ApplicationDraft }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  // Client-side problems the schema catches; the server's refusal (an
  // eligibility rule, a closed window) comes from the mutation.
  const [formError, setFormError] = useState<{
    title: string;
    text: string;
  } | null>(null);
  const [saved, setSaved] = useState(false);
  const [intent, setIntent] = useState<"save" | "submit">("save");
  const save = useActionMutation(saveCampusApplication, {
    invalidates: [queryKeys.campusApplications.all],
    refresh: false,
    onSuccess: (data) => {
      // A submitted application re-renders as read only.
      if (data.submitted) router.refresh();
      else setSaved(true);
    },
  });
  const pending = save.isPending ? intent : null;
  const failTitle =
    intent === "submit"
      ? "Your application was not submitted"
      : "Your draft was not saved";
  const serverError = mutationErrorMessage(save.error);
  const error =
    formError ?? (serverError ? { title: failTitle, text: serverError } : null);

  function send(form: HTMLFormElement, submit: boolean) {
    if (pending) return;
    const data = new FormData(form);
    const values = Object.fromEntries(
      SECTIONS.flatMap((s) => s.fields).map((f) => [
        f.name,
        String(data.get(f.name) ?? ""),
      ])
    );
    const parsed = campusApplicationDraftSchema.safeParse({
      ...values,
      applicationId: draft.id,
      submit,
    });
    setIntent(submit ? "submit" : "save");
    setSaved(false);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0] as Field] ??= issue.message;
      }
      setErrors(next);
      setFormError({
        title: submit
          ? "Your application was not submitted"
          : "Your draft was not saved",
        text: "Check the fields marked below.",
      });
      save.reset();
      return;
    }

    setErrors({});
    setFormError(null);
    save.mutate(parsed.data);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    send(event.currentTarget, submitter?.getAttribute("value") === "submit");
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex max-w-prose flex-col gap-12"
    >
      {SECTIONS.map((section) => (
        <section
          key={section.id}
          aria-labelledby={`section-${section.id}`}
          className="flex flex-col gap-6"
        >
          <h2 id={`section-${section.id}`} className="text-h3 text-navy">
            {section.title}
          </h2>
          {section.fields.map((field) => {
            const describedBy = errors[field.name]
              ? `${field.name}-error`
              : field.hint
                ? `${field.name}-hint`
                : undefined;
            const shared = {
              id: field.name,
              name: field.name,
              defaultValue: draft[field.name],
              "aria-invalid": errors[field.name] ? true : undefined,
              "aria-describedby": describedBy,
            };
            return (
              <FormField
                key={field.name}
                id={field.name}
                label={field.label}
                hint={field.hint}
                error={errors[field.name]}
              >
                {field.long ? (
                  <Textarea {...shared} rows={5} />
                ) : (
                  <Input
                    {...shared}
                    type={field.type ?? "text"}
                    inputMode={field.inputMode}
                    autoComplete={field.autoComplete}
                  />
                )}
              </FormField>
            );
          })}
        </section>
      ))}

      <div className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>{error.title}</AlertTitle>
            <AlertDescription>{error.text}</AlertDescription>
          </Alert>
        ) : null}
        {saved ? (
          <p role="status" className="text-body text-ink-secondary">
            Draft saved.
          </p>
        ) : null}
        <p className="text-sm text-ink-muted">
          Once you submit, you cannot change your application.
        </p>
        <div className="flex flex-wrap gap-4">
          {/* Save comes first, so pressing Enter in a field saves rather than submits */}
          <Button
            type="submit"
            name="intent"
            value="save"
            variant="secondary"
            size="touch"
            disabled={pending !== null}
            className="focus-visible:outline-solid"
          >
            {pending === "save" ? "Saving" : "Save draft"}
          </Button>
          <Button
            type="submit"
            name="intent"
            value="submit"
            size="touch"
            disabled={pending !== null}
            className="focus-visible:outline-solid"
          >
            {pending === "submit" ? "Submitting" : "Submit application"}
          </Button>
        </div>
      </div>
    </form>
  );
}
