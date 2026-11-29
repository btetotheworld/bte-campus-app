import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";

export type JoinDepartment = { id: string; name: string };

// z.guid, not z.uuid: seed and existing ids are not strict RFC 4122 values.
const departmentIdSchema = z.guid();

// Reads as a visitor, so migration 0009 only returns departments that are
// published and not archived. Anything else comes back as null and the
// visitor sees the general application instead.
export async function loadJoinDepartment(
  id: string | undefined
): Promise<JoinDepartment | null> {
  if (!id || !departmentIdSchema.safeParse(id).success) return null;
  const { data, error } = await createPublicClient()
    .from("departments")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("The department could not be loaded.");
  return data;
}
