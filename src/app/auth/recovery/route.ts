import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  // Password reset is retired, so a stale reset link lands on BTE ID sign-in
  return NextResponse.redirect(new URL("/sign-in", request.nextUrl.origin));
}
