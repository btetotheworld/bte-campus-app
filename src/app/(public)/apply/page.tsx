import Link from "next/link";
import { PublicHero } from "@/components/bte/public-hero";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Doodle } from "@/components/bte/doodle";
import { getBTESession } from "@/lib/auth/bte-session";
import { signInHref } from "@/lib/auth/sign-in-path";
import { formatCalendarDate } from "@/lib/format/dates";
import { cn } from "@/lib/utils";
import {
  cohortEndYear,
  loadApplicationWindow,
  type PublicCohort,
} from "./apply-data";
import { StartApplicationForm } from "./start-application-form";

export const metadata = { title: "Apply to start a chapter" };

function param(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim().slice(0, 160) : "";
}

function Eligibility({ cohort }: { cohort: PublicCohort }) {
  const end = cohortEndYear(cohort.academic_year);
  return (
    <section aria-labelledby="who-can-apply" className="flex flex-col gap-4">
      <h2 id="who-can-apply" className="text-h3 text-navy">
        Who can apply
      </h2>
      <ul className="flex max-w-prose list-disc flex-col gap-2 pl-6 text-body text-ink">
        <li>You study at a campus that does not have a chapter yet.</li>
        {end ? (
          <>
            <li>
              You graduate in {end} or later, so you can lead for the whole{" "}
              {cohort.academic_year} academic year.
            </li>
            <li>
              If you name an assistant lead, they graduate in {end + 1} or
              later, in a different year from you.
            </li>
          </>
        ) : null}
        <li>You sign in with BTE ID to start and save your application.</li>
      </ul>
    </section>
  );
}

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{
    campus?: string | string[];
    city?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const campus = param(query.campus);
  const city = param(query.city);
  const [applications, session] = await Promise.all([
    loadApplicationWindow(),
    getBTESession(),
  ]);

  const returnTo = `/apply?${new URLSearchParams(
    Object.entries({ campus, city }).filter(([, value]) => value)
  ).toString()}`.replace(/\?$/, "");

  return (
    <>
      <PublicHero
        labelledBy="apply-title"
        photo={{
          src: "/images/campus/main-hall.jpg",
          alt: "Students and guests seated in the main hall at BTE Lagos 2026, facing the stage",
        }}
      >
        <nav aria-label="Breadcrumb">
          <Link
            href="/"
            className="text-body text-white underline underline-offset-4 focus-visible:outline-white focus-visible:outline-solid"
          >
            BTE Campus
          </Link>
        </nav>
        <h1
          id="apply-title"
          className="text-display font-semibold text-balance text-white"
        >
          Apply to start a chapter
        </h1>
        <p className="max-w-prose text-body-lg text-white/80">
          For a student who wants to lead BTE Campus at a campus that does not
          have a chapter yet.
        </p>
        <Doodle
          name="plane"
          className="absolute right-8 bottom-8 hidden size-16 text-white md:block"
        />
      </PublicHero>

      <div className="flex flex-col gap-12">
        <p className="max-w-prose text-body text-ink">
          If your campus already has a chapter,{" "}
          <Link
            href="/campuses"
            className="text-navy underline focus-visible:outline-solid"
          >
            find it on the campus list
          </Link>{" "}
          instead.
        </p>

        {applications.state === "closed" ? (
          <Alert className="max-w-prose">
            <AlertTitle>Applications are closed</AlertTitle>
            <AlertDescription>
              {applications.next &&
              applications.next.applications_open_at &&
              applications.next.applications_close_at
                ? `Applications for the ${applications.next.name} open on ${formatCalendarDate(
                    applications.next.applications_open_at
                  )} and close on ${formatCalendarDate(
                    applications.next.applications_close_at
                  )}.`
                : "Dates for the next cohort have not been announced yet."}
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <Alert className="max-w-prose">
              <AlertTitle>Applications are open</AlertTitle>
              <AlertDescription>
                {`Applications for the ${applications.cohort.name} close on ${formatCalendarDate(
                  applications.cohort.applications_close_at ?? ""
                )}. You can save a draft and come back to it before then.`}
              </AlertDescription>
            </Alert>

            <Eligibility cohort={applications.cohort} />

            {session ? (
              <section aria-labelledby="start" className="flex flex-col gap-6">
                <h2 id="start" className="text-h3 text-navy">
                  Start your application
                </h2>
                <StartApplicationForm
                  defaults={{
                    fullName: session.name ?? "",
                    email: session.email ?? "",
                    campusName: campus,
                    campusCity: city,
                  }}
                />
              </section>
            ) : (
              <section
                aria-labelledby="start"
                className="flex max-w-prose flex-col items-start gap-4"
              >
                <h2 id="start" className="text-h3 text-navy">
                  Start your application
                </h2>
                <p className="text-body text-ink">
                  Sign in with BTE ID to start. Your draft is saved to your BTE
                  ID account.
                </p>
                <Link
                  href={signInHref(returnTo)}
                  className={cn(
                    buttonVariants({ size: "touch" }),
                    "focus-visible:outline-solid"
                  )}
                >
                  Sign in with BTE ID to apply
                </Link>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
