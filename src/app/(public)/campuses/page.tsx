import Link from "next/link";
import { PublicHero } from "@/components/bte/public-hero";
import { Doodle } from "@/components/bte/doodle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { filterCampuses, loadPublicCampuses } from "./campus-data";

export const metadata = { title: "Find your campus" };

// Public surface, D-006. Photo: BTE Lagos 2026, from the BTE website's set.

export default async function CampusFinderPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const campuses = await loadPublicCampuses();
  const matches = filterCampuses(campuses, query);
  const applyHref = query
    ? `/apply?campus=${encodeURIComponent(query)}`
    : "/apply";

  return (
    <>
      <PublicHero
        labelledBy="finder-title"
        photo={{
          src: "/images/campus/front-rows.jpg",
          alt: "Guests in the front rows at BTE Lagos 2026",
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
          id="finder-title"
          className="text-display font-semibold text-balance text-white"
        >
          Find your campus
        </h1>
        <p className="max-w-prose text-body-lg text-white/80">
          Every campus listed here has an active BTE Campus chapter, hosted by a
          partner fellowship.
        </p>
        <form
          action="/campuses"
          method="get"
          role="search"
          className="flex flex-col gap-2"
        >
          <label htmlFor="campus-search" className="text-body text-white">
            Campus or city
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="campus-search"
              name="q"
              type="search"
              defaultValue={query}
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
              Search
            </button>
          </div>
        </form>
      </PublicHero>

      <section aria-labelledby="results" className="mb-16">
        <h2 id="results" className="mb-4 text-h2 text-ink">
          {query
            ? `${matches.length} ${matches.length === 1 ? "campus matches" : "campuses match"} "${query}"`
            : `${campuses.length} ${campuses.length === 1 ? "campus has" : "campuses have"} a chapter`}
        </h2>

        {matches.length ? (
          <ul className="flex flex-col">
            {matches.map((campus) => (
              <li
                key={campus.id}
                className="flex flex-col gap-1 border-t border-border py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <span className="text-h1 font-semibold text-navy">
                  {campus.name}
                </span>
                <span className="shrink-0 text-body text-ink-secondary">
                  {campus.city ?? "City not recorded"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="max-w-prose border-t border-border pt-6 text-body-lg text-ink-secondary">
            {campuses.length === 0
              ? "No campus has an active BTE Campus chapter yet."
              : `No active chapter matches "${query}". If your campus is not listed, it does not have a chapter yet.`}
          </p>
        )}
      </section>

      <section
        aria-labelledby="not-listed"
        className="relative flex flex-col items-start gap-6 overflow-hidden rounded-public bg-ember p-8 md:p-12"
      >
        <h2 id="not-listed" className="text-h1 text-ink">
          Campus not listed?
        </h2>
        <p className="max-w-prose text-body-lg text-ink">
          Apply to start a chapter. You apply as the lead, and can name an
          assistant lead from your campus.
        </p>
        <Link
          href={applyHref}
          className={cn(
            buttonVariants({ size: "touch" }),
            "rounded-public px-6 text-body focus-visible:outline-solid"
          )}
        >
          Apply to start a chapter
        </Link>
        <Doodle
          name="plane"
          className="absolute right-12 bottom-8 hidden size-20 text-ink md:block"
        />
      </section>
    </>
  );
}
