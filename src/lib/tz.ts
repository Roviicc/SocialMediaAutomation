// Time zone and calendar-date helpers. Safe on the server and in the browser.
// Calendar dates are "YYYY-MM-DD" strings ("day keys"), so date math never
// depends on the time zone of the machine running the code.

export const DEFAULT_TIME_ZONE = "Asia/Manila";

// Offered in the schedule form's time zone picker (the app's zone is always added).
export const COMMON_TIME_ZONES = [
  "Asia/Manila",
  "Asia/Riyadh",
  "Asia/Dubai",
  "Asia/Qatar",
  "Asia/Kuwait",
  "Asia/Singapore",
  "Asia/Hong_Kong",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "UTC",
];

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const partsCache = new Map<string, Intl.DateTimeFormat>();
function partsFormat(tz: string) {
  let f = partsCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsCache.set(tz, f);
  }
  return f;
}

function wallClock(ms: number, tz: string) {
  const p: Record<string, number> = {};
  for (const part of partsFormat(tz).formatToParts(new Date(ms))) {
    if (part.type !== "literal") p[part.type] = Number(part.value);
  }
  return p as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

// Minutes the zone is ahead of UTC at the given instant
function offsetMinutes(ms: number, tz: string): number {
  const w = wallClock(ms, tz);
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);
}

const pad = (n: number) => String(n).padStart(2, "0");

// "YYYY-MM-DD" of an instant in a zone
export function dayKeyIn(instant: string | number | Date, tz: string): string {
  const w = wallClock(new Date(instant).getTime(), tz);
  return `${w.year}-${pad(w.month)}-${pad(w.day)}`;
}

// { date: "YYYY-MM-DD", time: "HH:mm" } of an instant in a zone
export function wallTimeIn(instant: string | number | Date, tz: string): { date: string; time: string } {
  const w = wallClock(new Date(instant).getTime(), tz);
  return { date: `${w.year}-${pad(w.month)}-${pad(w.day)}`, time: `${pad(w.hour)}:${pad(w.minute)}` };
}

// The instant (ISO string) of a wall-clock date and time in a zone, or null if invalid
export function zonedToIso(date: string, time: string, tz: string): string | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!d || !t) return null;
  const guess = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]);
  let ms = guess - offsetMinutes(guess, tz) * 60000;
  // Re-check once in case the offset differs at the corrected instant (daylight saving)
  ms = guess - offsetMinutes(ms, tz) * 60000;
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

// "GMT+8", "GMT", "GMT-4"
export function offsetLabel(tz: string, at: number = Date.now()): string {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" })
    .formatToParts(new Date(at))
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? tz;
}

// ---------- Day keys ----------

export function keyToUtcMs(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function utcMsToKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function addDays(key: string, days: number): string {
  return utcMsToKey(keyToUtcMs(key) + days * 86400000);
}

// Same day of month in another month, clamped to that month's length
export function addMonths(key: string, months: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return utcMsToKey(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last)));
}

// 0 = Sunday
export function weekdayOf(key: string): number {
  return new Date(keyToUtcMs(key)).getUTCDay();
}

const keyFormat = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts });
const FMT = {
  long: keyFormat({ weekday: "short", day: "numeric", month: "short", year: "numeric" }),
  short: keyFormat({ weekday: "short", day: "numeric", month: "short" }),
  full: keyFormat({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  month: keyFormat({ month: "long", year: "numeric" }),
};

// "Fri, 18 Dec 2026" / "Fri 18 Dec" / "Friday 18 December 2026" / "December 2026"
export function formatDayKey(key: string, style: keyof typeof FMT): string {
  const text = FMT[style].format(new Date(keyToUtcMs(key)));
  return style === "short" ? text.replace(",", "") : text;
}
