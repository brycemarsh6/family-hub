// Tests for habitGoalFiling.ts: the rules for filing an existing habit under a goal.

import { test } from "node:test";
import assert from "node:assert/strict";
import { HABIT_ALREADY_UNDER_GOAL, HABIT_GOAL_HABIT_GONE, HABIT_PRIVATE_GOAL_SHARED, habitFilingRefusal } from "./habitGoalFiling";

const ok = { habitFound: true, habitEditable: true, alreadyUnderGoal: false, habitIsPrivate: false, goalIsPrivate: false };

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

test("a private habit is refused under a goal others can see", () => {
  assert.equal(habitFilingRefusal({ ...ok, habitIsPrivate: true }), HABIT_PRIVATE_GOAL_SHARED);
});

test("a private habit may go under a private goal, and a shared habit under either", () => {
  assert.equal(habitFilingRefusal({ ...ok, habitIsPrivate: true, goalIsPrivate: true }), null);
  assert.equal(habitFilingRefusal({ ...ok, goalIsPrivate: true }), null);
});
