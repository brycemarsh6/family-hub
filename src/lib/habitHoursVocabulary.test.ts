// Pins habitHoursVocabulary.ts: the track and pace lists, the repairers and
// the limits the hours habit rules and editor share.

import { test } from "node:test";
import assert from "node:assert/strict";
import { HABIT_TRACKS, HOURS_LIMITS, LOG_SHEET_WORDS, PACE_DAYS, PACE_LABELS, TIME_LIMITS, TIME_UNITS, TIME_UNIT_LABELS, TRACK_LABELS, checkEntryMinutes, checkTimeTarget, checkWeeklyTarget, entryRefusal, hoursInitialOf, toHabitTrack, toPaceDays, toTimeUnit, unitFor } from "./habitHoursVocabulary";

test("the track and pace lists are pinned", () => {
  assert.deepEqual([...HABIT_TRACKS], ["checks", "hours"]);
  assert.deepEqual([...PACE_DAYS], ["monsat", "every"]);
});

test("toHabitTrack repairs anything unknown to checks", () => {
  assert.equal(toHabitTrack("hours"), "hours");
  assert.equal(toHabitTrack("checks"), "checks");
  for (const odd of ["Hours", "", null, undefined, 3]) assert.equal(toHabitTrack(odd), "checks");
});

test("toPaceDays repairs anything unknown to monsat", () => {
  assert.equal(toPaceDays("every"), "every");
  assert.equal(toPaceDays("monsat"), "monsat");
  for (const odd of ["daily", "", null, undefined, 7]) assert.equal(toPaceDays(odd), "monsat");
});

test("the limits are pinned", () => {
  assert.deepEqual(
    { ...HOURS_LIMITS },
    { entryStep: 30, entryGrain: 15, entryMin: 30, entryMax: 720, entryDefault: 60, targetMinHours: 1, targetMaxHours: 80, targetDefaultHours: 5, paceStep: 15, chips: [30, 60, 120] },
  );
});

test("unitFor: hour up to and including one hour, else hours", () => {
  assert.equal(unitFor(30), "hour");
  assert.equal(unitFor(60), "hour");
  assert.equal(unitFor(90), "hours");
  assert.equal(unitFor(0), "hours");
});

test("checkTimeTarget: an hours goal is whole hours from 1 to 80 and a known unit and pace, answered in minutes", () => {
  assert.deepEqual(checkTimeTarget(360, "hours", "every"), { weeklyMinutes: 360, timeUnit: "hours", paceDays: "every" });
  assert.deepEqual(checkTimeTarget(4800, "hours", "monsat"), { weeklyMinutes: 4800, timeUnit: "hours", paceDays: "monsat" });
  for (const bad of [0, 15, 30, 45, 90, 4860, 150.5, "360", null]) assert.deepEqual(checkTimeTarget(bad, "hours", "monsat"), { error: "Pick 1 to 80 hours a week." }, String(bad));
  assert.deepEqual(checkTimeTarget(360, "hours", "daily"), { error: "Pick which days to count." });
  assert.deepEqual(checkTimeTarget(360, "days", "monsat"), { error: "Pick hours or minutes." });
});

test("a minutes goal is 15 to 600 in 15-minute steps", () => {
  assert.deepEqual(checkWeeklyTarget(45, "minutes"), { weeklyMinutes: 45 });
  assert.deepEqual(checkWeeklyTarget(15, "minutes"), { weeklyMinutes: 15 });
  assert.deepEqual(checkWeeklyTarget(600, "minutes"), { weeklyMinutes: 600 });
  for (const bad of [0, 10, 20, 610, 615, 7.5, "45", null]) assert.deepEqual(checkWeeklyTarget(bad, "minutes"), { error: "Pick 15 to 600 minutes a week." }, String(bad));
  assert.deepEqual(checkTimeTarget(120, "minutes", "monsat"), { weeklyMinutes: 120, timeUnit: "minutes", paceDays: "monsat" });
});

test("toTimeUnit repairs anything unknown to hours", () => {
  assert.deepEqual([...TIME_UNITS], ["hours", "minutes"]);
  assert.equal(toTimeUnit("minutes"), "minutes");
  assert.equal(toTimeUnit("hours"), "hours");
  for (const odd of [null, undefined, "Minutes", "", 5]) assert.equal(toTimeUnit(odd), "hours");
});

test("the limits of each unit are pinned, and HOURS_LIMITS reads the hours ones", () => {
  assert.deepEqual({ ...TIME_LIMITS.hours, chips: [...TIME_LIMITS.hours.chips] }, { entryStep: 30, entryGrain: 15, entryMin: 30, entryMax: 720, entryDefault: 60, targetStep: 60, targetMin: 60, targetMax: 4800, targetDefault: 300, paceStep: 15, chips: [30, 60, 120] });
  assert.deepEqual({ ...TIME_LIMITS.minutes, chips: [...TIME_LIMITS.minutes.chips] }, { entryStep: 5, entryGrain: 5, entryMin: 5, entryMax: 720, entryDefault: 30, targetStep: 15, targetMin: 15, targetMax: 600, targetDefault: 60, paceStep: 5, chips: [15, 30, 45, 60] });
  assert.equal(HOURS_LIMITS.targetMaxHours * 60, TIME_LIMITS.hours.targetMax);
});

test("every track and pace has its words", () => {
  for (const track of HABIT_TRACKS) assert.ok(TRACK_LABELS[track].label && TRACK_LABELS[track].hint);
  for (const days of PACE_DAYS) assert.ok(PACE_LABELS[days].label && PACE_LABELS[days].hint);
  assert.equal(TRACK_LABELS.hours.hint, "Log time toward a weekly goal");
  assert.equal(TRACK_LABELS.hours.label, "Time");
  assert.deepEqual({ ...TIME_UNIT_LABELS }, { hours: "Hours", minutes: "Minutes" });
  assert.equal(PACE_LABELS.monsat.hint, "Skip Sundays");
});

test("Edit opens a time habit as Time with its own goal, unit and pace, anything else as Checks", () => {
  assert.deepEqual(hoursInitialOf({ weeklyMinutes: 360, paceDays: "every" }), { track: "hours", weeklyMinutes: 360, paceDays: "every", timeUnit: "hours" });
  assert.deepEqual(hoursInitialOf({ weeklyMinutes: 75, paceDays: "every", timeUnit: "minutes" }), { track: "hours", weeklyMinutes: 75, paceDays: "every", timeUnit: "minutes" });
  assert.deepEqual(hoursInitialOf(null), { track: "checks", weeklyMinutes: null, paceDays: null, timeUnit: null });
});

test("the log sheet words", () => {
  assert.equal(LOG_SHEET_WORDS.title("Calling"), "Add time to Calling");
  assert.equal(LOG_SHEET_WORDS.button("1½ hours"), "Add 1½ hours");
  assert.equal(LOG_SHEET_WORDS.afterThis("3½ of 6 hours this week"), "After this: 3½ of 6 hours this week");
});

test("checkEntryMinutes on hours: half an hour to 12 hours in quarter hours", () => {
  for (const ok of [30, 45, 60, 75, 720]) assert.equal(checkEntryMinutes(ok, "hours"), true, String(ok));
  for (const bad of [15, 5, 0, 40, 735, 750, 60.5, "60", null, NaN]) assert.equal(checkEntryMinutes(bad, "hours"), false, String(bad));
  assert.equal(entryRefusal("hours"), "Pick a time from half an hour to 12 hours, in quarter hours.");
});

test("checkEntryMinutes on minutes: 5 minutes to 12 hours in 5-minute steps", () => {
  for (const ok of [5, 15, 20, 45, 610, 720]) assert.equal(checkEntryMinutes(ok, "minutes"), true, String(ok));
  for (const bad of [0, 7, 3, 725, 5.5, "5", null, NaN]) assert.equal(checkEntryMinutes(bad, "minutes"), false, String(bad));
  assert.equal(entryRefusal("minutes"), "Pick a time from 5 minutes to 12 hours, in 5-minute steps.");
});
