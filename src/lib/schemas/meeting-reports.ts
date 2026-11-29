import { z } from "zod";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const SHIFT_DELIVERY = ["full", "shortened", "missed"] as const;

const count = (message: string) =>
  z.number({ error: message }).int(message).min(0, message);

const required = (message: string) => z.string().trim().min(1, message);

const optional = z
  .string()
  .trim()
  .transform((value) => value || null)
  .nullable();

/**
 * The meeting report: the five fields, the Shift confirmation and the
 * coordinator flags box. Mirrors the constraints on meeting_reports in
 * 0001_init.sql. The flags box is optional and blank is a normal answer.
 */
export const fileMeetingReportSchema = z
  .strictObject({
    meetingId: z.string().regex(UUID, "Choose a meeting and try again."),
    attendance_total: count("Enter how many people attended."),
    first_timers: count("Enter how many were there for the first time."),
    practitioner_block: required("Say what the practitioner block covered."),
    demonstrators: required("Say who demonstrated, or that nobody did."),
    blocked: required("Say who is blocked, or that nobody is."),
    submissions_noted: required(
      "Say what submissions were mentioned, or that there were none."
    ),
    shift_ran: z.enum(SHIFT_DELIVERY, {
      error: "Say whether the Shift ran in full.",
    }),
    shift_reason: optional,
    shift_feedback: optional,
    coordinator_flags: optional,
  })
  .refine((report) => report.first_timers <= report.attendance_total, {
    path: ["first_timers"],
    message: "First timers cannot be more than the total attendance.",
  })
  .refine((report) => report.shift_ran === "full" || report.shift_reason, {
    path: ["shift_reason"],
    message: "Tell us what happened with the Shift this time.",
  });

export type FileMeetingReportInput = z.infer<typeof fileMeetingReportSchema>;
