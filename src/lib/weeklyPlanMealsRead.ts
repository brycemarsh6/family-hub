import "server-only";

import { db } from "@/lib/db";
import { weekForDate } from "@/lib/assistant/serializeMealPlan";
import { findWeekPlan } from "@/lib/mealPlanWrites";
import { HOUSEHOLD_TIME_ZONE } from "./constants";
import { calendarDateFromUtcMidnight, calendarDateInZone, formatHouseholdClock, formatWeekdayShortDate, type CalendarDate } from "./householdDate";
import { mealWeekDays, stitchMealWeek, type MealEntry } from "./weeklyPlanMeals";
import { weekKey, weekStartInstant } from "./weeklyPlanWeek";

// The reader behind the Meals step (mission 98). Plain data only: no `Date`
// crosses, a day is "YYYY-MM-DD". The Meal Plan's stored Sunday weeks are found
// with `findWeekPlan` (by distance, never equality) at the instant `weekForDate`
// gives, so this sees exactly the plans the Meal Plan page and the Assistant do.

export type WeeklyPlanPrep = { eventId: string; title: string; whenLabel: string; mealKeys: string[] };

export type WeeklyPlanMeals = {
  mondayKey: string;
  /** The planning week's meals, `dayOffset` 0 = Monday to 6 = Sunday. */
  entries: MealEntry[];
  recipes: { id: string; title: string; ingredients: string }[];
  /** The viewer's own preps for this topic and week, oldest first; one whose event is gone is left out. */
  preps: WeeklyPlanPrep[];
};

/** "Mon, Nov 30, 2:00 PM", or just "Mon, Nov 30" for an all-day event, in the household zone. */
function whenLabel(event: { startAt: Date; allDay: boolean }): string {
  if (event.allDay) return formatWeekdayShortDate(calendarDateFromUtcMidnight(event.startAt));
  const day = formatWeekdayShortDate(calendarDateInZone(event.startAt, HOUSEHOLD_TIME_ZONE));
  return `${day}, ${formatHouseholdClock(event.startAt, HOUSEHOLD_TIME_ZONE, { dropZeroMinutes: false })}`;
}

export async function loadWeeklyPlanMeals(viewerId: string, topicId: string, monday: CalendarDate): Promise<WeeklyPlanMeals> {
  // The distinct stored Sundays this week touches (two: Monday's and the planning Sunday's).
  const sundays: CalendarDate[] = [];
  for (const day of mealWeekDays(monday)) {
    if (!sundays.some((known) => weekKey(known) === weekKey(day.sunday))) sundays.push(day.sunday);
  }

  const [plans, recipes, adds] = await Promise.all([
    Promise.all(
      sundays.map(async (sunday) => {
        const plan = await findWeekPlan(weekForDate(sunday).instant);
        const rows = plan ? await db.mealPlanEntry.findMany({ where: { mealPlanId: plan.id } }) : [];
        return {
          sunday,
          entries: rows.map((row) => ({ id: row.id, dayOffset: row.dayOffset, slot: row.slot, title: row.title, recipeId: row.recipeId })),
        };
      }),
    ),
    db.recipe.findMany({ select: { id: true, title: true, ingredients: true } }),
    db.weeklyPlanAdd.findMany({
      where: { topicId, weekStart: weekStartInstant(monday), userId: viewerId, kind: "event" },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const events = await db.calendarEvent.findMany({
    where: { id: { in: adds.map((add) => add.refId) } },
    select: { id: true, title: true, startAt: true, allDay: true },
  });
  const preps: WeeklyPlanPrep[] = [];
  for (const add of adds) {
    const event = events.find((candidate) => candidate.id === add.refId);
    if (event) preps.push({ eventId: event.id, title: event.title, whenLabel: whenLabel(event), mealKeys: add.mealKeys });
  }

  return { mondayKey: weekKey(monday), entries: stitchMealWeek(monday, plans), recipes, preps };
}
