"use client";

import { useRouter } from "next/navigation";
import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import type { ActionResult } from "@/lib/actions/result";

/** A server action refused the write and said why, in words for the user */
export class ActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ActionError";
  }
}

const UNREACHABLE =
  "The request could not be completed. Refresh the page before trying again.";

/**
 * @info - The message to show for a failed mutation: the action's own words
 * when it refused, otherwise the caller's line for a request that never
 * completed (or a general one).
 */
export function mutationErrorMessage(
  error: unknown,
  unreachable: string = UNREACHABLE
): string | null {
  if (!error) return null;
  return error instanceof ActionError ? error.message : unreachable;
}

type Options<TInput, TOutput> = {
  /** Query keys whose cached data this write makes stale */
  invalidates?: readonly QueryKey[];
  /**
   * Re-render the server components on this route after success. On by
   * default, because most pages read their data on the server.
   */
  refresh?: boolean;
  onSuccess?: (data: TOutput, input: TInput) => void;
};

/**
 * @info - Runs a server action through TanStack Query.
 *
 * Server actions return ActionResult instead of throwing. This turns
 * { ok: false } into an ActionError, so isPending, error and reset work as
 * TanStack Query intends, then invalidates the given keys and refreshes the
 * route on success. Every client-side write goes through this hook.
 */
export function useActionMutation<TInput, TOutput>(
  action: (input: TInput) => Promise<ActionResult<TOutput>>,
  { invalidates = [], refresh = true, onSuccess }: Options<TInput, TOutput> = {}
) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: TInput) => {
      const result = await action(input);
      if (!result.ok) throw new ActionError(result.error);
      return result.data;
    },
    onSuccess: async (data, input) => {
      await Promise.all(
        invalidates.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        )
      );
      if (refresh) router.refresh();
      onSuccess?.(data, input);
    },
  });
}
