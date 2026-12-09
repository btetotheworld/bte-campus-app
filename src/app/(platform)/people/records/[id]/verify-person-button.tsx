"use client";

import { useState } from "react";
import { verifyPerson } from "@/lib/actions/people";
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

export function VerifyPersonButton({
  personId,
  personName,
}: {
  personId: string;
  personName: string;
}) {
  const [open, setOpen] = useState(false);
  const verify = useActionMutation(verifyPerson, {
    invalidates: [queryKeys.people.all],
    onSuccess: () => setOpen(false),
  });
  const error = mutationErrorMessage(verify.error);
  const pending = verify.isPending;

  function onConfirm() {
    verify.mutate({ personId });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        size="touch"
        className="focus-visible:outline-solid"
        onClick={() => setOpen(true)}
      >
        Verify person
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={true}>
          <DialogHeader>
            <DialogTitle>Verify this person</DialogTitle>
            <DialogDescription>
              This marks {personName} as verified immediately. Team people
              receive the Called badge. Permissions do not change.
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
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" loading={pending} onClick={onConfirm}>
              Verify person
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
