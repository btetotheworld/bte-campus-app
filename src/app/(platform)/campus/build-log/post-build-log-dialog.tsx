"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { postBuildLog } from "@/lib/actions/build-logs";
import { BUILD_LOG_KINDS, postBuildLogSchema } from "@/lib/schemas/build-logs";
import { BUILD_LOG_KIND_LABELS } from "@/components/bte/build-log-list";
import { FormDialog } from "@/components/bte/form-dialog";
import { FormField } from "@/components/bte/form-field";
import { SegmentedControl } from "@/components/bte/segmented-control";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Chapter = { id: string; name: string };
type Kind = (typeof BUILD_LOG_KINDS)[number];

const PROMPTS: Record<Kind, { label: string; hint: string }> = {
  shipped: {
    label: "What did you ship?",
    hint: "Anything that now works that did not before. Small counts.",
  },
  learned: {
    label: "What did you learn?",
    hint: "A tool, an idea, or a mistake you will not make twice.",
  },
  stuck: {
    label: "What are you stuck on?",
    hint: "Say what you tried. Saying you are stuck is how you get help.",
  },
};

function PostBuildLogForm({
  chapters,
  onCancel,
  onPosted,
}: {
  chapters: Chapter[];
  onCancel: () => void;
  onPosted: () => void;
}) {
  const router = useRouter();
  const [chapterId, setChapterId] = useState(chapters[0]?.id ?? "");
  const [kind, setKind] = useState<Kind>("shipped");
  const [bodyError, setBodyError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const parsed = postBuildLogSchema.safeParse({
      chapterId,
      kind,
      body: String(data.get("body") ?? ""),
    });
    if (!parsed.success) {
      const bodyIssue = parsed.error.issues.find((i) => i.path[0] === "body");
      setBodyError(bodyIssue?.message ?? null);
      setError(bodyIssue ? null : (parsed.error.issues[0]?.message ?? null));
      return;
    }

    setBodyError(null);
    setError(null);
    setPending(true);
    try {
      const result = await postBuildLog(parsed.data);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
      onPosted();
    } catch {
      setError(
        "The request could not be completed. Refresh the page before trying again."
      );
    } finally {
      setPending(false);
    }
  }

  const prompt = PROMPTS[kind];

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The build log was not posted</AlertTitle>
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

      <div className="flex flex-col gap-3">
        <p className="text-body font-semibold text-ink">What kind of post?</p>
        <SegmentedControl
          ariaLabel="What kind of post"
          value={kind}
          onValueChange={(next) => setKind(next as Kind)}
          options={BUILD_LOG_KINDS.map((value) => ({
            value,
            label: BUILD_LOG_KIND_LABELS[value],
          }))}
        />
      </div>

      <FormField
        id="body"
        label={prompt.label}
        hint={prompt.hint}
        error={bodyError ?? undefined}
      >
        <Textarea
          id="body"
          name="body"
          disabled={pending}
          aria-invalid={Boolean(bodyError)}
          className="focus-visible:outline-solid"
        />
      </FormField>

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
          {pending ? "Posting" : "Post"}
        </Button>
      </div>
    </form>
  );
}

export function PostBuildLogDialog({ chapters }: { chapters: Chapter[] }) {
  return (
    <FormDialog
      triggerLabel="Post a build log"
      title="Post a build log"
      description="Shipped, learned or stuck. A line or two is enough."
    >
      {(close) => (
        <PostBuildLogForm
          chapters={chapters}
          onCancel={close}
          onPosted={close}
        />
      )}
    </FormDialog>
  );
}
