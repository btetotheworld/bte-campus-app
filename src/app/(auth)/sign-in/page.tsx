import type { Metadata } from "next";
import { SignInPanel } from "@/app/(auth)/sign-in/sign-in-panel";
import { DASHBOARD_PATH } from "@/lib/auth/sign-in-path";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const params = await searchParams;
  const nextPath =
    typeof params.next === "string" && params.next.startsWith("/")
      ? params.next
      : DASHBOARD_PATH;

  return (
    <>
      <h1 className="mb-2 text-h1">Sign in</h1>
      <p className="mb-8 text-body text-ink-secondary">
        Use your BTE ID to sign in. BTE ID emails you a code.
      </p>
      <SignInPanel nextPath={nextPath} reason={params.reason} />
    </>
  );
}
