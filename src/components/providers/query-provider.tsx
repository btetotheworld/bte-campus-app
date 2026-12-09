"use client";

import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query/query-client";

/** @info - Gives every client component the app's TanStack Query cache */
export function QueryProvider({ children }: { children: ReactNode }) {
  // Not useState: with Suspense, React may throw away a client created
  // during a render that suspends. getQueryClient keeps one per browser.
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
