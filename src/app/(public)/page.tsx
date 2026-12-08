import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Doodle, type DoodleName } from "@/components/bte/doodle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "BTE Campus",
  description:
    "Student chapters on Nigerian campuses, hosted by partner fellowships.",
};

// Every claim here is sourced. Chapters, hosts and the path from student to
// builder: the BTE website's approved Campus copy. Four meeting dates in week
// one: journey C20. Build logs: C25. Who runs a chapter: docs/JOURNEYS.md
// section 2. Do not add a promise the platform does not keep (AGENTS.md 6).
// Doodles follow the draft rules in docs/design/handoff/D-006.
const HOW_IT_WORKS: readonly {
  title: string;
  body: string;
  doodle: DoodleName;
}[] = [
  {
    title: "Hosted by a fellowship",
    body: "Each chapter is hosted by a partner fellowship on its campus.",
    doodle: "pin",
  },
  {
    title: "Four meetings a term",
    body: "The chapter lead publishes all four meeting dates in the first week of term, so members can plan around them.",
    doodle: "calendar",
  },
  {
    title: "Build logs",
    body: "Members post build logs: what they shipped, what they learned, or where they are stuck.",
    doodle: "notebook",
  },
];

export default function PublicHomePage() {
  return (
    <>
      <section className="mb-16 grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
        <div className="flex flex-col items-start gap-6">
          <p className="meta-label text-ink-muted">Believers Tech Expo</p>
          <h1 className="text-display font-semibold text-navy">BTE Campus</h1>
          <p className="max-w-prose text-body-lg text-ink">
            Student chapters on Nigerian campuses, hosted by partner
            fellowships. A path from student to builder.
          </p>
          <Link
            href="/campuses"
            className={cn(
              buttonVariants({ size: "touch" }),
              "focus-visible:outline-solid"
            )}
          >
            Find your campus
          </Link>
        </div>
        <div className="relative p-6">
          <Image
            src="/images/campus/main-hall.jpg"
            width={1800}
            height={1200}
            alt="Students and guests seated in the main hall at BTE Lagos 2026, facing the stage"
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="h-auto w-full rounded"
          />
          <Doodle name="spark" className="absolute top-1 left-1 size-12" />
          <Doodle name="code" className="absolute top-1 right-1 size-16" />
          <Doodle name="plane" className="absolute bottom-1 left-8 size-16" />
          <Doodle name="spark" className="absolute right-12 bottom-1 size-8" />
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="mb-16">
        <div className="mb-8 flex items-center gap-4">
          <h2 id="how-it-works" className="text-h2 text-ink">
            How a chapter works
          </h2>
          <Doodle name="squiggle" className="size-12" />
        </div>
        <ul className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <li
              key={item.title}
              className="flex flex-col gap-4 rounded bg-surface p-6"
            >
              <Doodle name={item.doodle} className="size-12" />
              <h3 className="text-h3 font-semibold text-ink">{item.title}</h3>
              <p className="text-body text-ink-secondary">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="who-runs"
        className="mb-16 flex flex-col items-start gap-6 md:flex-row md:items-center"
      >
        <Doodle name="pair" className="size-20" />
        <div className="max-w-prose">
          <h2 id="who-runs" className="mb-4 text-h2 text-ink">
            Who runs a chapter
          </h2>
          <p className="text-body text-ink-secondary">
            Two students run each chapter together: a campus lead and an
            assistant lead. BTE&apos;s program coordinator supports every
            chapter.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="your-campus"
        className="relative overflow-hidden rounded bg-navy p-8 md:p-12"
      >
        <div className="relative flex max-w-prose flex-col items-start gap-6">
          <h2 id="your-campus" className="text-h2 text-white">
            Is there a chapter at your campus?
          </h2>
          <p className="text-body text-white">
            See which campuses have an active BTE Campus chapter.
          </p>
          <Link
            href="/campuses"
            className={cn(
              buttonVariants({ variant: "secondary", size: "touch" }),
              "focus-visible:outline-solid"
            )}
          >
            See the campuses
          </Link>
        </div>
        <Doodle
          name="pin"
          className="absolute right-8 bottom-8 hidden size-20 text-white md:block"
        />
        <Doodle
          name="spark"
          className="absolute top-8 right-24 hidden size-8 md:block"
        />
      </section>
    </>
  );
}
