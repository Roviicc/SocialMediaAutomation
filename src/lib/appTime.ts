import "server-only";
import { optionalEnv } from "./env";
import { DEFAULT_TIME_ZONE, isValidTimeZone } from "./tz";

// The owner's time zone (APP_TIMEZONE), used for "today", the calendar and the planner
export function appTimeZone(): string {
  const tz = optionalEnv("APP_TIMEZONE", DEFAULT_TIME_ZONE);
  return isValidTimeZone(tz) ? tz : DEFAULT_TIME_ZONE;
}
