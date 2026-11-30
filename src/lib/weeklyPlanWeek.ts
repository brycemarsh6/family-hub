import {
  addCalendarDays,
  calendarDateFromUtcMidnight,
  calendarDaysBetween,
  dayOfWeek,
  formatCalendarDate,
  parseDateParam,
  startOfWeek,
  utcMidnightInstant,
  type CalendarDate,
} from "./householdDate";

// Weekly Planning's weeks (mission 96): Monday to Sunday, always named by the
// Monday. Pure: callers pass `today` (from `householdToday` in
// src/lib/assistant/today.ts, which reads HOUSEHOLD_TIME_ZONE), so nothing
// here reads a clock or a zone. A week is stored as its Monday at UTC midnight
// (the all-day convention, `utcMidnightInstant`), never zone midnight.

export const WEEKLY_PLAN_WEEK_CHOICES = ["this", "next"] as const;

export type WeeklyPlanWeekChoice = (typeof WEEKLY_PLAN_WEEK_CHOICES)[number];

/** The Monday that starts the week `date` falls in (a Monday is its own; a Sunday goes back six days). */
export function mondayOf(date: CalendarDate): CalendarDate {
  return addCalendarDays(date, -((dayOfWeek(date) + 6) % 7));
}

/** The Monday of the chosen week: this week's, or the one after. */
export function weekForChoice(today: CalendarDate, choice: WeeklyPlanWeekChoice): CalendarDate {
  const monday = mondayOf(today);
  return choice === "next" ? addCalendarDays(monday, 7) : monday;
}

/** Sunday opens on Next week (the planning day), every other day on This week. */
export function defaultWeekChoice(today: CalendarDate): WeeklyPlanWeekChoice {
  return dayOfWeek(today) === 0 ? "next" : "this";
}

/** Which choice `week` is, or null when it is neither this week nor next. */
export function choiceForWeek(today: CalendarDate, week: CalendarDate): WeeklyPlanWeekChoice | null {
  return WEEKLY_PLAN_WEEK_CHOICES.find((choice) => calendarDaysBetween(weekForChoice(today, choice), week) === 0) ?? null;
}

/** The Monday of a week that arrives as text (a URL), or null when it is not a real Monday. */
function parseMonday(raw: unknown): CalendarDate | null {
  if (typeof raw !== "string") return null;
  const date = parseDateParam(raw);
  return date && dayOfWeek(date) === 1 ? date : null;
}

/** A session's week from the URL: a strict Monday that is this week or next week, else null. */
export function parseSessionWeek(raw: unknown, today: CalendarDate): CalendarDate | null {
  const monday = parseMonday(raw);
  return monday && choiceForWeek(today, monday) ? monday : null;
}

/** History's week from the URL: a strict Monday strictly before this week's Monday (past weeks only), else null. */
export function parseHistoryWeek(raw: unknown, today: CalendarDate): CalendarDate | null {
  const monday = parseMonday(raw);
  return monday && calendarDaysBetween(monday, mondayOf(today)) > 0 ? monday : null;
}

/**
 * The planning week whose Monday holds the live Habits & Chores week (Sunday to
 * Saturday) of `today`: the Monday after that week's Sunday. Live progress reads
 * today's habits, so it belongs to this planning week only.
 */
export function liveHabitsWeek(today: CalendarDate): CalendarDate {
  return mondayOf(addCalendarDays(startOfWeek(today), 1));
}

/** The Monday a week earlier. */
export function previousWeek(week: CalendarDate): CalendarDate {
  return addCalendarDays(week, -7);
}

/** The stored shape of a week: its Monday at UTC midnight. */
export function weekStartInstant(week: CalendarDate): Date {
  return utcMidnightInstant(week);
}

/** The week a stored `weekStart` holds (the inverse of `weekStartInstant`). */
export function weekFromStored(stored: Date): CalendarDate {
  return calendarDateFromUtcMidnight(stored);
}

/** The only shape a week crosses to the browser in: "2026-11-30". */
export function weekKey(week: CalendarDate): string {
  return formatCalendarDate(week);
}
