import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Doodle, type DoodleName } from "@/components/bte/doodle";
import { PublicHero } from "@/components/bte/public-hero";
import { buttonVariants } from "@/components/ui/button";
import { formatCalendarDate } from "@/lib/format/dates";
import { cn } from "@/lib/utils";
import {
  loadApplicationWindow,
  type ApplicationWindow,
} from "./apply/apply-data";
import { loadPublicCampuses, type PublicCampus } from "./campuses/campus-data";

export const metadata: Metadata = {
  title: "BTE Campus",
  description:
    "Student chapters on Nigerian campuses, hosted by partner fellowships.",
};

// Every claim here is sourced. Chapters, hosts and the path from student to
// builder: the BTE website's approved Campus copy. Four meeting dates in week
// one: journey C20. Build logs: C25. Who runs a chapter: docs/JOURNEYS.md
// section 2. Do not add a promise the platform does not keep (AGENTS.md 6).
// Layout and public-only tokens follow docs/design/handoff/D-006.
// Photos: BTE Lagos 2026, from the BTE website's photo set.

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

/** How many campuses the hero list shows before linking to the finder */
const HERO_CAMPUSES = 5;
/** Fewer on a phone, so the search and the rest of the page stay close */
const PHONE_CAMPUSES = 4;

const linkOnNavy =
  "text-white underline underline-offset-4 focus-visible:outline-solid focus-visible:outline-white";

function CampusSearch() {
  return (
    <form
      action="/campuses"
      method="get"
      role="search"
      className="flex flex-col gap-2"
    >
      <label htmlFor="hero-campus-search" className="text-body text-white">
        Your campus or city
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="hero-campus-search"
          name="q"
          type="search"
          autoComplete="off"
          className="h-(--control-height-touch) w-full rounded-public border border-white bg-white px-4 text-body text-ink outline-none placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        />
        <button
          type="submit"
          className={cn(
            buttonVariants({ variant: "secondary", size: "touch" }),
            "rounded-public border-white px-6 text-body text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
          )}
        >
          Find your campus
        </button>
      </div>
    </form>
  );
}

function CampusList({ campuses }: { campuses: PublicCampus[] }) {
  const shown = campuses.slice(0, HERO_CAMPUSES);
  return (
    <section
      aria-labelledby="campus-list"
      className="flex flex-col gap-6 rounded-public bg-navy p-8 md:p-10"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="campus-list" className="text-h2 text-white">
          Campuses with a chapter
        </h2>
        <Doodle name="pin" className="size-12 text-white" />
      </div>

      {shown.length ? (
        <ul className="flex flex-col">
          {shown.map((campus, index) => (
            <li
              key={campus.id}
              className={cn(
                "border-t border-white/20",
                // Phones get a shorter list; the finder has the rest
                index >= PHONE_CAMPUSES && "hidden sm:block"
              )}
            >
              <Link
                href={`/campuses?q=${encodeURIComponent(campus.name)}`}
                className="group flex flex-col gap-1 py-3 focus-visible:outline-white focus-visible:outline-solid sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <span className="text-h2 font-semibold text-white group-hover:underline group-hover:underline-offset-4">
                  {campus.name}
                </span>
                <span className="shrink-0 text-body text-white/80">
                  {campus.city ?? "City not recorded"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="max-w-prose border-t border-white/20 pt-6 text-body-lg text-white">
          No campus has an active chapter yet. Yours could be the first.
        </p>
      )}

      <div className="flex flex-col gap-3 border-t border-white/20 pt-6 sm:flex-row sm:justify-between">
        {campuses.length > PHONE_CAMPUSES ? (
          <Link href="/campuses" className={linkOnNavy}>
            See all {campuses.length} campuses
          </Link>
        ) : null}
        <p className="text-body text-white">
          Not listed?{" "}
          <Link href="/apply" className={linkOnNavy}>
            Apply to start a chapter
          </Link>
        </p>
      </div>
    </section>
  );
}

function windowSentence(applications: ApplicationWindow): string {
  if (applications.state === "open") {
    return `Applications for the ${applications.cohort.name} are open until ${formatCalendarDate(
      applications.cohort.applications_close_at ?? ""
    )}.`;
  }
  const next = applications.next;
  if (next?.applications_open_at && next.applications_close_at) {
    return `Applications for the ${next.name} open on ${formatCalendarDate(
      next.applications_open_at
    )} and close on ${formatCalendarDate(next.applications_close_at)}.`;
  }
  return "Applications are closed. Dates for the next cohort have not been announced yet.";
}

export default async function PublicHomePage() {
  const [campuses, applications] = await Promise.all([
    loadPublicCampuses(),
    loadApplicationWindow(),
  ]);

  return (
    <>
      <PublicHero
        labelledBy="home-title"
        tall
        photo={{
          src: "/images/campus/breakout-circle.jpg",
          alt: "Students and guests sitting in a circle of chairs for a breakout discussion at BTE Lagos 2026",
        }}
        aside={<CampusList campuses={campuses} />}
      >
        <h1
          id="home-title"
          className="text-display font-semibold text-balance text-white lg:text-hero"
        >
          A path from student to builder, on your campus.
        </h1>
        <p className="max-w-prose text-body-lg text-white/80">
          Student chapters on Nigerian campuses, hosted by partner fellowships.
        </p>
        <CampusSearch />
      </PublicHero>

      <section
        aria-labelledby="how-it-works"
        className="mb-24 grid grid-cols-1 items-center gap-12 lg:grid-cols-12"
      >
        <Image
          src="/images/campus/round-table.jpg"
          width={1800}
          height={1200}
          alt="Attendees sitting in a round-table discussion on the floor at BTE Lagos 2026"
          sizes="(min-width: 1024px) 42vw, 100vw"
          className="aspect-4/5 w-full rounded-public object-cover lg:col-span-5"
        />
        <div className="flex flex-col gap-8 lg:col-span-7">
          <h2 id="how-it-works" className="text-h1 text-navy">
            How a chapter works
          </h2>
          <ul className="flex flex-col">
            {HOW_IT_WORKS.map((item) => (
              <li
                key={item.title}
                className="flex gap-6 border-t border-border py-6"
              >
                <Doodle name={item.doodle} className="size-12 shrink-0" />
                <div className="flex max-w-prose flex-col gap-2">
                  <h3 className="text-h3 font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="text-body text-ink-secondary">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-labelledby="who-runs"
        className="mb-24 grid grid-cols-1 items-center gap-12 lg:grid-cols-12"
      >
        <div className="flex flex-col items-start gap-6 lg:order-2 lg:col-span-5 lg:col-start-8">
          <Doodle name="pair" className="size-20" />
          <h2 id="who-runs" className="text-h1 text-navy">
            Who runs a chapter
          </h2>
          <p className="max-w-prose text-body-lg text-ink">
            Two students run each chapter together: a campus lead and an
            assistant lead. BTE&apos;s program coordinator supports every
            chapter.
          </p>
        </div>
        <Image
          src="/images/campus/conversation.jpg"
          width={1800}
          height={1200}
          alt="Two attendees talking at BTE Lagos 2026"
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="aspect-3/2 w-full rounded-public object-cover lg:order-1 lg:col-span-7"
        />
      </section>

      <section
        aria-labelledby="start-one"
        className="relative overflow-hidden rounded-public bg-ember p-8 md:p-12"
      >
        <div className="relative flex max-w-prose flex-col items-start gap-6">
          <h2 id="start-one" className="text-h1 text-ink">
            No chapter at your campus yet?
          </h2>
          <p className="text-body-lg text-ink">
            {windowSentence(applications)}
          </p>
          <Link
            href="/apply"
            className={cn(
              buttonVariants({ size: "touch" }),
              "rounded-public px-6 text-body focus-visible:outline-solid"
            )}
          >
            How to start a chapter
          </Link>
        </div>
        <Doodle
          name="plane"
          className="absolute right-12 bottom-8 hidden size-20 text-ink md:block"
        />
      </section>
    </>
  );
}
