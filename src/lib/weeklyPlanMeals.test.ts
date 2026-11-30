// Pins weeklyPlanMeals.ts: the Monday to Sunday view over the Meal Plan's
// stored Sunday weeks, the prep list and its title.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mealKey, mealWeekDays, parseMealKeys, prepChoices, prepDefaultDay, prepTitle, readStoredMealKeys, stitchMealWeek, storeMealKeys, type MealEntry } from "./weeklyPlanMeals";
import { formatCalendarDate, type CalendarDate } from "./householdDate";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
const entry = (id: string, dayOffset: number, slot: string, title: string): MealEntry => ({ id, dayOffset, slot, title, recipeId: null });

test("a week from Monday 2026-11-30 runs to Dec 6; Mon to Sat are in the Nov 29 stored week, Sunday in the Dec 6 one", () => {
  const days = mealWeekDays(d(2026, 11, 30));
  assert.deepEqual(days.map((day) => day.dateKey), ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
  assert.deepEqual(days.slice(0, 6).map((day) => formatCalendarDate(day.sunday)), Array(6).fill("2026-11-29"));
  assert.deepEqual(days.slice(0, 6).map((day) => day.storedOffset), [1, 2, 3, 4, 5, 6]);
  assert.equal(formatCalendarDate(days[6].sunday), "2026-12-06");
  assert.equal(days[6].storedOffset, 0);
});

test("a week crossing a month and a year end", () => {
  const days = mealWeekDays(d(2026, 12, 28));
  assert.deepEqual(days.map((day) => day.dateKey), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.equal(formatCalendarDate(days[0].sunday), "2026-12-27");
  assert.equal(formatCalendarDate(days[6].sunday), "2027-01-03");
  assert.equal(days[6].storedOffset, 0);
});

test("the daylight saving weeks keep seven calendar days", () => {
  const fall = mealWeekDays(d(2026, 11, 2));
  assert.deepEqual(fall.map((day) => day.dateKey), ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08"]);
  assert.equal(formatCalendarDate(fall[0].sunday), "2026-11-01");
  assert.equal(formatCalendarDate(fall[6].sunday), "2026-11-08");
  const spring = mealWeekDays(d(2026, 3, 9));
  assert.deepEqual(spring.map((day) => day.dateKey), ["2026-03-09", "2026-03-10", "2026-03-11", "2026-03-12", "2026-03-13", "2026-03-14", "2026-03-15"]);
  assert.equal(formatCalendarDate(spring[0].sunday), "2026-03-08");
  assert.equal(formatCalendarDate(spring[6].sunday), "2026-03-15");
});

test("stitching reads Mon to Sat from one plan and Sunday from the next, and drops the Sunday before Monday", () => {
  const monday = d(2026, 11, 30);
  const first = { sunday: d(2026, 11, 29), entries: [entry("a", 0, "Dinner", "Sunday before"), entry("b", 1, "Dinner", "Mon dinner"), entry("c", 6, "Lunch", "Sat lunch")] };
  const second = { sunday: d(2026, 12, 6), entries: [entry("d", 0, "Dinner", "Sun dinner"), entry("e", 3, "Dinner", "next week")] };
  const out = stitchMealWeek(monday, [first, second]);
  assert.deepEqual(out.map((e) => [e.id, e.dayOffset]), [["b", 0], ["c", 5], ["d", 6]]);
});

test("stitching handles a missing plan", () => {
  const monday = d(2026, 11, 30);
  assert.deepEqual(stitchMealWeek(monday, []), []);
  const onlyNext = stitchMealWeek(monday, [{ sunday: d(2026, 12, 6), entries: [entry("d", 0, "Dinner", "Sun dinner")] }]);
  assert.deepEqual(onlyNext.map((e) => [e.id, e.dayOffset]), [["d", 6]]);
  const onlyFirst = stitchMealWeek(monday, [{ sunday: d(2026, 11, 29), entries: [entry("b", 1, "Dinner", "Mon dinner")] }]);
  assert.deepEqual(onlyFirst.map((e) => [e.id, e.dayOffset]), [["b", 0]]);
});

test("the prep list leaves out quick picks in any case, and orders by day then slot", () => {
  const monday = d(2026, 11, 30);
  const entries = [
    entry("1", 2, "Dinner", "Tacos"),
    entry("2", 0, "Dinner", "Soup"),
    entry("3", 0, "Breakfast", "  Oats "),
    entry("4", 1, "Dinner", "LEFTOVERS"),
    entry("5", 3, "Lunch", "takeout"),
    entry("6", 4, "Dinner", " Eating Out "),
    entry("7", 2, "Lunch", "Salad"),
  ];
  const choices = prepChoices(entries, monday);
  assert.deepEqual(choices.map((c) => c.mealKey), ["2026-11-30:Breakfast", "2026-11-30:Dinner", "2026-12-02:Lunch", "2026-12-02:Dinner"]);
  assert.deepEqual(choices.map((c) => c.title), ["Oats", "Soup", "Salad", "Tacos"]);
});

test("a meal key round trips through parseMealKeys", () => {
  const monday = d(2026, 11, 30);
  const key = mealKey("2026-12-06", "Dinner");
  assert.equal(key, "2026-12-06:Dinner");
  assert.deepEqual(parseMealKeys([key, mealKey("2026-11-30", "Snacks")], monday), [key, "2026-11-30:Snacks"]);
});

test("parseMealKeys refuses the wrong week, an unknown slot, a duplicate, empty, 29 keys and a non-array", () => {
  const monday = d(2026, 11, 30);
  assert.equal(parseMealKeys(["2026-12-07:Dinner"], monday), null);
  assert.equal(parseMealKeys(["2026-11-29:Dinner"], monday), null);
  assert.equal(parseMealKeys(["2026-11-30:Brunch"], monday), null);
  assert.equal(parseMealKeys(["2026-11-30"], monday), null);
  assert.equal(parseMealKeys(["2026-11-30:Dinner", "2026-11-30:Dinner"], monday), null);
  assert.equal(parseMealKeys([], monday), null);
  assert.equal(parseMealKeys("2026-11-30:Dinner", monday), null);
  assert.equal(parseMealKeys([5], monday), null);
  assert.equal(parseMealKeys(null, monday), null);
  const all = mealWeekDays(monday).flatMap((day) => ["Breakfast", "Lunch", "Dinner", "Snacks"].map((slot) => mealKey(day.dateKey, slot)));
  assert.equal(all.length, 28);
  assert.equal(parseMealKeys(all, monday)?.length, 28);
  assert.equal(parseMealKeys([...all, "2026-11-30:Dinner"], monday), null);
});

test("the prep title lists the meals in the order given", () => {
  assert.equal(prepTitle(["Soup", "Tacos"]), "Prep: Soup, Tacos");
  assert.equal(prepTitle(["Soup"]), "Prep: Soup");
});

test("the prep starts on the earliest picked day, whatever order the meals come in", () => {
  const monday = d(2026, 11, 30);
  const entries = [
    { id: "a", dayOffset: 3, slot: "Breakfast", title: "Oats", recipeId: null },
    { id: "b", dayOffset: 2, slot: "Dinner", title: "Salmon", recipeId: null },
    { id: "c", dayOffset: 2, slot: "Lunch", title: "Wrap", recipeId: null },
  ];
  const choices = prepChoices(entries, monday);
  assert.equal(prepDefaultDay(choices), "2026-12-02");
  assert.equal(prepDefaultDay([...choices].reverse()), "2026-12-02");
  assert.equal(prepDefaultDay(choices.filter((choice) => choice.title === "Oats")), "2026-12-03");
});

test("no picked meals means no default day", () => {
  assert.equal(prepDefaultDay([]), null);
});

test("meal keys store one per line and read back the same", () => {
  const keys = ["2026-11-30:Dinner", "2026-12-01:Lunch"];
  assert.equal(storeMealKeys(keys), "2026-11-30:Dinner\n2026-12-01:Lunch");
  assert.deepEqual(readStoredMealKeys(storeMealKeys(keys)), keys);
  assert.equal(storeMealKeys([]), "");
});

test("empty or junk stored keys read as none, and only well-formed lines are kept", () => {
  assert.deepEqual(readStoredMealKeys(""), []);
  assert.deepEqual(readStoredMealKeys("junk\n\n2026-02-30:Dinner\n2026-11-30:dinner\n2026-11-30:Brunch"), []);
  assert.deepEqual(readStoredMealKeys("junk\n2026-11-30:Dinner\n"), ["2026-11-30:Dinner"]);
});
