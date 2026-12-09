import type { ReactNode } from "react";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { BteLogo } from "@/components/bte/logo";
import { PlatformNav } from "@/app/(platform)/platform-nav";
import { SignOutButton } from "@/app/(platform)/sign-out-button";
import {
  DASHBOARD_PATH,
  PATHNAME_HEADER,
  signInHref,
} from "@/lib/auth/sign-in-path";
import {
  APP_SESSION_COOKIE,
  readApplicationSession,
} from "@/lib/auth/session-service";
import { visibleNavItems } from "@/lib/auth/nav-access";
import { getSessionAccess } from "@/lib/auth/permissions";
import { getSessionPerson } from "@/lib/auth/session";

export default async function PlatformLayout({
  children,
}: {
  children: ReactNode;
}) {
  const person = await getSessionPerson();
  if (!person) {
    const headerStore = await headers();
    const cookieStore = await cookies();
    const bteSession = await readApplicationSession(
      cookieStore.get(APP_SESSION_COOKIE)?.value
    );
    // A BTE ID sign-in with no person record behind it is a different problem
    const reason = bteSession ? "&reason=unlinked" : "";
    redirect(`${signInHref(headerStore.get(PATHNAME_HEADER) ?? "/")}${reason}`);
  }

  const items = visibleNavItems(await getSessionAccess(person.id));

  return (
    <div className="flex min-h-screen flex-col md:h-screen md:flex-row md:overflow-hidden">
      <aside className="flex shrink-0 flex-col gap-8 border-b border-border bg-surface px-4 py-6 md:w-1/5 md:overflow-y-auto md:border-r md:border-b-0 md:py-8">
        <Link href={DASHBOARD_PATH} className="inline-flex">
          <BteLogo variant="navy" />
        </Link>
        <PlatformNav items={items} />
        <div className="mt-auto flex flex-col items-start gap-3 text-sm text-ink-muted">
          <p>{person.full_name}</p>
          <SignOutButton />
        </div>
      </aside>
      {/* Desktop: the sidebar stays put and only this pane scrolls. */}
      <main className="flex-1 overflow-x-hidden md:overflow-y-auto">
        <div className="mx-auto max-w-content px-4 py-8 md:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
