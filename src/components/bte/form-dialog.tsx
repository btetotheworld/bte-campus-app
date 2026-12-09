"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * The one shape for every create and edit flow: a button that opens a
 * modal holding the form. The form is unmounted on close, so each opening
 * starts clean. `children` receives `close` for Cancel and for success.
 */
export function FormDialog({
  triggerLabel,
  triggerVariant = "primary",
  title,
  description,
  children,
}: {
  triggerLabel: string;
  triggerVariant?: "primary" | "secondary";
  title: string;
  description?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button
        type="button"
        variant={triggerVariant}
        size="touch"
        className="focus-visible:outline-solid"
        onClick={() => setOpen(true)}
      >
        {triggerLabel}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-h-screen overflow-y-auto md:max-w-2xl"
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : null}
          </DialogHeader>
          {open ? children(close) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
