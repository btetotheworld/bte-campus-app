import { connection } from "next/server";
import type { Database } from "@/lib/db/types";
import { createPublicClient } from "@/lib/supabase/public";

export type PublicCampus = Pick<
  Database["public"]["Tables"]["institutions"]["Row"],
  "id" | "name" | "city"
>;

/** @info - Narrows campuses to those whose name or city contains the query */
export function filterCampuses(
  campuses: PublicCampus[],
  query: string
): PublicCampus[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return campuses;
  return campuses.filter((campus) => {
    const name = campus.name.toLocaleLowerCase();
    const city = (campus.city ?? "").toLocaleLowerCase();
    return name.includes(needle) || city.includes(needle);
  });
}

/** @info - Reads the institutions that have an active chapter, as a visitor */
export async function loadPublicCampuses(): Promise<PublicCampus[]> {
  // Read at request time so the list is never frozen at build time.
  await connection();
  // This client has no viewer cookies, so it always reads as a visitor.
  // Migration 0010 limits visitors to institutions with an active chapter
  // whose department is not archived, and to their id, name and city.
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("institutions")
    .select("id, name, city")
    .order("name")
    .order("id");
  if (error) {
    throw new Error("The campus list could not be loaded.");
  }
  return data ?? [];
}
