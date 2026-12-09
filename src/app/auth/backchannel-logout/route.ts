import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  // BTE ID sends the browser here after it ends its own session
  return NextResponse.redirect(new URL("/sign-in", request.nextUrl.origin));
}
