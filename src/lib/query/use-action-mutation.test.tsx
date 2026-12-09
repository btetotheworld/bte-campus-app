import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  ActionError,
  mutationErrorMessage,
  useActionMutation,
} from "@/lib/query/use-action-mutation";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn() }),
}));

function setup<TInput, TOutput>(
  action: (
    input: TInput
  ) => Promise<{ ok: true; data: TOutput } | { ok: false; error: string }>,
  options?: Parameters<typeof useActionMutation<TInput, TOutput>>[1]
) {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useActionMutation(action, options), {
    wrapper,
  });
  return { ...hook, invalidate };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useActionMutation", () => {
  it("returns the action's data, invalidates keys and refreshes the route", async () => {
    const onSuccess = vi.fn();
    const action = vi.fn(async () => ({
      ok: true as const,
      data: { id: "x" },
    }));
    const { result, invalidate } = setup(action, {
      invalidates: [["people"]],
      onSuccess,
    });

    await act(() => result.current.mutateAsync({ id: "input" }));

    expect(action).toHaveBeenCalledWith({ id: "input" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["people"] });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith({ id: "x" }, { id: "input" });
  });

  it("can skip the route refresh", async () => {
    const action = vi.fn(async () => ({ ok: true as const, data: null }));
    const { result } = setup(action, { refresh: false });
    await act(() => result.current.mutateAsync(undefined));
    expect(refresh).not.toHaveBeenCalled();
  });

  it("turns a refused action into an ActionError with its own words", async () => {
    const action = vi.fn(async () => ({
      ok: false as const,
      error: "Applications are closed.",
    }));
    const { result } = setup(action);

    act(() => result.current.mutate(undefined));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ActionError);
    expect(mutationErrorMessage(result.current.error)).toBe(
      "Applications are closed."
    );
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("mutationErrorMessage", () => {
  it("is null with no error", () => {
    expect(mutationErrorMessage(null)).toBeNull();
  });

  it("uses the caller's line when the request never completed", () => {
    expect(mutationErrorMessage(new Error("offline"), "Try again.")).toBe(
      "Try again."
    );
  });
});
