import { z } from "zod";

// Eligibility, required fields at submit and the open window are enforced by
// the database (migration 0011). These schemas only shape and bound input.

const campusName = z
  .string()
  .trim()
  .min(2, "Enter the name of your campus")
  .max(160, "Enter a campus name with 160 characters or fewer");

const campusCity = z
  .string()
  .trim()
  .min(2, "Enter the city your campus is in")
  .max(80, "Enter a city with 80 characters or fewer");

export const startCampusApplicationSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name")
      .max(120, "Enter a name with 120 characters or fewer"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Enter a valid email address")
      .max(254, "Enter an email address with 254 characters or fewer"),
    campusName,
    campusCity,
  })
  .strict();

export type StartCampusApplicationInput = z.infer<
  typeof startCampusApplicationSchema
>;

/** Empty text means "not answered yet", so a draft can be saved part done */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `Keep ${label} to ${max} characters or fewer`)
    .transform((value) => (value === "" ? null : value));

const optionalYear = (label: string) =>
  z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^\d{4}$/.test(value),
      `Enter ${label} as a four digit year`
    )
    .transform((value) => (value === "" ? null : Number(value)));

export const campusApplicationDraftSchema = z
  .object({
    applicationId: z.uuid(),
    submit: z.boolean(),
    campusName,
    campusCity,
    leadGraduationYear: optionalYear("your graduation year"),
    assistantName: optionalText(120, "your assistant's name"),
    assistantEmail: z
      .string()
      .trim()
      .toLowerCase()
      .refine(
        (value) => value === "" || z.email().safeParse(value).success,
        "Enter a valid email address for your assistant"
      )
      .transform((value) => (value === "" ? null : value)),
    assistantGraduationYear: optionalYear("your assistant's graduation year"),
    trackRecord: optionalText(2000, "what you have built or led"),
    videoUrl: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^https:\/\/\S+$/.test(value),
        "Enter a video link that starts with https://"
      )
      .transform((value) => (value === "" ? null : value)),
    answerProblem: optionalText(2000, "this answer"),
    answerFaithMethod: optionalText(2000, "this answer"),
    answerFailure: optionalText(2000, "this answer"),
    availabilityNote: optionalText(1000, "your availability"),
  })
  .strict();

export type CampusApplicationDraftInput = z.input<
  typeof campusApplicationDraftSchema
>;
