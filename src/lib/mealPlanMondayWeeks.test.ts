import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mealWeekStoredRanges,
  mondayWeekViews,
  withMealOnDay,
  withoutMealOnDay,
  withoutMondayWeek,
} from "./mealPlanMondayWeeks";
import { localCalendarDate, mondayOf } from "./mealPlanDates";
import type { MealPlanView } from "./types";

// Stored rows are built the way the browser builds them: local midnight of a Sunday.
function row(id: string, y: number, m: number, d: number, entries: [number, string, string][]): MealPlanView {
  return {
    id,
    weekStart: new Date(y, m - 1, d),
    entries: entries.map(([dayOffset, slot, title], i) => ({ id: `${id}-e${i}`, dayOffset, slot, title, recipeId: null })),
  };
}
const keys = (weeks: MealPlanView[]) => weeks.map((w) => w.id);

test("mondayOf: Sunday belongs to the Monday six days before, Monday is its own", () => {
  assert.deepEqual(localCalendarDate(mondayOf(new Date(2026, 10, 29))), { year: 2026, month: 11, day: 23 });
  assert.deepEqual(localCalendarDate(mondayOf(new Date(2026, 10, 30, 23, 30))), { year: 2026, month: 11, day: 30 });
  assert.deepEqual(localCalendarDate(mondayOf(new Date(2026, 11, 5))), { year: 2026, month: 11, day: 30 });
});

test("a week split across two stored rows reads Monday first, Sunday from the next row", () => {
  const first = row("a", 2026, 11, 29, [[0, "Dinner", "Sun before"], [1, "Dinner", "Mon"], [6, "Lunch", "Sat"]]);
  const second = row("b", 2026, 12, 6, [[0, "Dinner", "Sun end"], [2, "Dinner", "Tue next"]]);
  const weeks = mondayWeekViews([second, first]);
  assert.deepEqual(keys(weeks), ["2026-11-23", "2026-11-30", "2026-12-07"]);
  const week = weeks[1];
  assert.equal(week.weekStart.getDay(), 1);
  assert.deepEqual(week.entries.map((e) => [e.title, e.dayOffset]), [["Mon", 0], ["Sat", 5], ["Sun end", 6]]);
  assert.deepEqual(weeks[0].entries.map((e) => [e.title, e.dayOffset]), [["Sun before", 6]]);
  assert.deepEqual(weeks[2].entries.map((e) => [e.title, e.dayOffset]), [["Tue next", 1]]);
});

test("a meal saved on Sunday Dec 6 shows at the bottom of the Nov 30 week", () => {
  const weeks = mondayWeekViews([row("s", 2026, 12, 6, [[0, "Dinner", "Roast"]])]);
  assert.deepEqual(keys(weeks), ["2026-11-30"]);
  assert.deepEqual(weeks[0].entries.map((e) => [e.title, e.dayOffset]), [["Roast", 6]]);
});

test("a meal saved only on Sunday Dec 6 does not make an empty Dec 7 week", () => {
  const weeks = mondayWeekViews([row("s", 2026, 12, 6, [[0, "Dinner", "Roast"], [0, "Lunch", "Soup"]])]);
  assert.ok(!keys(weeks).includes("2026-12-07"));
});

test("a row with a Sunday meal and a Monday to Saturday meal shows both weeks, and clearing the last weekday meal drops the next week", () => {
  const plans = [row("s", 2026, 12, 6, [[0, "Dinner", "Roast"], [3, "Dinner", "Tacos"]])];
  assert.deepEqual(keys(mondayWeekViews(plans)), ["2026-11-30", "2026-12-07"]);
  assert.deepEqual(keys(mondayWeekViews(withoutMealOnDay(plans, "2026-12-09", "Dinner"))), ["2026-11-30"]);
});

test("an empty planned week still shows, a row with no meals gives just its own week", () => {
  const weeks = mondayWeekViews([row("p", 2026, 12, 13, [])]);
  assert.deepEqual(keys(weeks), ["2026-12-14"]);
  assert.deepEqual(weeks[0].entries, []);
  assert.deepEqual(mondayWeekViews([]), []);
});

test("the DST fall-back week (Sun Nov 1 2026) keeps its days", () => {
  const weeks = mondayWeekViews([row("d", 2026, 11, 1, [[0, "Dinner", "Sun"], [1, "Dinner", "Mon"], [2, "Lunch", "Tue"]])]);
  assert.deepEqual(keys(weeks), ["2026-10-26", "2026-11-02"]);
  assert.deepEqual(weeks[0].entries.map((e) => [e.title, e.dayOffset]), [["Sun", 6]]);
  assert.deepEqual(weeks[1].entries.map((e) => [e.title, e.dayOffset]), [["Mon", 0], ["Tue", 1]]);
  assert.deepEqual(localCalendarDate(weeks[1].weekStart), { year: 2026, month: 11, day: 2 });
});

test("delete-week day range: Mon to Sat of the row before, Sunday of the row after", () => {
  const ranges = mealWeekStoredRanges({ year: 2026, month: 11, day: 30 });
  assert.deepEqual(ranges, [
    { sunday: { year: 2026, month: 11, day: 29 }, offsets: [1, 2, 3, 4, 5, 6] },
    { sunday: { year: 2026, month: 12, day: 6 }, offsets: [0] },
  ]);
});

test("setting a meal on a Sunday writes the row of that Sunday at offset 0, making it when missing", () => {
  const out = withMealOnDay([], "2026-12-06", { slot: "Dinner", title: "Roast", recipeId: null });
  assert.equal(out.length, 1);
  assert.deepEqual(localCalendarDate(out[0].weekStart), { year: 2026, month: 12, day: 6 });
  assert.deepEqual(out[0].entries.map((e) => [e.dayOffset, e.slot, e.title]), [[0, "Dinner", "Roast"]]);
  // A Wednesday goes into the Sunday before it (a new row here), replacing the same slot.
  const wed = withMealOnDay(out, "2026-12-16", { slot: "Dinner", title: "Soup", recipeId: "r" });
  assert.equal(wed.length, 2);
  const again = withMealOnDay(wed, "2026-12-16", { slot: "Dinner", title: "Tacos", recipeId: null });
  assert.deepEqual(again[1].entries.map((e) => [e.dayOffset, e.title]), [[3, "Tacos"]]);
});

test("clearing a meal removes only that slot of that day", () => {
  const plans = [row("a", 2026, 11, 29, [[1, "Dinner", "Mon"], [1, "Lunch", "Mon lunch"]])];
  const out = withoutMealOnDay(plans, "2026-11-30", "Dinner");
  assert.deepEqual(out[0].entries.map((e) => e.title), ["Mon lunch"]);
  assert.equal(withoutMealOnDay([], "2026-11-30", "Dinner").length, 0);
});

test("deleting a week clears both rows' days, drops its own empty row, keeps the next week's row", () => {
  const own = row("a", 2026, 11, 29, [[0, "Dinner", "belongs to last week"], [1, "Dinner", "Mon"], [6, "Lunch", "Sat"]]);
  const next = row("b", 2026, 12, 6, [[0, "Dinner", "Sun end"], [2, "Dinner", "next week"]]);
  const out = withoutMondayWeek([own, next], "2026-11-30");
  assert.deepEqual(out.map((p) => [p.id, p.entries.map((e) => e.title)]), [["a", ["belongs to last week"]], ["b", ["next week"]]]);
  // Own row empty afterwards, and the Sunday row emptied by this delete: both go.
  const only = withoutMondayWeek([row("a", 2026, 11, 29, [[1, "Dinner", "Mon"]]), row("b", 2026, 12, 6, [[0, "Dinner", "Sun end"]])], "2026-11-30");
  assert.deepEqual(only, []);
});

// Vision's probe (pass 1): week Nov 30 planned with Plan a week (row Nov 29), a Monday and a Sunday Dec 6 dinner.
function probePlans(): MealPlanView[] {
  let plans: MealPlanView[] = [row("a", 2026, 11, 29, [])];
  plans = withMealOnDay(plans, "2026-11-30", { slot: "Dinner", title: "Tacos", recipeId: null });
  return withMealOnDay(plans, "2026-12-06", { slot: "Dinner", title: "Roast", recipeId: null });
}

test("clearing the only Sunday meal does not make an empty next week", () => {
  const plans = probePlans();
  assert.deepEqual(keys(mondayWeekViews(plans)), ["2026-11-30"]);
  const out = withoutMealOnDay(plans, "2026-12-06", "Dinner");
  assert.deepEqual(keys(mondayWeekViews(out)), ["2026-11-30"]);
  assert.equal(out.length, 1);
  assert.deepEqual(withoutMealOnDay([row("s", 2026, 12, 6, [[0, "Dinner", "Roast"]])], "2026-12-06", "Dinner"), []);
});

test("deleting the Nov 30 week leaves no Dec 7 week", () => {
  assert.deepEqual(keys(mondayWeekViews(withoutMondayWeek(probePlans(), "2026-11-30"))), []);
});

test("a next week planned empty on purpose survives deleting the week before it", () => {
  const plans = [row("a", 2026, 11, 29, [[1, "Dinner", "Mon"]]), row("b", 2026, 12, 6, [])];
  assert.deepEqual(keys(mondayWeekViews(withoutMondayWeek(plans, "2026-11-30"))), ["2026-12-07"]);
});
