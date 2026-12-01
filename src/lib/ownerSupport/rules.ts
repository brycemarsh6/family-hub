// The pure rules of the read-only support door (owner console PR A). No
// database, no env read and no Next imports, so it is testable alone
// (rules.test.ts). The key check, the rate counter and the loaders live in
// src/lib/ownerSupport/door.ts.

import { calendarDateInZone, formatCalendarDate } from "../householdDate";

/** The shortest key the door accepts. */
export const SUPPORT_KEY_MIN_LENGTH = 32;
/** At most this many requests that passed the key check, per rolling window. */
export const RATE_LIMIT_MAX = 30;
export const RATE_LIMIT_WINDOW_MS = 60 * 1000;

/** The key as configured: trimmed, or null when unset or too short (the door does not exist). */
export function usableSupportKey(raw: string | undefined): string | null {
  const key = raw?.trim() ?? "";
  return key.length >= SUPPORT_KEY_MIN_LENGTH ? key : null;
}

/**
 * True when RATE_LIMIT_MAX or more stamps fall inside the window ending at `now`.
 * A stamp exactly one window old no longer counts.
 */
export function rateLimited(stamps: readonly number[], now: number): boolean {
  return pruneStamps(stamps, now).length >= RATE_LIMIT_MAX;
}

/** The stamps that still count at `now`. */
export function pruneStamps(stamps: readonly number[], now: number): number[] {
  return stamps.filter((stamp) => now - stamp < RATE_LIMIT_WINDOW_MS && stamp <= now);
}

/**
 * The refusal order, as a status: 404 when this is the owner's copy or there is
 * no usable key (the door does not exist), 401 for a missing or wrong key,
 * 429 when over the limit, else null (go on). Each step is decided before the next.
 */
export function refusalStatus(input: {
  ownerCopy: boolean;
  keyUsable: boolean;
  keyMatches: boolean;
  limited: boolean;
}): 404 | 401 | 429 | null {
  if (input.ownerCopy || !input.keyUsable) return 404;
  if (!input.keyMatches) return 401;
  if (input.limited) return 429;
  return null;
}

/** A day as "YYYY-MM-DD" in the household zone, never a time. Null for no instant. */
export function dayInZone(instant: Date | null, timeZone: string): string | null {
  if (!instant) return null;
  return formatCalendarDate(calendarDateInZone(instant, timeZone));
}
