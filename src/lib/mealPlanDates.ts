// Calendar-safe date helpers for the Meal Plan feature.
//
// Two rules, and breaking either one produces a real, silent, hard-to-catch
// bug — not a hypothetical one:
//
// 1. NEVER do date math with milliseconds (`+ 7 * 24 * 3600 * 1000` etc).
//    A week is 167 or 169 hours, not always 168, across a daylight-saving
//    change — US clocks fall back Nov 1, 2026, squarely inside this
//    feature's first months. Every function here moves calendar
//    components (year/month/day) instead, the same discipline the
//    leftovers days-good picker already established for `expiresAt`.
//
// 2. NEVER decide "what day is today" or "which Sunday or Monday is this" on the
//    server. This project's dev machine runs America/Denver (Mountain);
//    Vercel's production runtime runs UTC. Mountain is *behind* UTC, so a
//    Date built from calendar components on a UTC server represents an
//    instant that reads back as the PREVIOUS calendar day once a Mountain
//    browser interprets it locally — a real off-by-one-day bug, not a
//    theoretical one. Calendar-meaningful dates (a new plan's `weekStart`,
//    "today" for highlighting) must always be constructed in the browser,
//    from the device's own clock. The server's job is limited to storing
//    and adding day-offsets to whatever Date the browser already decided
//    on — never reconstructing one from scratch. These helpers are safe to
//    call from either side (they're pure arithmetic on whatever Date
//    they're given), but the *decision* of which real-world day a Date
//    represents belongs to client code only.

import type { CalendarDate } from "./householdDate";

/** The local calendar day a browser `Date` falls on. */
export function localCalendarDate(date: Date): CalendarDate {
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

/** Local midnight of a calendar day: the shape a stored week's `weekStart` has in the browser. */
export function localMidnight(date: CalendarDate): Date {
  return new Date(date.year, date.month - 1, date.day);
}

/** Midnight, local time, on the same calendar day as `date`. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Adds `days` calendar days to `date`. Safe across a DST change because it
 * moves the day-of-month, never the clock — the day this lands on always
 * has a real midnight, even on the two days a year that don't have exactly
 * 24 hours. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Midnight, local time, on the Sunday of the week containing `date`. */
export function sundayOf(date: Date): Date {
  return addDays(startOfDay(date), -date.getDay());
}

/** Midnight, local time, on the Monday of the week containing `date`: the week the Meal Plan page shows (a Sunday belongs to the week before it). */
export function mondayOf(date: Date): Date {
  return addDays(startOfDay(date), -((date.getDay() + 6) % 7));
}

/** True when `a` and `b` fall on the same calendar day. */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

export const FULL_DAY_NAMES = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
] as const;

/** "Sun", "Mon", ... — the short weekday vocabulary, exported (like
 * FULL_DAY_NAMES above) because the Calendar branch's day gutter needs it too;
 * see mission-8's Captain finding that DaySection.tsx had started a second,
 * private copy of this exact list, which K2's Month header would otherwise
 * have copied a third time. */
export const SHORT_DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** One letter per weekday, Sunday first, indexed by weekday number (0 = Sunday). Weeks read Monday first outside the Calendar: map `TRACKING_WEEKDAYS` through it. */
export const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"] as const;

/** "Aug 9 to 15" for a week that stays in one month, "Jul 27 to Aug 2" for
 * one that crosses a month boundary. Words, not a dash (Bryce's standing
 * rule; decision 268), so every week header agrees. */
export function formatWeekRange(weekStart: Date): string {
  const end = addDays(weekStart, 6);
  const startMonth = MONTH_NAMES[weekStart.getMonth()];
  const endMonth = MONTH_NAMES[end.getMonth()];
  return startMonth === endMonth
    ? `${startMonth} ${weekStart.getDate()} to ${end.getDate()}`
    : `${startMonth} ${weekStart.getDate()} to ${endMonth} ${end.getDate()}`;
}

/** "Sun 9", "Mon 10": a week grid column header (decision 269). */
export function formatShortDayHeader(date: Date): string {
  return `${SHORT_DAY_NAMES[date.getDay()]} ${date.getDate()}`;
}

/** "Sunday, Aug 9" — a day card's header. */
export function formatDayLabel(date: Date): string {
  return `${FULL_DAY_NAMES[date.getDay()]}, ${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;
}

/** Local "YYYY-MM-DD" — the one shared answer to a job that had grown
 * several private copies (CalendarViews.tsx's `toDateParam`, EventForm.tsx's
 * `toDateInputValue`, PantryItemEditSheet.tsx's own copy; see mission-9's
 * Captain finding). Never `date.toISOString()` for this: that renders in
 * UTC, which silently rolls an evening local date back a day on this
 * household's Mountain clock — the same trap rule 2 above exists to avoid,
 * just at the string-formatting layer instead of the date-math layer. */
export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** True when `a` and `b` fall in the same calendar month (and year — two
 * Novembers a year apart are NOT the same month). Added for mission-9's
 * Month view (K2/C2a): the grid highlights the current month's own days
 * differently from adjacent-month filler, and this is the one-line
 * comparison that decision needs. */
export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** The full month name, e.g. "September" — deliberately a SEPARATE list
 * from `MONTH_NAMES` above, not a substring/lookup trick against it: that
 * list is abbreviated ("Sep") for the Week view's compact range label, and
 * Month's own title ("September 2026") needs the unabbreviated word. Added
 * for mission-9 Month view (K2/C2a); see that mission's Captain finding
 * that no full-month vocabulary existed anywhere in this repo before this.
 * Exported (mission-32/F1) so no screen writes its own list of month names. */
export const FULL_MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

/** "September 2026" — the Month view's title. */
export function formatMonthTitle(date: Date): string {
  return `${FULL_MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

/** "November" (the full name) in `today`'s year, or "Jan 2027" (the short
 * name plus the year) when `day` is in another year: the Calendar's top-bar
 * title. A full month plus a year did not fit beside the circles on a phone.
 * Pass the Denver `today` (useToday), so the year only appears once the
 * month leaves the current year. */
export function formatMonthHeading(day: Date, today: Date): string {
  return day.getFullYear() === today.getFullYear()
    ? FULL_MONTH_NAMES[day.getMonth()]
    : `${MONTH_NAMES[day.getMonth()]} ${day.getFullYear()}`;
}

/** "November" becomes "Nov": a leading full month name in its three-letter
 * form (from `MONTH_NAMES`, so there is no second list), for a phone-width
 * title. "Jan 2027" and "2026" have no full month name to shorten and come
 * back unchanged. */
export function shortMonthHeading(title: string): string {
  const index = FULL_MONTH_NAMES.findIndex((name) => title === name || title.startsWith(`${name} `));
  return index === -1 ? title : `${MONTH_NAMES[index]}${title.slice(FULL_MONTH_NAMES[index].length)}`;
}
