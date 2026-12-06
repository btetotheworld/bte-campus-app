"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { scoreApplication } from "@/lib/actions/application-scores";
import {
  RUBRIC,
  RUBRIC_MAX,
  SCORE_DECISIONS,
  weightedTotal,
  type RubricKey,
} from "@/lib/schemas/application-scores";
import { FormField } from "@/components/bte/form-field";
import { FormDialog } from "@/components/bte/form-dialog";
import { SegmentedControl } from "@/components/bte/segmented-control";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DECISION_LABELS } from "../application-data";

export type ExistingScore = Record<RubricKey, number> & {
  red_flags: string | null;
  decision: string | null;
};

const POINTS = ["0", "1", "2", "3"].map((value) => ({ value, label: value }));

function ScoreForm({
  applicationId,
  existing,
  onCancel,
  onSaved,
}: {
  applicationId: string;
  existing: ExistingScore | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [scores, setScores] = useState<Partial<Record<RubricKey, number>>>(
    () =>
      existing
        ? Object.fromEntries(RUBRIC.map((d) => [d.key, existing[d.key]]))
        : {}
  );
  const [decision, setDecision] = useState(existing?.decision ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const total = weightedTotal(scores);
  const scored = RUBRIC.filter((d) => scores[d.key] !== undefined).length;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    const data = new FormData(event.currentTarget);
    try {
      const result = await scoreApplication({
        applicationId,
        ...scores,
        red_flags: String(data.get("red_flags") ?? ""),
        decision,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
      onSaved();
    } catch {
      setError(
        "The request could not be completed. Refresh the application before trying again."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The score was not saved</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
        <p className="text-sm text-ink-muted">
          {scored} of {RUBRIC.length} dimensions scored
        </p>
        <p className="text-h3 text-navy" aria-live="polite">
          {total} of {RUBRIC_MAX}
        </p>
      </div>

      <ul className="flex flex-col gap-4">
        {RUBRIC.map((dimension) => (
          <li
            key={dimension.key}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-body text-ink">
              {dimension.label}{" "}
              <span className="ml-2 text-sm text-ink-muted">
                weight {dimension.weight}
              </span>
            </span>
            <SegmentedControl
              ariaLabel={`${dimension.label} score`}
              value={
                scores[dimension.key] === undefined
                  ? ""
                  : String(scores[dimension.key])
              }
              onValueChange={(value) =>
                setScores((current) => ({
                  ...current,
                  [dimension.key]: Number(value),
                }))
              }
              options={POINTS}
            />
          </li>
        ))}
      </ul>

      <FormField
        id="red_flags"
        label="Red flags"
        hint="Optional. Leave blank if there are none."
      >
        <Textarea
          id="red_flags"
          name="red_flags"
          defaultValue={existing?.red_flags ?? ""}
          disabled={pending}
          className="focus-visible:outline-solid"
        />
      </FormField>

      <FormField id="decision" label="Decision">
        <Select value={decision} onValueChange={setDecision} disabled={pending}>
          <SelectTrigger
            id="decision"
            className="w-full focus-visible:outline-solid"
          >
            <SelectValue placeholder="Choose a decision" />
          </SelectTrigger>
          <SelectContent>
            {SCORE_DECISIONS.map((value) => (
              <SelectItem key={value} value={value}>
                {DECISION_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
          {pending ? "Saving score" : "Save score"}
        </Button>
      </div>
    </form>
  );
}

export function ScoreApplicationDialog({
  applicationId,
  existing,
}: {
  applicationId: string;
  existing: ExistingScore | null;
}) {
  return (
    <FormDialog
      triggerLabel={existing ? "Update your score" : "Score this application"}
      title={existing ? "Update your score" : "Score this application"}
      description="Score each dimension from 0 to 3. The weighted total updates as you go. Applicants never see scores."
    >
      {(close) => (
        <ScoreForm
          applicationId={applicationId}
          existing={existing}
          onCancel={close}
          onSaved={close}
        />
      )}
    </FormDialog>
  );
}
