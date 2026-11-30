import "server-only";

// The meal-plan routes' database reads, narrow selects only. A week's plan
// is found with `findWeekPlan` (mealPlanWrites.ts), by distance, never by
// equality. A Monday to Sunday week is stitched from two stored Sunday rows
// with `stitchMealWeek` (weeklyPlanMeals.ts), the one week mapping.

import { db } from "@/lib/db";
import { weekForDate } from "@/lib/assistant/serializeMealPlan";
import type { CalendarDate } from "@/lib/householdDate";
import { findWeekPlan } from "@/lib/mealPlanWrites";
import { mealWeekStoredRanges } from "@/lib/mealPlanMondayWeeks";
import { recipeLines } from "@/lib/recipeText";
import { stitchMealWeek } from "@/lib/weeklyPlanMeals";

/**
 * The Monday week's meals, numbered 0 = Monday to 6 = Sunday, and the titles of
 * the recipes they link to. `planId` is the stored row holding Monday (null when
 * there is none); `planIds` every stored row found for the week (the row before
 * it, then the row holding its Sunday).
 */
export async function readMondayWeek(monday: CalendarDate) {
  const found = await Promise.all(
    mealWeekStoredRanges(monday).map(async ({ sunday }) => {
      const plan = await findWeekPlan(weekForDate(sunday).instant);
      const rows = plan
        ? await db.mealPlanEntry.findMany({
            where: { mealPlanId: plan.id },
            select: { id: true, dayOffset: true, slot: true, title: true, recipeId: true },
          })
        : [];
      return { sunday, id: plan?.id ?? null, entries: rows };
    }),
  );
  const entries = stitchMealWeek(monday, found);
  const recipeIds = [...new Set(entries.flatMap((e) => (e.recipeId ? [e.recipeId] : [])))];
  const recipes = recipeIds.length
    ? await db.recipe.findMany({ where: { id: { in: recipeIds } }, select: { id: true, title: true } })
    : [];
  return {
    planId: found[0].id,
    planIds: found.flatMap((f) => (f.id ? [f.id] : [])),
    entries,
    recipeIds,
    recipeTitles: new Map(recipes.map((r) => [r.id, r.title])),
  };
}

export function getRecipeTitle(id: string) {
  return db.recipe.findUnique({ where: { id }, select: { title: true } });
}

/** The given recipes with their ingredient lines (the week's distinct linked recipes). */
export async function readRecipeLines(recipeIds: string[]) {
  const recipes = recipeIds.length
    ? await db.recipe.findMany({
        where: { id: { in: recipeIds } },
        select: { id: true, title: true, ingredients: true },
        orderBy: { title: "asc" },
      })
    : [];
  return recipes.map((r) => ({ id: r.id, title: r.title, lines: recipeLines(r.ingredients) }));
}
