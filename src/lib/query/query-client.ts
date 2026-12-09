import {
  QueryClient,
  defaultShouldDehydrateQuery,
  isServer,
} from "@tanstack/react-query";

/** How long fetched data counts as fresh before a background refetch */
export const DEFAULT_STALE_TIME = 60 * 1000;

/** @info - One QueryClient with the app's defaults. Use getQueryClient, not this */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Above zero, so data prefetched on the server is not refetched the
        // moment the page hydrates.
        staleTime: DEFAULT_STALE_TIME,
        retry: 1,
      },
      mutations: {
        // A write is never repeated behind the user's back.
        retry: 0,
      },
      dehydrate: {
        // Also send queries still in flight, so a server prefetch that has
        // not finished streams to the client instead of being dropped.
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * @info - The QueryClient for this context. On the server, a new one per
 * call, so no request ever sees another person's data. In the browser, one
 * for the whole session, so the cache survives navigation.
 */
export function getQueryClient(): QueryClient {
  if (isServer) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
