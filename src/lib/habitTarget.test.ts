// Pins habitTarget.ts: what a step may set as a habit's weekly target, and what
// target a habit shows.

import { test } from "node:test";
import assert from "node:assert/strict";
import { HABIT_TIMES_LIMITS, timesRangeMessage } from "./habitVocabulary";
import { HOURS_LIMITS, checkTimeTarget, checkWeeklyTarget } from "./habitHoursVocabulary";
import { TARGET_INVALID, TARGET_NOT_CHANGEABLE, checkHabitTarget, habitTargetOf, startingTarget, stepTarget, switchTimeUnit, targetAfterUnitSwitch, targetStepperValue, weeklyTargetRange, type HabitTargetFacts } from "./habitTarget";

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
  assert.deepEqual(checkHabitTarget({ weeklyMinutes: 600 }, hours), { weeklyMinutes: 600 });
  assert.deepEqual(checkHabitTarget({ weeklyMinutes: HOURS_LIMITS.targetMaxHours * 60 }, hours), { weeklyMinutes: 4800 });
  for (const bad of [0, 30, 90, 4860, 450.5, "300"]) assert.ok("error" in checkHabitTarget({ weeklyMinutes: bad }, hours), String(bad));
});

test("a minutes habit takes 15 to 600 in 15s, judged by its own unit", () => {
  const minutes: HabitTargetFacts = { track: "hours", timeUnit: "minutes", spec: { schedule: "weekly", times: 1 } };
  assert.deepEqual(checkHabitTarget({ weeklyMinutes: 45 }, minutes), { weeklyMinutes: 45 });
  assert.deepEqual(checkHabitTarget({ weeklyMinutes: 600 }, minutes), { weeklyMinutes: 600 });
  assert.deepEqual(checkHabitTarget({ weeklyMinutes: 7 }, minutes), { error: "Pick 15 to 600 minutes a week." });
  assert.deepEqual(checkHabitTarget({ weeklyMinutes: 615 }, minutes), { error: "Pick 15 to 600 minutes a week." });
});

test("a request for the wrong kind of habit, or a non-object, is refused", () => {
  assert.deepEqual(checkHabitTarget({ weeklyMinutes: 300 }, weekly), { error: TARGET_INVALID });
  assert.deepEqual(checkHabitTarget({ times: 3 }, hours), { error: TARGET_INVALID });
  for (const raw of [null, undefined, 3, "x", [1]]) assert.deepEqual(checkHabitTarget(raw, weekly), { error: TARGET_INVALID });
});

test("habitTargetOf reads the stepper's start from the schedule or the hours goal", () => {
  assert.deepEqual(habitTargetOf({ spec: { schedule: "weekly", times: 4 } }), { track: "checks", period: "week", times: 4 });
  assert.deepEqual(habitTargetOf({ spec: { schedule: "monthly", times: 2 } }), { track: "checks", period: "month", times: 2 });
  assert.deepEqual(habitTargetOf({ spec: { schedule: "daily" } }), { track: "checks", period: "day", times: 1 });
  assert.deepEqual(habitTargetOf({ spec: { schedule: "weekly", times: 1 }, hours: { targetMinutes: 600 } }), { track: "hours", timeUnit: "hours", weeklyMinutes: 600 });
  assert.deepEqual(habitTargetOf({ spec: null, hours: { targetMinutes: 75, timeUnit: "minutes" } }), { track: "hours", timeUnit: "minutes", weeklyMinutes: 75 });
  assert.equal(habitTargetOf({ spec: { schedule: "weekdays", days: [1] } }), null);
  assert.equal(habitTargetOf({ spec: null }), null);
});

test("the stepper range is the unit's goal range in minutes", () => {
  assert.deepEqual(weeklyTargetRange("hours"), { min: 60, max: 4800, step: 60 });
  assert.deepEqual(weeklyTargetRange("minutes"), { min: 15, max: 600, step: 15 });
});

test("the count's range message is one sentence for both rules", () => {
  assert.equal(timesRangeMessage(7), "Pick how many times, from 1 to 7.");
  assert.deepEqual(checkHabitTarget({ times: 8 }, weekly), { error: timesRangeMessage(7) });
  assert.deepEqual(checkHabitTarget({ times: 32 }, monthly), { error: timesRangeMessage(31) });
});

test("the weekly goal check stands alone and the pace check builds on it", () => {
  assert.deepEqual(checkWeeklyTarget(360, "hours"), { weeklyMinutes: 360 });
  for (const bad of [0, 4860, 150, "360", null]) assert.deepEqual(checkWeeklyTarget(bad, "hours"), { error: "Pick 1 to 80 hours a week." }, String(bad));
  assert.deepEqual(checkTimeTarget(360, "hours", "every"), { weeklyMinutes: 360, timeUnit: "hours", paceDays: "every" });
  assert.deepEqual(checkTimeTarget(0, "hours", "daily"), { error: "Pick 1 to 80 hours a week." });
});

test("switching Count in keeps the same time where it fits", () => {
  assert.equal(switchTimeUnit(120, "hours"), 120, "minutes to hours: 120 min is 2 hours");
  assert.equal(switchTimeUnit(75, "hours"), 60, "75 min rounds to 1 hour");
  assert.equal(switchTimeUnit(30, "hours"), 60, "30 min is at least 1 hour");
  assert.equal(switchTimeUnit(15, "hours"), 60);
  assert.equal(switchTimeUnit(600, "hours"), 600);
  assert.equal(switchTimeUnit(180, "minutes"), 180, "3 hours is 180 min");
  assert.equal(switchTimeUnit(720, "minutes"), 600, "12 hours stops at 600 min");
  assert.equal(switchTimeUnit(4800, "minutes"), 600);
  assert.equal(switchTimeUnit(60, "minutes"), 60);
});

test("startingTarget: the unit's default with no goal, else the goal (whole hours for hours, exact for minutes)", () => {
  assert.equal(startingTarget(null, "hours"), 300);
  assert.equal(startingTarget(undefined, "minutes"), 60);
  assert.equal(startingTarget(390, "hours"), 420, "6½ hours opens on the nearest whole hour");
  assert.equal(startingTarget(75, "minutes"), 75, "a 75-minute goal is never rounded");
  assert.equal(startingTarget(9000, "hours"), 4800);
  assert.equal(startingTarget(5, "minutes"), 15);
});

test("stepTarget: one tap moves by the unit's step and stops at its ends", () => {
  assert.equal(stepTarget(300, 1, "hours"), 360);
  assert.equal(stepTarget(60, -1, "hours"), 60);
  assert.equal(stepTarget(4800, 1, "hours"), 4800);
  assert.equal(stepTarget(75, 1, "minutes"), 90);
  assert.equal(stepTarget(15, -1, "minutes"), 15);
  assert.equal(stepTarget(600, 1, "minutes"), 600);
});

test("targetStepperValue: whole hours for hours, the minutes themselves for minutes", () => {
  assert.equal(targetStepperValue(300, "hours"), 5);
  assert.equal(targetStepperValue(75, "minutes"), 75);
});

test("targetAfterUnitSwitch: a goal nobody chose starts at the new unit's default, the person's own converts", () => {
  assert.equal(targetAfterUnitSwitch(300, "minutes", false), 60, "a new habit's first default 300 does not become 300 minutes");
  assert.equal(targetAfterUnitSwitch(60, "hours", false), 300);
  assert.equal(targetAfterUnitSwitch(120, "minutes", true), 120, "a stored 2-hour habit reads 120 min");
  assert.equal(targetAfterUnitSwitch(75, "hours", true), 60);
});
