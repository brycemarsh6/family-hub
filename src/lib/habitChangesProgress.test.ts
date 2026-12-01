import test from "node:test";
import assert from "node:assert/strict";
import { applyHabitChange, type HabitRowState } from "./habitChanges";

// Covers habitChanges.ts (the period count `progress` a check or uncheck moves);
// the rest of the reducer is pinned in habitChanges.test.ts. Run with `npm test`.

const progress = (count: number) => ({ count, target: 3, label: "this week", doneToday: false });

const row = (over: Partial<HabitRowState> = {}): HabitRowState => ({
  id: "h1",
  sharing: "each",
  viewerId: "me",
  doneToday: false,
  skippedToday: false,
  carriedFrom: null,
  dueState: "open",
  participants: [{ userId: "me", done: false, skipped: false }],
  ...over,
});

test("a check adds one to the count", () => {
  const [out] = applyHabitChange([row({ progress: progress(1) })], { type: "check", habitId: "h1" });
  assert.equal(out.progress?.count, 2);
  assert.equal(out.progress?.target, 3);
});

test("an uncheck takes one off the count", () => {
  const done = row({ doneToday: true, progress: progress(2), participants: [{ userId: "me", done: true, skipped: false }] });
  const [out] = applyHabitChange([done], { type: "uncheck", habitId: "h1" });
  assert.equal(out.progress?.count, 1);
});

test("the count never goes below zero", () => {
  const done = row({ doneToday: true, progress: progress(0), participants: [{ userId: "me", done: true, skipped: false }] });
  const [out] = applyHabitChange([done], { type: "uncheck", habitId: "h1" });
  assert.equal(out.progress?.count, 0);
});

test("skip and unskip leave the count alone", () => {
  const [skipped] = applyHabitChange([row({ progress: progress(1) })], { type: "skip", habitId: "h1" });
  assert.equal(skipped.progress?.count, 1);
  const [back] = applyHabitChange([skipped], { type: "unskip", habitId: "h1" });
  assert.equal(back.progress?.count, 1);
});

test("a check that changes nothing (already skipped) leaves the count alone", () => {
  const [out] = applyHabitChange([row({ skippedToday: true, progress: progress(1) })], { type: "check", habitId: "h1" });
  assert.equal(out.progress?.count, 1);
});

test("a row with no progress gets none", () => {
  const [out] = applyHabitChange([row()], { type: "check", habitId: "h1" });
  assert.equal("progress" in out, false);
  const [none] = applyHabitChange([row({ progress: null })], { type: "check", habitId: "h1" });
  assert.equal(none.progress, null);
});

test("an Each check for someone else does not move the viewer's count", () => {
  const two = row({ progress: progress(1), participants: [{ userId: "me", done: false, skipped: false }, { userId: "kid", done: false, skipped: false }] });
  const [out] = applyHabitChange([two], { type: "check", habitId: "h1", userId: "kid" });
  assert.equal(out.progress?.count, 1);
});
