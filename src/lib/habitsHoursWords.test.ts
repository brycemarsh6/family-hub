// Pins the unit words of habitsHours.ts (formatHours, formatAmount, formatTime,
// timeAWeek) for both units (mission 127). The sibling habitsHours.test.ts
// pins the row view, the goal-plan view and the stats data built on them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAmount, formatHours, formatTime, timeAWeek } from "./habitsHours";

test("formatHours: whole hours plus quarters, under an hour as the fraction alone", () => {
  assert.equal(formatHours(0), "0");
  assert.equal(formatHours(15), "¼");
  assert.equal(formatHours(30), "½");
  assert.equal(formatHours(45), "¾");
  assert.equal(formatHours(60), "1");
  assert.equal(formatHours(90), "1½");
  assert.equal(formatHours(105), "1¾");
  assert.equal(formatHours(600), "10");
  assert.equal(formatHours(690), "11½");
});

test("formatAmount: minutes under an hour, else hours with the right unit", () => {
  assert.equal(formatAmount(30, "hours"), "30 min");
  assert.equal(formatAmount(60, "hours"), "1 hour");
  assert.equal(formatAmount(90, "hours"), "1½ hours");
  assert.equal(formatAmount(120, "hours"), "2 hours");
  assert.equal(formatAmount(720, "hours"), "12 hours");
});

test("timeAWeek: Manage's line, singular at one hour (decision 199)", () => {
  assert.equal(timeAWeek(360, "hours"), "6 hours a week");
  assert.equal(timeAWeek(60, "hours"), "1 hour a week");
});

test("minutes words: '120 min a week', amounts always in min, never a quarter", () => {
  assert.equal(timeAWeek(120, "minutes"), "120 min a week");
  assert.equal(timeAWeek(15, "minutes"), "15 min a week");
  assert.equal(formatAmount(20, "minutes"), "20 min");
  assert.equal(formatAmount(90, "minutes"), "90 min");
  assert.equal(formatAmount(720, "minutes"), "720 min");
  assert.equal(formatTime(20, "minutes"), "20");
  assert.notEqual(formatTime(20, "minutes"), "¼");
  assert.equal(formatTime(20, "hours"), "¼", "an hours habit keeps its quarters");
});
