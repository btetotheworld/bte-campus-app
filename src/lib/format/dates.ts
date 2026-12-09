// Dates are stored UTC and rendered in West Africa Time (AGENTS.md section 5).

const WAT = "Africa/Lagos";
const DAY_MS = 24 * 60 * 60 * 1000;

/** A timestamp, shown as WAT with its zone named. */
export function formatWatDateTime(iso: string): string {
  return (
    new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: WAT,
    }).format(new Date(iso)) + " WAT"
  );
}

/**
 * A calendar date column (`date` in Postgres, YYYY-MM-DD). It has no time,
 * so it is shown exactly as written rather than shifted into a zone.
 */
export function formatCalendarDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

/** Today's calendar date in WAT, as YYYY-MM-DD. */
export function watToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: WAT }).format(now);
}

/**
 * Whole days from today (WAT) until a calendar date. Zero is today,
 * negative is past.
 */
export function daysUntil(value: string, now: Date = new Date()): number {
  const today = Date.parse(`${watToday(now)}T00:00:00Z`);
  const target = Date.parse(`${value}T00:00:00Z`);
  return Math.round((target - today) / DAY_MS);
}
