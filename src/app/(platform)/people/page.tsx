import type { Metadata } from "next";
import Link from "next/link";
import { StatTile } from "@/components/bte/stat-tile";
import { buttonVariants } from "@/components/ui/button";

import { PageHeader } from "@/components/bte/page-header";
import { ModuleGate } from "@/app/(platform)/module-gate";
import { canAccess } from "@/lib/auth/nav-access";
import { loadPlatformAccess } from "@/lib/auth/permissions";
import { loadAutoVerifyStatus } from "@/lib/people/auto-verify-status";

export const metadata: Metadata = { title: "People" };

export default async function PeoplePage() {
  const access = await loadPlatformAccess();

  const autoVerify = canAccess(access, "people", "read")
    ? await loadAutoVerifyStatus()
    : null;

  const canRead = canAccess(access, "people", "read");

  return (
    <ModuleGate access={access} module="people" operation="read" title="People">
      <PageHeader
        title="People"
        description="View person records and manage access."
        action={
          <div className="flex flex-wrap gap-3">
            {canRead ? (
              <Link
                href="/people/records"
                className={buttonVariants({
                  variant: "primary",
                  size: "touch",
                  className: "focus-visible:outline-solid",
                })}
              >
                View person records
              </Link>
            ) : null}
            {canAccess(access, "join_apps", "read") ? (
              <Link
                href="/people/applications"
                className={buttonVariants({
                  variant: "secondary",
                  size: "touch",
                  className: "focus-visible:outline-solid",
                })}
              >
                Review join applications
              </Link>
            ) : null}
            {access.isFounder ? (
              <Link
                href="/people/roles"
                className={buttonVariants({
                  variant: "secondary",
                  size: "touch",
                  className: "focus-visible:outline-solid",
                })}
              >
                Grant a platform role
              </Link>
            ) : null}
          </div>
        }
      />

      {autoVerify ? (
        <section aria-labelledby="auto-verify" className="mb-12">
          <h2 id="auto-verify" className="mb-2 text-h2">
            Auto-verify
          </h2>
          <p className="mb-6 max-w-prose text-body text-ink-secondary">
            Pending team volunteers are verified automatically after 90 days.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <StatTile
              label="Ready to verify"
              value={String(autoVerify.readyCount)}
              hint="Past the 90-day clock. Verified on the next job run."
            />
            <StatTile
              label="Inside the 90-day clock"
              value={String(autoVerify.waitingCount)}
              hint="Still pending. Nothing to do yet."
            />
          </div>
        </section>
      ) : null}
    </ModuleGate>
  );
}
