import { z } from "zod";

const calendarDate = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, `Enter ${label} as a date`);

/** A cohort's application window. The database also refuses a backwards one */
export const updateCohortWindowSchema = z
  .object({
    cohortId: z.uuid(),
    opensOn: calendarDate("the opening date"),
    closesOn: calendarDate("the closing date"),
  })
  .strict()
  .refine((value) => value.closesOn >= value.opensOn, {
    path: ["closesOn"],
    message: "Applications must close on or after the day they open",
  });

export type UpdateCohortWindowInput = z.infer<typeof updateCohortWindowSchema>;
