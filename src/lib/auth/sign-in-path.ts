export const PATHNAME_HEADER = "x-pathname";

/** @info - Where a signed-in person lands; / is the public home page */
export const DASHBOARD_PATH = "/dashboard";

export function signInHref(pathname: string): string {
  const next =
    pathname.startsWith("/") && !pathname.startsWith("//")
      ? pathname
      : DASHBOARD_PATH;
  return `/sign-in?next=${encodeURIComponent(next)}`;
}
