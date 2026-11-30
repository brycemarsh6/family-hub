import { calendarDaysBetween, type CalendarDate } from "./householdDate";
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
export function scheduleSeed(monday: CalendarDate, today: CalendarDate): { dateISO: string | null; startHour: number | null } {
  if (calendarDaysBetween(today, monday) > 0) return { dateISO: weekKey(monday), startHour: SCHEDULE_START_HOUR };
  return { dateISO: null, startHour: null };
}

/** Who starts ticked: everyone on a Together topic (the viewer first), only the viewer on a Separate one. */
export function scheduleSeedPeople(step: { sharing: WeeklyPlanSharing; others: readonly { id: string }[] }, viewerId: string): string[] {
  if (step.sharing !== "together") return [viewerId];
  return [viewerId, ...step.others.map((other) => other.id).filter((id) => id !== viewerId)];
}

/** The first few items for the summary and how many are left. */
export function summaryScheduled<T>(items: readonly T[], limit = 3): { shown: T[]; more: number } {
  return { shown: items.slice(0, limit), more: Math.max(0, items.length - limit) };
}
