import { z } from "zod";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The three kinds of post, all level with each other (SLICE_BRIEFS.md members). */
export const BUILD_LOG_KINDS = ["shipped", "learned", "stuck"] as const;

/**
 * A build log post. Who posted it, when, and which term it counts toward
 * are set on the server, never taken from the form. Mirrors the
 * build_log_has_body constraint in 0001_init.sql.
 */
export const postBuildLogSchema = z.strictObject({
  chapterId: z.string().regex(UUID, "Choose your chapter and try again."),
  kind: z.enum(BUILD_LOG_KINDS, {
    error: "Choose shipped, learned or stuck.",
  }),
  body: z
    .string()
    .trim()
    .min(1, "Write a line or two about what happened.")
    .max(2000, "Keep the post under 2,000 characters."),
});

export type PostBuildLogInput = z.infer<typeof postBuildLogSchema>;
