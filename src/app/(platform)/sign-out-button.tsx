"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

export function SignOutButton() {
  return (
    <Dialog>
      {/* Signing out is a POST, kept outside the dialog so it survives the portal */}
      <form id="sign-out-form" action="/auth/sign-out" method="post" />
      <DialogTrigger asChild>
        <Button
          variant="secondary"
          size="touch"
          className="focus-visible:outline-solid"
        >
          Sign out
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogTitle>Sign out?</DialogTitle>
        <DialogDescription>
          You will be signed out of this app. BTE ID will ask for a new code
          next time you sign in.
        </DialogDescription>
        <DialogFooter>
          <DialogClose asChild>
            <Button
              variant="secondary"
              size="touch"
              className="focus-visible:outline-solid"
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="sign-out-form"
            size="touch"
            className="focus-visible:outline-solid"
          >
            Confirm sign out
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
