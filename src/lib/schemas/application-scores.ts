import { z } from "zod";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The Review Rubric's seven weighted dimensions, each scored 0 to 3.
 * Weights match the generated `weighted_total` column in 0001_init.sql.
 * If one changes, both change.
 */
export const RUBRIC = [
  { key: "score_groundwork", label: "Groundwork", weight: 3 },
  { key: "score_track_record", label: "Track record", weight: 2 },
  { key: "score_written", label: "Written answers", weight: 2 },
  { key: "score_video", label: "Video", weight: 2 },
  { key: "score_pair", label: "The pair", weight: 2 },
  { key: "score_availability", label: "Availability", weight: 1 },
  { key: "score_technical", label: "Technical", weight: 1 },
] as const;

export type RubricKey = (typeof RUBRIC)[number]["key"];

export const RUBRIC_MAX = RUBRIC.reduce((sum, d) => sum + d.weight * 3, 0);

export function weightedTotal(
  scores: Partial<Record<RubricKey, number | null>>
): number {
  return RUBRIC.reduce(
    (sum, dimension) => sum + (scores[dimension.key] ?? 0) * dimension.weight,
    0
  );
}

// The decision values already recorded in seed data. The Review Rubric's
// decision bands are not in this repository, so no band is computed here.
export const SCORE_DECISIONS = ["offer", "hold", "decline"] as const;

const dimension = z
  .number({ error: "Score every dimension from 0 to 3." })
  .int("Score every dimension from 0 to 3.")
  .min(0, "Score every dimension from 0 to 3.")
  .max(3, "Score every dimension from 0 to 3.");

export const scoreApplicationSchema = z.strictObject({
  applicationId: z.string().regex(UUID, "Choose an application and try again."),
  score_groundwork: dimension,
  score_track_record: dimension,
  score_written: dimension,
  score_video: dimension,
  score_pair: dimension,
  score_availability: dimension,
  score_technical: dimension,
  red_flags: z
    .string()
    .trim()
    .transform((value) => value || null)
    .nullable(),
  decision: z.enum(SCORE_DECISIONS, { error: "Choose a decision." }),
});

export type ScoreApplicationInput = z.infer<typeof scoreApplicationSchema>;
