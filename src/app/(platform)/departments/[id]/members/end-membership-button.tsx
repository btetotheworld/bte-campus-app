"use client";

import { useState } from "react";
import { endMembership } from "@/lib/actions/memberships";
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

export function EndMembershipButton({
  membershipId,
  personName,
  roleLabel,
  departmentName,
}: {
  membershipId: string;
  personName: string;
  roleLabel: string;
  departmentName: string;
}) {
  const [open, setOpen] = useState(false);
  const end = useActionMutation(endMembership, {
    invalidates: [queryKeys.memberships.all],
    onSuccess: () => setOpen(false),
  });
  const error = mutationErrorMessage(end.error);
  const pending = end.isPending;

  function onConfirm() {
    end.mutate({ membershipId });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="touch"
        className="-ml-3 text-navy focus-visible:outline-solid"
        aria-label={`End ${personName}'s membership as ${roleLabel}`}
        onClick={() => {
          end.reset();
          setOpen(true);
        }}
      >
        End
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!pending) setOpen(value);
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>End this membership</DialogTitle>
            <DialogDescription>
              {personName} will no longer be {roleLabel.toLowerCase()} in{" "}
              {departmentName}. The membership stays in their history with today
              as its end date.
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
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="touch"
              className="focus-visible:outline-solid"
              loading={pending}
              onClick={onConfirm}
            >
              {pending ? "Ending membership" : "End membership"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
