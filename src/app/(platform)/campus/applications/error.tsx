"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function ApplicationsError({ reset }: { reset: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <Alert variant="destructive">
        <AlertTitle>Applications could not be loaded</AlertTitle>
        <AlertDescription>
          Try again. If the problem continues, tell the program coordinator.
        </AlertDescription>
      </Alert>
      <Button
        onClick={reset}
        size="touch"
        className="focus-visible:outline-solid"
      >
        Try again
      </Button>
    </div>
  );
}
