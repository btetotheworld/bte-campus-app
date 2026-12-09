import Link from "next/link";
import { DataTable } from "@/components/bte/data-table";
import { EmptyState } from "@/components/bte/empty-state";
import { Doodle } from "@/components/bte/doodle";
import { PageHeader } from "@/components/bte/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { filterCampuses, loadPublicCampuses } from "./campus-data";

export const metadata = { title: "Find your campus" };

export default async function CampusFinderPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const campuses = await loadPublicCampuses();
  const matches = filterCampuses(campuses, query);

  return (
    <>
      <PageHeader
        title="Find your campus"
        description="These campuses have an active BTE Campus chapter."
        crumbs={[{ href: "/", label: "BTE Campus" }]}
        action={<Doodle name="pin" className="hidden size-16 md:block" />}
      />

      <form
        action="/campuses"
        method="get"
        role="search"
        className="mb-8 flex max-w-prose flex-col gap-2"
      >
        <Label htmlFor="campus-search">Campus or city</Label>
        <div className="flex gap-2">
          <Input
            id="campus-search"
            name="q"
            type="search"
            defaultValue={query}
            autoComplete="off"
          />
          <Button type="submit" className="focus-visible:outline-solid">
            Search
          </Button>
        </div>
      </form>

      <DataTable
        caption="Campuses with an active BTE Campus chapter"
        state={matches.length ? "populated" : "empty"}
        rows={matches}
        getRowKey={(campus) => campus.id}
        empty={
          <EmptyState
            message={
              campuses.length === 0
                ? "No campus has an active BTE Campus chapter yet."
                : `No active chapter matches "${query}". If your campus is not listed, it does not have a chapter yet.`
            }
            action={
              <Link
                href={
                  query
                    ? `/apply?campus=${encodeURIComponent(query)}`
                    : "/apply"
                }
                className="text-navy underline focus-visible:outline-solid"
              >
                Apply to start a chapter
              </Link>
            }
          />
        }
        columns={[
          { key: "campus", header: "Campus", cell: (campus) => campus.name },
          {
            key: "city",
            header: "City",
            cell: (campus) => campus.city ?? "Not recorded",
          },
        ]}
      />

      {matches.length ? (
        <p className="mt-8 max-w-prose text-body text-ink">
          Campus not listed?{" "}
          <Link
            href="/apply"
            className="text-navy underline focus-visible:outline-solid"
          >
            Apply to start a chapter
          </Link>
        </p>
      ) : null}
    </>
  );
}
