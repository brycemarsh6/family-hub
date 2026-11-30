// Tests for habitGoalFiling.ts: the rules for filing an existing habit under a goal.

import { test } from "node:test";
import assert from "node:assert/strict";
import { HABIT_ALREADY_UNDER_GOAL, HABIT_GOAL_HABIT_GONE, habitFilingRefusal, planRepeatForHabit } from "./habitGoalFiling";

const ok = { habitFound: true, habitEditable: true, alreadyUnderGoal: false };

test("a habit you may edit and that is not yet under the goal can be filed", () => {
  assert.equal(habitFilingRefusal(ok), null);
});

test("a missing habit and one you may not edit answer the same words", () => {
  assert.equal(habitFilingRefusal({ ...ok, habitFound: false }), HABIT_GOAL_HABIT_GONE);
  assert.equal(habitFilingRefusal({ ...ok, habitEditable: false }), HABIT_GOAL_HABIT_GONE);
});

test("a habit already under the goal is refused", () => {
  assert.equal(habitFilingRefusal({ ...ok, alreadyUnderGoal: true }), HABIT_ALREADY_UNDER_GOAL);
});

test("the plan repeat follows the habit's schedule", () => {
  assert.deepEqual(planRepeatForHabit("daily", null), { timesPerPeriod: 1, period: "day" });
  assert.deepEqual(planRepeatForHabit("weekly", 3), { timesPerPeriod: 3, period: "week" });
  assert.deepEqual(planRepeatForHabit("monthly", 2), { timesPerPeriod: 2, period: "month" });
  assert.deepEqual(planRepeatForHabit("weekdays", null), { timesPerPeriod: 1, period: "week" });
});
