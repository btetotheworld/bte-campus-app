import type { ReactNode } from "react";
import Link from "next/link";
import { BteLogo } from "@/components/bte/logo";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-bg">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-content items-center justify-between gap-6 p-4 md:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex shrink-0 focus-visible:outline-solid"
          >
            <BteLogo variant="navy" />
          </Link>
          <nav aria-label="Public" className="flex items-center gap-4 sm:gap-6">
            <Link
              href="/campuses"
              className="inline-flex min-h-(--control-height-touch) items-center whitespace-nowrap text-navy underline focus-visible:outline-solid"
            >
              Find your campus
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex min-h-(--control-height-touch) items-center whitespace-nowrap text-navy underline focus-visible:outline-solid"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-content px-4 py-8 md:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
