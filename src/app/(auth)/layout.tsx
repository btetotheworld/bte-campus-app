import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BteLogo } from "@/components/bte/logo";
import startupSession from "../../../public/images/auth/startup-session.jpg";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen">
      <section className="relative hidden w-1/3 shrink-0 overflow-hidden bg-navy lg:flex">
        <Image
          src={startupSession}
          alt="People seated in a circle of chairs, talking, at a breakout session at BTE Lagos 2026"
          fill
          priority
          placeholder="blur"
          sizes="33vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute size-full bg-navy/70" />
        <div className="relative flex flex-1 flex-col justify-between p-8 lg:p-12">
          <Link href="/sign-in" className="inline-flex">
            <BteLogo variant="white" />
          </Link>
          <p className="meta-label text-white">BTE Lagos 2026</p>
        </div>
      </section>
      <section className="flex flex-1 flex-col justify-center px-4 py-16 md:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-prose">
          <div className="mb-8 lg:hidden">
            <Link href="/sign-in" className="inline-flex">
              <BteLogo variant="navy" />
            </Link>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
