import { assistantRoute } from "@/lib/assistant/assistantRoute";
import { mealPlanWeekQuery } from "@/lib/assistant/schemasMealPlan";
import { toWeek } from "@/lib/assistant/serializeMealPlan";
import { readMondayWeek } from "@/lib/assistant/mealPlanReads";
import { requireHouseholdToday } from "@/lib/assistant/today";
import { parseDateParam, startOfTrackingWeek } from "@/lib/householdDate";
import type { z } from "zod";

export const GET = assistantRoute<Record<string, never>, undefined, z.output<typeof mealPlanWeekQuery>>({
  action: "mealPlan.week",
  query: mealPlanWeekQuery,
  handler: async ({ query, now }) => {
    // weekOf is any day; its Monday is the week (stored rows are Sunday weeks, read as Monday to Sunday). Omitted = this week.
    const day = query.weekOf ? parseDateParam(query.weekOf)! : requireHouseholdToday(now);
    const monday = startOfTrackingWeek(day);
    const { planId, planIds, entries, recipeTitles } = await readMondayWeek(monday);
    return { data: toWeek(monday, planId, planIds, entries, recipeTitles) };
  },
});
