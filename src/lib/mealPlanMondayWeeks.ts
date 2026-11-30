import {
  addCalendarDays,
  calendarDaysBetween,
  formatCalendarDate,
  parseDateParam,
  storedMealSunday,
  type CalendarDate,
} from "./householdDate";
import { mealWeekDays, stitchMealWeek } from "./weeklyPlanMeals";
import { localCalendarDate, localMidnight } from "./mealPlanDates";
import type { MealPlanView } from "./types";

// The Meal Plan page's Monday to Sunday weeks (mission 99). Pure. Storage is
// unchanged: a stored `MealPlan` is a Sunday to Saturday row, and this file is a
// VIEW over those rows, built on the one week mapping in `weeklyPlanMeals.ts`
// (`mealWeekDays`, `stitchMealWeek`). A browser `Date` is read by its local
// calendar day, the same decision `mealPlanDates.ts` makes for every page date.

/**
 * The page's weeks, oldest first, one view per Monday. A week shows when the
 * stored row for the Sunday before it has no meals at all (a planned, empty
 * week) or has a meal on its Monday to Saturday, or any saved meal falls on its
 * seven days. A row whose only meals are on its own Sunday shows just the week
 * before (a Sunday meal belongs to the week before). A view's `id`
 * is its Monday ("YYYY-MM-DD"), its `weekStart` that Monday's local midnight,
 * and its entries are numbered 0 = Monday to 6 = Sunday.
 */
export function mondayWeekViews(plans: readonly MealPlanView[]): MealPlanView[] {
  const rows = plans.map((plan) => ({ sunday: localCalendarDate(plan.weekStart), entries: plan.entries }));
  const mondays = new Map<string, CalendarDate>();
  for (const row of rows) {
    if (row.entries.length === 0 || row.entries.some((entry) => entry.dayOffset >= 1)) {
      const next = addCalendarDays(row.sunday, 1);
      mondays.set(formatCalendarDate(next), next);
    }
    if (row.entries.some((entry) => entry.dayOffset === 0)) {
      const before = addCalendarDays(row.sunday, -6);
      mondays.set(formatCalendarDate(before), before);
    }
  }
  return [...mondays.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, monday]) => ({ id: key, weekStart: localMidnight(monday), entries: stitchMealWeek(monday, rows) }));
}

/** Which stored rows (by Sunday) a Monday week touches, and the `dayOffset`s in each. The first is the week's own row. */
export function mealWeekStoredRanges(monday: CalendarDate): { sunday: CalendarDate; offsets: number[] }[] {
  const out: { sunday: CalendarDate; offsets: number[] }[] = [];
  for (const day of mealWeekDays(monday)) {
    const range = out.find((r) => calendarDaysBetween(r.sunday, day.sunday) === 0);
    if (range) range.offsets.push(day.storedOffset);
    else out.push({ sunday: day.sunday, offsets: [day.storedOffset] });
  }
  return out;
}

type StoredPlans = readonly MealPlanView[];

function rowOn(plans: StoredPlans, sunday: CalendarDate): MealPlanView | undefined {
  return plans.find((plan) => calendarDaysBetween(localCalendarDate(plan.weekStart), sunday) === 0);
}

/** A temporary stored row for the page to show before the server has made it. */
export function tempMealRow(sunday: CalendarDate): MealPlanView {
  return { id: `temp-${formatCalendarDate(sunday)}`, weekStart: localMidnight(sunday), entries: [] };
}

function dayOf(dateKey: string): { sunday: CalendarDate; offset: number } {
  const date = parseDateParam(dateKey);
  if (!date) throw new Error(`Not a day: ${dateKey}`);
  const sunday = storedMealSunday(date);
  return { sunday, offset: calendarDaysBetween(sunday, date) };
}

/** The stored rows after one meal is set on a calendar day ("YYYY-MM-DD"); the day's row is made when missing. */
export function withMealOnDay(
  plans: StoredPlans,
  dateKey: string,
  meal: { slot: string; title: string; recipeId: string | null },
): MealPlanView[] {
  const { sunday, offset } = dayOf(dateKey);
  const row = rowOn(plans, sunday) ?? tempMealRow(sunday);
  const entry = { id: `optimistic-${row.id}-${offset}-${meal.slot}`, dayOffset: offset, ...meal };
  const updated = { ...row, entries: [...row.entries.filter((e) => !(e.dayOffset === offset && e.slot === meal.slot)), entry] };
  return plans.some((plan) => plan.id === row.id) ? plans.map((plan) => (plan.id === row.id ? updated : plan)) : [...plans, updated];
}

/**
 * The stored rows after one meal is cleared from a calendar day. A row emptied
 * of its last meal by clearing a Sunday (stored `dayOffset` 0) is dropped, as
 * the server does: left in place it would read as an empty planned week (the
 * Monday after that Sunday). Known cost: an empty Plan-a-week row that gains and
 * then loses a Sunday meal goes too.
 */
export function withoutMealOnDay(plans: StoredPlans, dateKey: string, slot: string): MealPlanView[] {
  const { sunday, offset } = dayOf(dateKey);
  const row = rowOn(plans, sunday);
  if (!row) return [...plans];
  const entries = row.entries.filter((e) => !(e.dayOffset === offset && e.slot === slot));
  if (offset === 0 && entries.length === 0 && row.entries.length > 0) return plans.filter((plan) => plan.id !== row.id);
  return plans.map((plan) => (plan.id === row.id ? { ...plan, entries } : plan));
}

/**
 * The stored rows after a Monday week is deleted: every meal on its seven days
 * goes. The week's own row (the Sunday before it) goes with them when nothing
 * else is left in it. The row holding the week's Sunday goes only when this
 * delete emptied it of its Sunday meals (left empty it would read as an empty
 * planned next week); a next week planned empty on purpose stays. Mirrors
 * `deleteMealWeekRows` in `mealPlanWrites.ts`.
 */
export function withoutMondayWeek(plans: StoredPlans, mondayKey: string): MealPlanView[] {
  const monday = parseDateParam(mondayKey);
  if (!monday) return [...plans];
  const ranges = mealWeekStoredRanges(monday);
  const ownId = rowOn(plans, ranges[0].sunday)?.id;
  const emptiedIds = new Set<string>();
  const cleared = plans.map((plan) => {
    const range = ranges.find((r) => rowOn([plan], r.sunday));
    if (!range) return plan;
    const entries = plan.entries.filter((e) => !range.offsets.includes(e.dayOffset));
    if (plan.id !== ownId && plan.entries.length > 0 && entries.length === 0) emptiedIds.add(plan.id);
    return { ...plan, entries };
  });
  return cleared.filter((plan) => !emptiedIds.has(plan.id) && !(plan.id === ownId && plan.entries.length === 0));
}
