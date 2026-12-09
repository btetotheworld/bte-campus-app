import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Chapter names, keyed by chapter id. A chapter is a department, so its
 * name lives on the department row.
 */
export async function loadChapterNames(
  supabase: Supabase,
  chapterIds: string[]
): Promise<Map<string, string>> {
  const ids = [...new Set(chapterIds)];
  if (!ids.length) return new Map();

  const { data: chapters, error } = await supabase
    .from("campus_chapters")
    .select("id, department_id")
    .in("id", ids);
  if (error) throw new Error("Chapter names could not be loaded.");

  const departmentIds = (chapters ?? []).map((c) => c.department_id);
  const { data: departments, error: departmentsError } = departmentIds.length
    ? await supabase
        .from("departments")
        .select("id, name")
        .in("id", departmentIds)
    : { data: [], error: null };
  if (departmentsError) throw new Error("Chapter names could not be loaded.");

  const departmentName = new Map(
    (departments ?? []).map((d) => [d.id, d.name])
  );
  return new Map(
    (chapters ?? []).map((c) => [
      c.id,
      departmentName.get(c.department_id) ?? "Unnamed chapter",
    ])
  );
}
