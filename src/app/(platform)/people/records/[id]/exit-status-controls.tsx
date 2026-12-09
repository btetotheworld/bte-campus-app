"use client";

import { useState } from "react";
import { setPersonExitStatus } from "@/lib/actions/person-status";
import { queryKeys } from "@/lib/query/keys";
import {
  mutationErrorMessage,
  useActionMutation,
} from "@/lib/query/use-action-mutation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ExitStatus = "hidden" | "inactive";

const COPY: Record<
  ExitStatus,
  { trigger: string; title: string; confirm: string; pending: string }
> = {
  hidden: {
    trigger: "Hide person",
    title: "Hide this person",
    confirm: "Hide person",
    pending: "Hiding person",
  },
  inactive: {
    trigger: "Make inactive",
    title: "Make this person inactive",
    confirm: "Make inactive",
    pending: "Making inactive",
  },
};

export function ExitStatusControls({
  personId,
  personName,
  currentStatus,
}: {
  personId: string;
  personName: string;
  currentStatus: "pending" | "verified" | "hidden";
}) {
  const [target, setTarget] = useState<ExitStatus | null>(null);
  const setStatus = useActionMutation(setPersonExitStatus, {
    invalidates: [queryKeys.people.all],
    onSuccess: () => setTarget(null),
  });
  const error = mutationErrorMessage(setStatus.error);
  const pending = setStatus.isPending;

  function open(status: ExitStatus) {
    setStatus.reset();
    setTarget(status);
  }

  function onConfirm() {
    if (!target) return;
    setStatus.mutate({ personId, status: target });
  }

  const copy = target ? COPY[target] : null;

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {currentStatus === "verified" ? (
          <Button
            type="button"
            variant="secondary"
            size="touch"
            className="focus-visible:outline-solid"
            onClick={() => open("hidden")}
          >
            {COPY.hidden.trigger}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="destructive"
          size="touch"
          className="focus-visible:outline-solid"
          onClick={() => open("inactive")}
        >
          {COPY.inactive.trigger}
        </Button>
      </div>
      <Dialog
        open={target !== null}
        onOpenChange={(value) => {
          if (!pending && !value) setTarget(null);
        }}
      >
        <DialogContent showCloseButton={false}>
          {copy ? (
            <>
              <DialogHeader>
                <DialogTitle>{copy.title}</DialogTitle>
                <DialogDescription>
                  {target === "hidden"
                    ? `${personName} will no longer appear in member listings. Their permissions and sign-in do not change. The platform cannot undo this yet.`
                    : `${personName} will be signed out and will not be able to sign in again. Their record and history are kept. The platform cannot undo this yet.`}
                </DialogDescription>
              </DialogHeader>
              {error ? (
                <p role="alert" className="text-sm text-danger">
                  {error}
                </p>
              ) : null}
              <DialogFooter>
                <Button
                  type="button"
                  variant="secondary"
                  size="touch"
                  className="focus-visible:outline-solid"
                  disabled={pending}
                  onClick={() => setTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant={target === "inactive" ? "destructive" : "primary"}
                  size="touch"
                  className="focus-visible:outline-solid"
                  loading={pending}
                  onClick={onConfirm}
                >
                  {pending ? copy.pending : copy.confirm}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
