"use server";

// Server Actions for the Meal Plan. Same rule as every other actions file:
// a Server Action is a real public POST endpoint, reachable directly, so
// every one of these opens with a getVerifiedSession() check.
//
// Nothing here decides "what day is today" or "which Sunday is this" — see
// src/lib/mealPlanDates.ts for why that decision has to be made by the
// browser, not the server. Every Date these actions receive is stored or
// added-to exactly as given, never reconstructed from calendar components.

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getVerifiedSession, getVerifiedUser } from "@/lib/dal";
import { toMealSlot, MANAGER_ROLES } from "@/lib/constants";
import {
  findWeekPlan,
  getOrCreateMealPlanRow,
  setMealPlanEntryInWeekRow,
  setMealPlanEntryRow,
  clearMealPlanEntryRow,
} from "@/lib/mealPlanWrites";
import { weekForDate } from "@/lib/assistant/serializeMealPlan";
import { dayOfWeek, parseDateParam } from "@/lib/householdDate";
import { mealWeekStoredRanges } from "@/lib/mealPlanMondayWeeks";
import type { Category, Location } from "@/lib/constants";
import { effectiveExpiry, daysUntil } from "@/lib/expiring";
import { suggestMeals, type MealSuggestion } from "@/lib/mealSuggest";
import { AiAllowanceError } from "@/lib/aiMeter";
import { aiBlockedResult, type AiBlocked } from "@/lib/aiBlocked";

function refreshMealPlanViews() {
  revalidatePath("/kitchen/cooking/meal-plan");
}

export type MealPlanActionResult = { error?: string };

/** Adds the new (or already-existing) plan's id to the usual result — the
 * recipe detail page's "Meal Plan" button needs it to fill a slot in the
 * same interaction, without a second round trip to find the plan it just
 * made. See AddToMealPlanSheet. */
export type CreateMealPlanResult = MealPlanActionResult & { mealPlanId?: string };

/**
 * Create a week's plan. `weekStart` is whatever Date the browser decided on
 * (see CreatePlanSheet) — stored as-is, no server-side reinterpretation.
 *
 * Two phones tapping the same week chip at once both want the same outcome
 * ("this week is planned"), so a unique-constraint collision here isn't an
 * error to surface — it's treated as success either way, and the existing
 * plan's id is read back so the caller gets the same answer whichever phone
 * won the race.
 */
export async function createMealPlan(
  weekStart: Date,
): Promise<CreateMealPlanResult> {
  if (!(await getVerifiedSession())) return { error: "Not signed in." };

  const { plan } = await getOrCreateMealPlanRow(weekStart);
  const mealPlanId = plan?.id;

  refreshMealPlanViews();
  return { mealPlanId };
}

/**
 * Single tap, no confirmation dialog — same delete rule as every other item
 * in the app. Entries cascade-delete with their plan (schema-level).
 */
export async function deleteMealPlan(mealPlanId: string): Promise<void> {
  // Gated to admin/parent — deleting a whole week's plan is management,
  // not participation; filling/clearing individual slots stays open to
  // any signed-in user (setMealPlanEntry, clearMealPlanEntry).
  const user = await getVerifiedUser();
  if (!user || !MANAGER_ROLES.includes(user.role)) return;

  await db.mealPlan.deleteMany({ where: { id: mealPlanId } });
  refreshMealPlanViews();
}

/**
 * Delete a Monday to Sunday week from the Meal Plan page: one tap, no
 * confirmation. Stored weeks are Sunday rows, so a week touches two: every
 * meal on its Monday to Saturday is cleared from the row before it, its Sunday
 * from the row after, and the week's own row (the Sunday before it) is deleted
 * only if nothing else is left in it. The row holding its Sunday stays (it is
 * the next week's own row). `mondayKey` is "YYYY-MM-DD" and must be a Monday.
 */
export async function deleteMealWeek(mondayKey: string): Promise<void> {
  // Same gate as deleteMealPlan: admin/parent only. Deleting a week is
  // management; filling/clearing slots stays open to any signed-in user.
  const user = await getVerifiedUser();
  if (!user || !MANAGER_ROLES.includes(user.role)) return;

  const monday = typeof mondayKey === "string" ? parseDateParam(mondayKey) : null;
  if (!monday || dayOfWeek(monday) !== 1) return;

  const ranges = mealWeekStoredRanges(monday);
  await db.$transaction(async (tx) => {
    for (const [index, range] of ranges.entries()) {
      const plan = await findWeekPlan(weekForDate(range.sunday).instant, tx);
      if (!plan) continue;
      await tx.mealPlanEntry.deleteMany({ where: { mealPlanId: plan.id, dayOffset: { in: range.offsets } } });
      if (index === 0 && (await tx.mealPlanEntry.count({ where: { mealPlanId: plan.id } })) === 0) {
        await tx.mealPlan.deleteMany({ where: { id: plan.id } });
      }
    }
  });
  refreshMealPlanViews();
}

/**
 * Fill (or overwrite) one slot. `mealPlanWrites.ts` locks the slot's row and
 * updates or creates it, so a double-tap or a slow network retry lands on
 * the same row instead of a duplicate.
 */
export async function setMealPlanEntry(input: {
  mealPlanId: string;
  dayOffset: number;
  slot: string;
  title: string;
  recipeId?: string | null;
}): Promise<MealPlanActionResult> {
  if (!(await getVerifiedSession())) return { error: "Not signed in." };

  const result = await setMealPlanEntryRow(input);
  if (result.error) return { error: result.error };

  refreshMealPlanViews();
  return {};
}

/** How soon an item has to be going bad to be worth building a meal around.
 * Wider than the Kitchen tile's 3-day badge — the point here is "plan around
 * it before it's urgent", not "this is urgent now". */
const SUGGEST_EXPIRY_WINDOW_DAYS = 7;

export type SuggestMealsResult = {
  suggestions?: MealSuggestion[];
  error?: string;
  /** Set when this copy's AI allowance blocked the call (mission 92). */
  aiBlocked?: AiBlocked;
};

/**
 * "What can I make?" — asks Claude for meal ideas grounded in the real
 * inventory. Guarded like every other action here, and deliberately
 * READ-ONLY: it hands suggestions back to the client and writes nothing.
 * A suggestion only becomes a meal when the user taps it, which routes
 * through setMealPlanEntry like any other way of filling a slot.
 */
export async function suggestMealsForSlot(
  slot: string,
): Promise<SuggestMealsResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };

  const mealSlot = toMealSlot(slot);
  if (!mealSlot) return { error: "That's not a real meal slot." };

  const recipeFields = { id: true, title: true, ingredients: true } as const;

  const [pantryItems, slotRecipes, allRecipes] = await Promise.all([
    db.pantryItem.findMany({
      where: { quantity: { gt: 0 } },
      select: {
        name: true,
        quantity: true,
        unit: true,
        category: true,
        location: true,
        expiresAt: true,
        restockedAt: true,
      },
      orderBy: { name: "asc" },
    }),
    // Pre-filtered by slot tag BEFORE the prompt, not inside it — a model
    // can't ignore a list it never saw. The tag's name is exactly the slot's
    // own name (seeded from MEAL_SLOTS in prisma/seed-slot-tags.ts), so this
    // is an exact match, never a fuzzy one — the steaks/"tea" lesson applied
    // preemptively rather than learned again.
    db.recipe.findMany({
      where: { tags: { some: { tag: { name: mealSlot } } } },
      select: recipeFields,
      orderBy: { title: "asc" },
    }),
    db.recipe.findMany({ select: recipeFields, orderBy: { title: "asc" } }),
  ]);

  // Untagged-library fallback: if nothing is tagged for this slot yet (the
  // common case before anyone's tagged anything), fall back to the whole
  // library rather than suggesting nothing.
  const recipes = slotRecipes.length > 0 ? slotRecipes : allRecipes;

  const today = new Date();
  const expiringSoon = pantryItems
    .map((item) => {
      const expiry = effectiveExpiry({
        name: item.name,
        category: item.category as Category,
        location: item.location as Location,
        expiresAt: item.expiresAt,
        restockedAt: item.restockedAt,
      });
      if (!expiry) return null;
      const daysLeft = daysUntil(expiry.date, today);
      return daysLeft <= SUGGEST_EXPIRY_WINDOW_DAYS
        ? { name: item.name, daysLeft }
        : null;
    })
    .filter((item) => item !== null)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  try {
    const suggestions = await suggestMeals({
      slot: mealSlot,
      inventory: pantryItems.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        // `unit` is optional on a pantry item ("3 bananas" needs no unit),
        // so fall back to a bare count rather than printing "null".
        unit: item.unit ?? "",
      })),
      expiringSoon,
      recipes,
    });

    if (suggestions.length === 0) {
      return { error: "Couldn't think of anything from what's in stock." };
    }
    return { suggestions };
  } catch (error) {
    if (error instanceof AiAllowanceError) return aiBlockedResult(error, user.role);
    // Never let a Claude outage block the manual paths — the sheet keeps
    // presets, the recipe picker, and free text usable either way.
    console.error("suggestMealsForSlot failed:", error);
    return { error: "Couldn't reach the AI just now. Try again in a moment." };
  }
}

/** Empties a slot. A no-op (not an error) if it was already empty — the
 * same idempotent shape as every other clear/skip action in the app. */
export async function clearMealPlanEntry(input: {
  mealPlanId: string;
  dayOffset: number;
  slot: string;
}): Promise<void> {
  if (!(await getVerifiedSession())) return;

  await clearMealPlanEntryRow(input);

  refreshMealPlanViews();
}

const DAY_INVALID = "That's not a real day.";

/**
 * Fill (or overwrite) one slot by calendar day ("YYYY-MM-DD"), for Weekly
 * Planning's Meals step (mission 98). The server turns the day into its stored
 * Sunday week with `weekForDate` and writes through the Assistant API's tested
 * path, which finds the week's plan by distance and creates it when missing.
 */
export async function setMealPlanEntryOnDay(input: {
  date: string;
  slot: string;
  title: string;
  recipeId?: string | null;
}): Promise<MealPlanActionResult> {
  if (!(await getVerifiedSession())) return { error: "Not signed in." };

  const date = typeof input?.date === "string" ? parseDateParam(input.date) : null;
  if (!date) return { error: DAY_INVALID };

  const week = weekForDate(date);
  const result = await setMealPlanEntryInWeekRow(week.instant, {
    dayOffset: week.dayOffset,
    slot: input.slot,
    title: input.title,
    recipeId: input.recipeId,
  });
  if (result.error) return { error: result.error };

  refreshMealPlanViews();
  return {};
}

/** Empties a slot by calendar day. No plan for that week, or an empty slot, is a no-op. */
export async function clearMealPlanEntryOnDay(input: {
  date: string;
  slot: string;
}): Promise<MealPlanActionResult> {
  if (!(await getVerifiedSession())) return { error: "Not signed in." };

  const date = typeof input?.date === "string" ? parseDateParam(input.date) : null;
  if (!date) return { error: DAY_INVALID };

  const week = weekForDate(date);
  const plan = await findWeekPlan(week.instant);
  if (plan) await clearMealPlanEntryRow({ mealPlanId: plan.id, dayOffset: week.dayOffset, slot: input.slot });

  refreshMealPlanViews();
  return {};
}
