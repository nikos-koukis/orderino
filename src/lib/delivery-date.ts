/** Every date in the app is a delivery day in Greece, wherever the server runs. */
const TIME_ZONE = "Europe/Athens";
const LOCALE = "el-GR";
// Postgres has no year 0000
const ISO_DATE = /^(?!0000)\d{4}-\d{2}-\d{2}$/;

const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// Calendar days have no time zone, so they are handled and printed as UTC midnights
const longDateFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});
const fullDateFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const shortDateFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "numeric",
});

interface LocalClock {
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  time: string;
}

function toLocalClock(instant: Date): LocalClock {
  const parts = new Map(clockFormat.formatToParts(instant).map((part) => [part.type, part.value]));
  return {
    date: `${parts.get("year")}-${parts.get("month")}-${parts.get("day")}`,
    time: `${parts.get("hour")}:${parts.get("minute")}`,
  };
}

function toUtcMidnight(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function addDays(date: string, days: number): string {
  const result = toUtcMidnight(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** True only for a real calendar day in YYYY-MM-DD form (rejects 2026-02-30). */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = toUtcMidnight(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

/** A date from the page address, or null when it is missing or not a real day. */
export function readIsoDate(value: string | string[] | undefined): string | null {
  return typeof value === "string" && isIsoDate(value) ? value : null;
}

export function getToday(now: Date): string {
  return toLocalClock(now).date;
}

export function getTomorrow(now: Date): string {
  return addDays(getToday(now), 1);
}

export function isPastCutoff(now: Date, cutoffTime: string): boolean {
  // Both are zero-padded HH:MM, so string order is time order
  return toLocalClock(now).time >= cutoffTime;
}

/**
 * The day an order placed right now is delivered: tomorrow, or the day after once the cutoff has passed.
 * @example getDeliveryDate(new Date("2026-12-29T21:30:00Z"), "23:00") // "2026-12-31" (23:30 in Athens)
 */
export function getDeliveryDate(now: Date, cutoffTime: string): string {
  return addDays(getToday(now), isPastCutoff(now, cutoffTime) ? 2 : 1);
}

/** Example: "Πέμπτη 31 Δεκεμβρίου" */
export function formatLongDate(date: string): string {
  return longDateFormat.format(toUtcMidnight(date)).replace(",", "");
}

/** Example: "Πέμπτη 31 Δεκεμβρίου 2026" */
export function formatFullDate(date: string): string {
  return fullDateFormat.format(toUtcMidnight(date)).replace(",", "");
}

/** Example: "Πέμ 31/12" */
export function formatShortDate(date: string): string {
  return shortDateFormat.format(toUtcMidnight(date)).replace(",", "");
}

/** Example: "Τρί 29/12, 22:14" */
export function formatTimestamp(instant: Date): string {
  const { date, time } = toLocalClock(instant);
  return `${formatShortDate(date)}, ${time}`;
}

/** The last moment an order for this delivery day can change, e.g. "Τετ 30/12, 23:00". */
export function formatDeadline(deliveryDate: string, cutoffTime: string): string {
  return `${formatShortDate(addDays(deliveryDate, -1))}, ${cutoffTime}`;
}
