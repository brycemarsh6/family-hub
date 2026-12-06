import { calendarDateInZone, calendarDaysBetween, type CalendarDate } from "@/lib/householdDate";
import { effectiveExpiry, expiresWithin, urgencyFor, type Urgency } from "@/lib/expiring";

// The one "what is expiring soon" list, for the Expiring page, the Assistant
// API's /inventory/expiring and the dashboard's Expiring widget. Days left are
// counted against a household CALENDAR DATE (never the server's clock, which
// is UTC on Vercel), by turning each expiry instant into a date in the
// household's zone. Pure: the caller passes the rows, today and the zone.

type ExpiringRow = {
  name: string;
  category: string;
  location: string;
  expiresAt: Date | null;
  restockedAt: Date;
};

export type ExpiringListEntry<T> = {
  row: T;
  /** The date shown (the real one, or the shelf-life guess). */
  date: Date;
  isEstimate: boolean;
  /** Whole household days from today to `date`; negative = overdue. */
  daysLeft: number;
  urgency: Urgency;
};

/**
 * The rows that expire within `withinDays` of `today` (already-expired ones
 * included), soonest first, ties by name. A row with no date and no estimate
 * never appears.
 */
export function buildExpiringList<T extends ExpiringRow>(
  rows: T[],
  today: CalendarDate,
  timeZone: string,
  withinDays: number,
): ExpiringListEntry<T>[] {
  const entries: ExpiringListEntry<T>[] = [];
  for (const row of rows) {
    const expiry = effectiveExpiry({
      name: row.name,
      // effectiveExpiry takes the vocabulary types; rows hold plain strings.
      category: row.category as Parameters<typeof effectiveExpiry>[0]["category"],
      location: row.location as Parameters<typeof effectiveExpiry>[0]["location"],
      expiresAt: row.expiresAt,
      restockedAt: row.restockedAt,
    });
    if (expiry === null) continue;
    const daysLeft = calendarDaysBetween(today, calendarDateInZone(expiry.date, timeZone));
    if (!expiresWithin(daysLeft, withinDays)) continue;
    entries.push({ row, date: expiry.date, isEstimate: expiry.isEstimate, daysLeft, urgency: urgencyFor(daysLeft) });
  }
  return entries.sort((a, b) => a.daysLeft - b.daysLeft || a.row.name.localeCompare(b.row.name));
}
