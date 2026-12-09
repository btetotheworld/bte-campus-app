/** @info - Keeps a post-sign-in destination on this site */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value) return "/";
  // A leading // or a backslash is read as another host by browsers
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("\\")) return "/";
  return value;
}
