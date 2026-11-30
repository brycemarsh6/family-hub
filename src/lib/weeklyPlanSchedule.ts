import { calendarDateFromUtcMidnight, calendarDaysBetween, formatWeekdayShortDate, type CalendarDate } from "./householdDate";
import { SESSION_PATH } from "./calendarBackLink";
import { feedbackTimeLabel } from "./feedbackTime";
import { readStoredMealKeys } from "./weeklyPlanMeals";
import { weekKey } from "./weeklyPlanWeek";
import type { WeeklyPlanSharing } from "./weeklyPlanVocabulary";

// What a person schedules from a session step (mission 101): the kinds, the
// one rule for "a prep", where the forms start, who is ticked and how many
// lines the summary shows. Pure: no db, no clock (callers pass `today`).

export const WEEKLY_PLAN_ADD_KINDS = ["event", "task"] as const;
export type WeeklyPlanAddKind = (typeof WEEKLY_PLAN_ADD_KINDS)[number];

export function parseAddKind(raw: unknown): WeeklyPlanAddKind | null {
  return WEEKLY_PLAN_ADD_KINDS.find((kind) => kind === raw) ?? null;
}

/** A prep is an add with meal keys stored: the one rule for "a prep". */
export function isPrepAdd(add: { mealKeys: string }): boolean {
  return readStoredMealKeys(add.mealKeys).length > 0;
}

export const SCHEDULE_START_HOUR = 9;

/**
 * Where the forms start. Planning a week that has not begun: its Monday, 9 AM
 * (the task is due Monday). Planning the current week: nothing set, so the
 * forms start today (the event at the next hour).
 */
export type ScheduleSeed = { dateISO: string | null; startHour: number | null };

export function scheduleSeed(monday: CalendarDate, today: CalendarDate): ScheduleSeed {
  if (calendarDaysBetween(today, monday) > 0) return { dateISO: weekKey(monday), startHour: SCHEDULE_START_HOUR };
  return { dateISO: null, startHour: null };
}

/**
 * Who starts ticked: everyone on a Together topic (the viewer first), only the
 * viewer on a Separate one. Anyone not on the form's roster (`rosterIds`, the
 * active people) is left out: a topic keeps a deactivated person's id, and a
 * tick the form cannot show would fail every save.
 */
export function scheduleSeedPeople(step: { sharing: WeeklyPlanSharing; others: readonly { id: string }[] }, viewerId: string, rosterIds: readonly string[]): string[] {
  if (step.sharing !== "together") return [viewerId];
  return [viewerId, ...step.others.map((other) => other.id).filter((id) => id !== viewerId && rosterIds.includes(id))];
}

/** "Mon, Nov 30, 2:00 PM", or just "Mon, Nov 30" for an all-day event, in the household zone. */
export function eventWhenLabel(event: { startAt: Date; allDay: boolean }): string {
  if (event.allDay) return formatWeekdayShortDate(calendarDateFromUtcMidnight(event.startAt));
  return feedbackTimeLabel(event.startAt);
}

/** The first few items for the summary and how many are left. */
export function summaryScheduled<T>(items: readonly T[], limit = 3): { shown: T[]; more: number } {
  return { shown: items.slice(0, limit), more: Math.max(0, items.length - limit) };
}

/** Calendar on the planning week, with its "Back to Weekly Planning" link returning to this step (the Calendar page checks the path itself). */
export function stepCalendarHref(weekISO: string, topicId: string): string {
  const back = `${SESSION_PATH}?week=${weekISO}&topic=${topicId}`;
  return `/calendar?date=${weekISO}&back=${encodeURIComponent(back)}`;
}
