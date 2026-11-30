import "server-only";

import { db } from "@/lib/db";
import { loadRecipePickerData } from "@/lib/recipePickerRead";
import type { RecipePickerData } from "@/lib/recipePicker";
import { weekForDate } from "@/lib/assistant/serializeMealPlan";
import { findWeekPlan } from "@/lib/mealPlanWrites";
import type { CalendarDate } from "./householdDate";
import { mealWeekStoredRanges } from "./mealPlanMondayWeeks";
import { eventWhenLabel, isPrepAdd } from "./weeklyPlanSchedule";
import { readStoredMealKeys, stitchMealWeek, type MealEntry } from "./weeklyPlanMeals";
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
  /** What the slot sheet's recipe picker browses (the same reader the Meal Plan page uses). */
  picker: RecipePickerData;
  /** The viewer's own preps for this topic and week, oldest first; one whose event is gone is left out. */
  preps: WeeklyPlanPrep[];
};

export async function loadWeeklyPlanMeals(viewerId: string, topicId: string, monday: CalendarDate): Promise<WeeklyPlanMeals> {
  // The distinct stored Sundays this week touches (two: Monday's and the planning Sunday's).
  const sundays = mealWeekStoredRanges(monday).map((range) => range.sunday);

  const [plans, picker, adds] = await Promise.all([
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
    loadRecipePickerData(),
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
    // A plain scheduled event is also kind "event" (mission 101); only rows with meal keys are preps.
    if (!isPrepAdd(add)) continue;
    const event = events.find((candidate) => candidate.id === add.refId);
    if (event) preps.push({ eventId: event.id, title: event.title, whenLabel: eventWhenLabel(event), mealKeys: readStoredMealKeys(add.mealKeys) });
  }

  return { mondayKey: weekKey(monday), entries: stitchMealWeek(monday, plans), picker, preps };
}
