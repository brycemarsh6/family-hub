// Unit tests (node:test) for nextMeal.ts: the Meal plan widget's next meal
// (W4, decision 298). Run with `npm test`.

import { test } from "node:test";
import assert from "node:assert/strict";
import { nextMeal } from "./nextMeal";
import { MEAL_SLOTS } from "./constants";
import type { TodaySlot } from "./dashboard";

function day(titles: Partial<Record<(typeof MEAL_SLOTS)[number], string>>): TodaySlot[] {
  return MEAL_SLOTS.map((slot) => ({ slot, title: titles[slot] ?? null, recipeId: titles[slot] ? `r-${slot}` : null }));
}

const full = day({ Breakfast: "Oats", Lunch: "Soup", Dinner: "Tacos", Snacks: "Chips" });
const tomorrowFull = day({ Breakfast: "Eggs", Lunch: "Wraps", Dinner: "Pasta" });

const at = (hour: number, minute: number) => nextMeal(full, tomorrowFull, hour, minute);

test("nextMeal: Breakfast until 9:59, Lunch from 10:00", () => {
  assert.equal(at(9, 59)?.slot, "Breakfast");
  assert.equal(at(10, 0)?.slot, "Lunch");
});

test("nextMeal: Lunch until 13:59, Dinner from 14:00", () => {
  assert.equal(at(13, 59)?.slot, "Lunch");
  assert.equal(at(14, 0)?.slot, "Dinner");
});

test("nextMeal: Dinner until 19:59, then tomorrow's Breakfast from 20:00", () => {
  assert.deepEqual(at(19, 59), { day: "today", slot: "Dinner", title: "Tacos", recipeId: "r-Dinner" });
  assert.deepEqual(at(20, 0), { day: "tomorrow", slot: "Breakfast", title: "Eggs", recipeId: "r-Breakfast" });
  assert.equal(at(0, 0)?.slot, "Breakfast");
});

test("nextMeal: empty slots are skipped, today then tomorrow", () => {
  const sparse = day({ Dinner: "Tacos" });
  assert.equal(nextMeal(sparse, tomorrowFull, 8, 0)?.slot, "Dinner");
  assert.equal(nextMeal(sparse, tomorrowFull, 8, 0)?.day, "today");
  assert.deepEqual(nextMeal(day({ Lunch: "Soup" }), tomorrowFull, 15, 0), {
    day: "tomorrow",
    slot: "Breakfast",
    title: "Eggs",
    recipeId: "r-Breakfast",
  });
  assert.equal(nextMeal(day({}), day({ Lunch: "Wraps" }), 8, 0)?.slot, "Lunch");
  assert.equal(nextMeal(day({}), day({ Lunch: "Wraps" }), 8, 0)?.day, "tomorrow");
});

test("nextMeal: Snacks are never next", () => {
  assert.equal(nextMeal(day({ Snacks: "Chips" }), day({ Snacks: "Nuts" }), 8, 0), null);
  assert.equal(nextMeal(day({ Dinner: "Tacos", Snacks: "Chips" }), null, 21, 0), null);
});

test("nextMeal: nothing planned, or no plan for the week, is null", () => {
  assert.equal(nextMeal(day({}), day({}), 8, 0), null);
  assert.equal(nextMeal(null, null, 8, 0), null);
  assert.equal(nextMeal(null, tomorrowFull, 8, 0)?.day, "tomorrow");
  assert.equal(nextMeal(full, null, 21, 0), null);
});

test("nextMeal: a meal with no recipe keeps recipeId null", () => {
  const plain: TodaySlot[] = MEAL_SLOTS.map((slot) => ({ slot, title: slot === "Lunch" ? "Leftovers" : null, recipeId: null }));
  assert.deepEqual(nextMeal(plain, null, 9, 0), { day: "today", slot: "Lunch", title: "Leftovers", recipeId: null });
});
