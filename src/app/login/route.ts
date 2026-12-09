import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  // The app signs people in at /sign-in, but /login is what people type
  const url = new URL("/sign-in", request.nextUrl.origin);
  const next = request.nextUrl.searchParams.get("next");
  if (next) url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}
