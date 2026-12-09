"use client";

import { useState } from "react";
import { revokePlatformRole } from "@/lib/actions/platform-roles";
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

export function RevokeRoleButton({
  assignmentId,
  personId,
  actorPersonId,
  personName,
  roleLabel,
}: {
  assignmentId: string;
  personId: string;
  actorPersonId: string;
  personName: string;
  roleLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const revoke = useActionMutation(revokePlatformRole, {
    invalidates: [queryKeys.platformRoles.all],
    onSuccess: () => setOpen(false),
  });
  const error = mutationErrorMessage(revoke.error);
  const pending = revoke.isPending;

  if (personId === actorPersonId) {
    return <p className="text-sm text-ink-muted">This is your access</p>;
  }

  function onConfirm() {
    revoke.mutate({ assignmentId });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          revoke.reset();
          setOpen(true);
        }}
      >
        Revoke
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={true}>
          <DialogHeader>
            <DialogTitle>Revoke this role</DialogTitle>
            <DialogDescription>
              This removes {roleLabel.toLowerCase()} from {personName}. They
              lose that access immediately.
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
            <Button
              type="button"
              variant="destructive"
              loading={pending}
              onClick={onConfirm}
            >
              Revoke role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
