"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { endMembership } from "@/lib/actions/memberships";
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
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onConfirm() {
    setError(null);
    setPending(true);
    try {
      const result = await endMembership({ membershipId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError(
        "The request could not be completed. Refresh the page before trying again."
      );
    } finally {
      setPending(false);
    }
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
          setError(null);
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
