// Pins habitTarget.ts: what a step may set as a habit's weekly target, and what
// target a habit shows.

import { test } from "node:test";
import assert from "node:assert/strict";
import { HABIT_TIMES_LIMITS, timesRangeMessage } from "./habitVocabulary";
import { HOURS_LIMITS, checkHoursTarget, checkWeeklyHours, clampWeeklyHours } from "./habitHoursVocabulary";
import { TARGET_INVALID, TARGET_NOT_CHANGEABLE, WEEKLY_HOURS_RANGE, checkHabitTarget, habitTargetOf, type HabitTargetFacts } from "./habitTarget";

const weekly: HabitTargetFacts = { track: "checks", spec: { schedule: "weekly", times: 3 } };
const monthly: HabitTargetFacts = { track: "checks", spec: { schedule: "monthly", times: 2 } };
const hours: HabitTargetFacts = { track: "hours", spec: { schedule: "weekly", times: 1 } };

test("a weekly habit takes 1 to 7 whole times and refuses 0, 8, a half and a string", () => {
  assert.deepEqual(checkHabitTarget({ times: 1 }, weekly), { times: 1 });
  assert.deepEqual(checkHabitTarget({ times: HABIT_TIMES_LIMITS.weekly }, weekly), { times: 7 });
  for (const bad of [0, 8, 2.5, "3", null, NaN]) assert.ok("error" in checkHabitTarget({ times: bad }, weekly), String(bad));
});

test("a monthly habit takes up to 31", () => {
  assert.deepEqual(checkHabitTarget({ times: 31 }, monthly), { times: 31 });
  assert.ok("error" in checkHabitTarget({ times: 32 }, monthly));
});

test("a daily, weekdays, every-other-week or unreadable habit has no count to change", () => {
  for (const spec of [{ schedule: "daily" as const }, { schedule: "weekdays" as const, days: [1, 3] as const }, null]) {
    assert.deepEqual(checkHabitTarget({ times: 2 }, { track: "checks", spec }), { error: TARGET_NOT_CHANGEABLE });
  }
});

test("an hours habit takes whole hours 1 to 80 as minutes and refuses the rest", () => {
  assert.deepEqual(checkHabitTarget({ weeklyHours: 10 }, hours), { weeklyMinutes: 600 });
  assert.deepEqual(checkHabitTarget({ weeklyHours: HOURS_LIMITS.targetMaxHours }, hours), { weeklyMinutes: 4800 });
  for (const bad of [0, 81, 7.5, "5"]) assert.ok("error" in checkHabitTarget({ weeklyHours: bad }, hours), String(bad));
});

test("a request for the wrong kind of habit, or a non-object, is refused", () => {
  assert.deepEqual(checkHabitTarget({ weeklyHours: 5 }, weekly), { error: TARGET_INVALID });
  assert.deepEqual(checkHabitTarget({ times: 3 }, hours), { error: TARGET_INVALID });
  for (const raw of [null, undefined, 3, "x", [1]]) assert.deepEqual(checkHabitTarget(raw, weekly), { error: TARGET_INVALID });
});

test("habitTargetOf reads the stepper's start from the schedule or the hours goal", () => {
  assert.deepEqual(habitTargetOf({ spec: { schedule: "weekly", times: 4 } }), { track: "checks", period: "week", times: 4 });
  assert.deepEqual(habitTargetOf({ spec: { schedule: "monthly", times: 2 } }), { track: "checks", period: "month", times: 2 });
  assert.deepEqual(habitTargetOf({ spec: { schedule: "daily" } }), { track: "checks", period: "day", times: 1 });
  assert.deepEqual(habitTargetOf({ spec: { schedule: "weekly", times: 1 }, hours: { targetMinutes: 600 } }), { track: "hours", weeklyHours: 10 });
  assert.equal(habitTargetOf({ spec: { schedule: "weekdays", days: [1] } }), null);
  assert.equal(habitTargetOf({ spec: null }), null);
});

test("the stepper range is the habit form's whole-hour range", () => {
  assert.deepEqual(WEEKLY_HOURS_RANGE, { min: 1, max: 80 });
});

test("the count's range message is one sentence for both rules", () => {
  assert.equal(timesRangeMessage(7), "Pick how many times, from 1 to 7.");
  assert.deepEqual(checkHabitTarget({ times: 8 }, weekly), { error: timesRangeMessage(7) });
  assert.deepEqual(checkHabitTarget({ times: 32 }, monthly), { error: timesRangeMessage(31) });
});

test("the weekly hours check stands alone and the pace check builds on it", () => {
  assert.deepEqual(checkWeeklyHours(6), { weeklyMinutes: 360 });
  for (const bad of [0, 81, 2.5, "6", null]) assert.deepEqual(checkWeeklyHours(bad), { error: "Pick 1 to 80 hours a week." }, String(bad));
  assert.deepEqual(checkHoursTarget(6, "every"), { weeklyMinutes: 360, paceDays: "every" });
  assert.deepEqual(checkHoursTarget(0, "daily"), { error: "Pick 1 to 80 hours a week." });
});

test("the hours clamp holds a number inside 1 to 80", () => {
  assert.equal(clampWeeklyHours(0), 1);
  assert.equal(clampWeeklyHours(6.5), 6.5);
  assert.equal(clampWeeklyHours(100), 80);
});
