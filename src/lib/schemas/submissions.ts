import { z } from "zod";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const optional = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null)
    .nullable();

/**
 * Submitting work. Who submitted it, when, and its status are set by the
 * server and the database, never the form. There is no field for
 * publication, ranking, badges or investors (DATA_MODEL.md submissions).
 */
export const submitWorkSchema = z.strictObject({
  chapterId: z.string().regex(UUID, "Choose your chapter and try again."),
  title: z
    .string()
    .trim()
    .min(1, "Give your work a title.")
    .max(200, "Keep the title under 200 characters."),
  description: z
    .string()
    .trim()
    .min(1, "Say what you built and who it is for.")
    .max(5000, "Keep the description under 5,000 characters."),
  links: optional(2000, "Keep the links under 2,000 characters."),
  media_urls: optional(2000, "Keep the media links under 2,000 characters."),
  unfinished: optional(2000, "Keep this under 2,000 characters."),
});

export type SubmitWorkInput = z.infer<typeof submitWorkSchema>;
