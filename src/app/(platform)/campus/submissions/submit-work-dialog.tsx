"use client";

import { useState, type FormEvent } from "react";
import { submitWork } from "@/lib/actions/submissions";
import { queryKeys } from "@/lib/query/keys";
import {
  mutationErrorMessage,
  useActionMutation,
} from "@/lib/query/use-action-mutation";
import { submitWorkSchema } from "@/lib/schemas/submissions";
import { FormDialog } from "@/components/bte/form-dialog";
import { FormField } from "@/components/bte/form-field";
import { SegmentedControl } from "@/components/bte/segmented-control";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Chapter = { id: string; name: string };
type Field = "title" | "description" | "links" | "media_urls" | "unfinished";

const OPTIONAL_FIELDS = [
  {
    name: "links",
    label: "Links",
    hint: "Optional. Code, a live site, anything someone can open. One per line.",
  },
  {
    name: "media_urls",
    label: "Screenshots or video",
    hint: "Optional. Links to images or a short video, one per line.",
  },
  {
    name: "unfinished",
    label: "What is not finished yet?",
    hint: "Optional. Submitting unfinished work is normal. Saying what is left helps whoever reads it.",
  },
] as const;

function SubmitWorkForm({
  chapters,
  onCancel,
  onSubmitted,
}: {
  chapters: Chapter[];
  onCancel: () => void;
  onSubmitted: () => void;
}) {
  const [chapterId, setChapterId] = useState(chapters[0]?.id ?? "");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  // Client-side problems the schema catches; the server's own refusal
  // comes from the mutation.
  const [formError, setFormError] = useState<string | null>(null);
  const submit = useActionMutation(submitWork, {
    invalidates: [queryKeys.submissions.all],
    onSuccess: () => onSubmitted(),
  });
  const error =
    formError ??
    mutationErrorMessage(
      submit.error,
      "The request could not be completed. Refresh the page before trying again."
    );
  const pending = submit.isPending;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const text = (name: Field) => String(data.get(name) ?? "");
    const parsed = submitWorkSchema.safeParse({
      chapterId,
      title: text("title"),
      description: text("description"),
      links: text("links"),
      media_urls: text("media_urls"),
      unfinished: text("unfinished"),
    });
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      let other: string | null = null;
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "chapterId") other ??= issue.message;
        else next[field as Field] ??= issue.message;
      }
      setErrors(next);
      setFormError(other);
      submit.reset();
      return;
    }

    setErrors({});
    setFormError(null);
    submit.mutate(parsed.data);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Your work was not submitted</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {chapters.length > 1 ? (
        <div className="flex flex-col gap-3">
          <p className="text-body font-semibold text-ink">Which chapter?</p>
          <SegmentedControl
            ariaLabel="Which chapter"
            value={chapterId}
            onValueChange={setChapterId}
            options={chapters.map((c) => ({ value: c.id, label: c.name }))}
          />
        </div>
      ) : null}

      <FormField id="title" label="Title" error={errors.title}>
        <Input
          id="title"
          name="title"
          disabled={pending}
          aria-invalid={Boolean(errors.title)}
          className="focus-visible:outline-solid"
        />
      </FormField>

      <FormField
        id="description"
        label="What did you build?"
        hint="What it does, who it is for, and what you used to build it."
        error={errors.description}
      >
        <Textarea
          id="description"
          name="description"
          disabled={pending}
          aria-invalid={Boolean(errors.description)}
          className="focus-visible:outline-solid"
        />
      </FormField>

      {OPTIONAL_FIELDS.map((field) => (
        <FormField
          key={field.name}
          id={field.name}
          label={field.label}
          hint={field.hint}
          error={errors[field.name]}
        >
          <Textarea
            id={field.name}
            name={field.name}
            disabled={pending}
            aria-invalid={Boolean(errors[field.name])}
            className="focus-visible:outline-solid"
          />
        </FormField>
      ))}

      <div className="flex flex-wrap justify-end gap-3">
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
        <Button
          type="submit"
          size="touch"
          loading={pending}
          className="focus-visible:outline-solid"
        >
          {pending ? "Submitting" : "Submit work"}
        </Button>
      </div>
    </form>
  );
}

export function SubmitWorkDialog({ chapters }: { chapters: Chapter[] }) {
  return (
    <FormDialog
      triggerLabel="Submit work"
      title="Submit work"
      description="Share something you built. Unfinished work is welcome."
    >
      {(close) => (
        <SubmitWorkForm
          chapters={chapters}
          onCancel={close}
          onSubmitted={close}
        />
      )}
    </FormDialog>
  );
}
