import { type NextRequest } from "next/server";
import { gate } from "@/lib/auth/gate";

export async function proxy(request: NextRequest) {
  return gate(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
