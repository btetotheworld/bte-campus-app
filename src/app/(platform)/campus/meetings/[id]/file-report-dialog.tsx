"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { fileMeetingReport } from "@/lib/actions/meeting-reports";
import {
  fileMeetingReportSchema,
  SHIFT_DELIVERY,
} from "@/lib/schemas/meeting-reports";
import { FormDialog } from "@/components/bte/form-dialog";
import { FormField } from "@/components/bte/form-field";
import { SegmentedControl } from "@/components/bte/segmented-control";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const SHIFT_LABELS: Record<(typeof SHIFT_DELIVERY)[number], string> = {
  full: "Full",
  shortened: "Shortened",
  missed: "Missed",
};

type Field =
  | "attendance_total"
  | "first_timers"
  | "practitioner_block"
  | "demonstrators"
  | "blocked"
  | "submissions_noted"
  | "shift_ran"
  | "shift_reason";

const TEXT_FIELDS = [
  {
    name: "practitioner_block",
    label: "Practitioner block",
    hint: "What the practitioner covered.",
  },
  {
    name: "demonstrators",
    label: "Demonstrators",
    hint: "Who showed something they built. Nobody is a fine answer.",
  },
  {
    name: "blocked",
    label: "Blocked",
    hint: "Who is stuck and on what. Nobody is a fine answer.",
  },
  {
    name: "submissions_noted",
    label: "Submissions noted",
    hint: "Any work mentioned for submission. None is a fine answer.",
  },
] as const;

function FileReportForm({
  meetingId,
  onCancel,
  onFiled,
}: {
  meetingId: string;
  onCancel: () => void;
  onFiled: () => void;
}) {
  const router = useRouter();
  const [shift, setShift] = useState<string>("full");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const number = (name: string) => {
      const value = String(data.get(name) ?? "").trim();
      return value === "" ? Number.NaN : Number(value);
    };
    const input = {
      meetingId,
      attendance_total: number("attendance_total"),
      first_timers: number("first_timers"),
      practitioner_block: String(data.get("practitioner_block") ?? ""),
      demonstrators: String(data.get("demonstrators") ?? ""),
      blocked: String(data.get("blocked") ?? ""),
      submissions_noted: String(data.get("submissions_noted") ?? ""),
      shift_ran: shift,
      shift_reason: String(data.get("shift_reason") ?? ""),
      shift_feedback: String(data.get("shift_feedback") ?? ""),
      coordinator_flags: String(data.get("coordinator_flags") ?? ""),
    };

    const parsed = fileMeetingReportSchema.safeParse(input);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as Field;
        next[field] ??= issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setError(null);
    setPending(true);
    try {
      const result = await fileMeetingReport(parsed.data);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
      onFiled();
    } catch {
      setError(
        "The request could not be completed. Refresh the meeting before trying again."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The report was not filed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <FormField
          id="attendance_total"
          label="Attendance"
          error={errors.attendance_total}
        >
          <Input
            id="attendance_total"
            name="attendance_total"
            type="number"
            min={0}
            inputMode="numeric"
            disabled={pending}
            aria-invalid={Boolean(errors.attendance_total)}
            className="focus-visible:outline-solid"
          />
        </FormField>
        <FormField
          id="first_timers"
          label="First timers"
          hint="Of those, how many came for the first time."
          error={errors.first_timers}
        >
          <Input
            id="first_timers"
            name="first_timers"
            type="number"
            min={0}
            inputMode="numeric"
            disabled={pending}
            aria-invalid={Boolean(errors.first_timers)}
            className="focus-visible:outline-solid"
          />
        </FormField>
      </div>

      {TEXT_FIELDS.map((field) => (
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

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <p className="text-body font-semibold text-ink">
          Did the Shift run in full?
        </p>
        <SegmentedControl
          ariaLabel="Did the Shift run in full"
          value={shift}
          onValueChange={setShift}
          options={SHIFT_DELIVERY.map((value) => ({
            value,
            label: SHIFT_LABELS[value],
          }))}
        />
      </div>

      {shift !== "full" ? (
        <FormField
          id="shift_reason"
          label="What got in the way?"
          hint="This happens. Knowing why helps fix the session for every chapter."
          error={errors.shift_reason}
        >
          <Textarea
            id="shift_reason"
            name="shift_reason"
            disabled={pending}
            aria-invalid={Boolean(errors.shift_reason)}
            className="focus-visible:outline-solid"
          />
        </FormField>
      ) : null}

      <FormField
        id="shift_feedback"
        label="How did the Shift land?"
        hint="Optional."
      >
        <Textarea
          id="shift_feedback"
          name="shift_feedback"
          disabled={pending}
          className="focus-visible:outline-solid"
        />
      </FormField>

      <FormField
        id="coordinator_flags"
        label="Anything the coordinator should know?"
        hint="Optional. Leaving this blank is a normal answer."
      >
        <Textarea
          id="coordinator_flags"
          name="coordinator_flags"
          disabled={pending}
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
          {pending ? "Filing report" : "File report"}
        </Button>
      </div>
    </form>
  );
}

export function FileReportDialog({ meetingId }: { meetingId: string }) {
  return (
    <FormDialog
      triggerLabel="File the report"
      title="File the meeting report"
      description="Five fields, the Shift, and an optional note for the coordinator. It should take under three minutes."
    >
      {(close) => (
        <FileReportForm
          meetingId={meetingId}
          onCancel={close}
          onFiled={close}
        />
      )}
    </FormDialog>
  );
}
