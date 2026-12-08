import { DASHBOARD_PATH } from "@/lib/auth/sign-in-path";

/** @info - Keeps a post-sign-in destination on this site */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value) return DASHBOARD_PATH;
  // A leading // or a backslash is read as another host by browsers
  if (!value.startsWith("/") || value.startsWith("//")) return DASHBOARD_PATH;
  if (value.includes("\\")) return DASHBOARD_PATH;
  return value;
}
