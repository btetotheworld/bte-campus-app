import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const REASON_COPY: Record<string, string> = {
  inactive: "This account is inactive. Ask a coordinator if that is a mistake.",
  unlinked: "This login is not linked to a person record.",
  bte: "Signing in with BTE ID did not finish. Try again.",
  "sign-out-failed": "Sign out did not finish. Try again.",
};

export function SignInPanel({
  nextPath,
  reason,
}: {
  nextPath: string;
  reason?: string;
}) {
  const message = reason ? (REASON_COPY[reason] ?? null) : null;

  return (
    <div className="flex flex-col gap-6">
      {message ? (
        <Alert variant="destructive">
          <AlertTitle>You are not signed in</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}

      <Link
        href={`/auth/start?next=${encodeURIComponent(nextPath)}`}
        className={cn(buttonVariants({ size: "lg" }), "w-full")}
      >
        Continue with BTE ID
      </Link>
    </div>
  );
}
