import { z } from "zod";
import { personRecordIdSchema } from "@/lib/schemas/edit-person-record";

/**
 * Exit states, journey P13. docs/RBAC.md section 2.
 *
 * - `hidden` removes someone from member listings. Permissions unchanged.
 * - `inactive` means they have left. It ends their sign-in and every
 *   policy stops matching for them. The record is kept.
 *
 * Neither is reversible from the platform yet: no document specifies a
 * route back, so none is offered.
 */
export const EXIT_STATUSES = ["hidden", "inactive"] as const;

export const setPersonExitStatusSchema = z.strictObject({
  personId: personRecordIdSchema,
  status: z.enum(EXIT_STATUSES, { error: "Choose hidden or inactive." }),
});

export type SetPersonExitStatusInput = z.infer<
  typeof setPersonExitStatusSchema
>;
