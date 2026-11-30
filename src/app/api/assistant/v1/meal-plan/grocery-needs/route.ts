import { AiAllowanceError } from "@/lib/aiMeter";
import { assistantRoute } from "@/lib/assistant/assistantRoute";
import { aiUnavailable } from "@/lib/assistant/errors";
import { mealPlanWeekQuery } from "@/lib/assistant/schemasMealPlan";
import { toGroceryNeeds } from "@/lib/assistant/serializeMealPlan";
import { readMondayWeek, readRecipeLines } from "@/lib/assistant/mealPlanReads";
import { requireHouseholdToday } from "@/lib/assistant/today";
import { formatCalendarDate, parseDateParam, startOfTrackingWeek } from "@/lib/householdDate";
import { IngredientAiError, classifyIngredientLines } from "@/lib/recipeIngredientMatch";
import type { z } from "zod";

export const GET = assistantRoute<Record<string, never>, undefined, z.output<typeof mealPlanWeekQuery>>({
  action: "mealPlan.groceryNeeds",
  query: mealPlanWeekQuery,
  handler: async ({ query, now }) => {
    const day = query.weekOf ? parseDateParam(query.weekOf)! : requireHouseholdToday(now);
    const monday = startOfTrackingWeek(day);
    const weekOf = formatCalendarDate(monday);
    const recipes = await readRecipeLines((await readMondayWeek(monday)).recipeIds);
    const empty = { weekOf, readable: true, recipes: [], missing: [], onList: [], have: [] };
    const lines = recipes.flatMap((r) => r.lines);
    // Nothing linked (or nothing to read): no AI call.
    if (lines.length === 0) {
      return { data: { ...empty, recipes: recipes.map((r) => ({ id: r.id, title: r.title })) } };
    }

    // ONE parse call for every recipe's lines together.
    let result;
    try {
      result = await classifyIngredientLines(lines);
    } catch (error) {
      if (error instanceof AiAllowanceError) throw aiUnavailable();
      if (!(error instanceof IngredientAiError)) throw error;
      // Nothing is guessed on an AI outage.
      throw aiUnavailable();
    }
    const recipeList = recipes.map((r) => ({ id: r.id, title: r.title }));
    if (result.status === "unreadable") return { data: { ...empty, readable: false, recipes: recipeList } };
    const needs = toGroceryNeeds(
      result.suggestions,
      recipes.map((r) => ({ recipeId: r.id, lines: r.lines })),
    );
    return { data: { weekOf, readable: true, recipes: recipeList, ...needs } };
  },
});
