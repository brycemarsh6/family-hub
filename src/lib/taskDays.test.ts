import test from "node:test";
import assert from "node:assert/strict";
import { taskCalendarDay, taskOverdueDay } from "./taskDays";

const doItOn = new Date(Date.UTC(2026, 11, 2));
const deadline = new Date(Date.UTC(2026, 11, 4));

test("an existing task (a day, no deadline) sits exactly on its old day, not Due", () => {
  const result = taskCalendarDay({ dueDate: doItOn, deadline: null });
  assert.deepEqual(result, { day: doItOn, isDue: false });
  assert.equal(result?.day, doItOn);
});

test("a deadline-only task sits on the deadline day, marked Due", () => {
  assert.deepEqual(taskCalendarDay({ dueDate: null, deadline }), { day: deadline, isDue: true });
});

test("a task with both days sits on the Do it on day, not Due", () => {
  assert.deepEqual(taskCalendarDay({ dueDate: doItOn, deadline }), { day: doItOn, isDue: false });
});

test("a task with no day is not on the calendar", () => {
  assert.equal(taskCalendarDay({ dueDate: null, deadline: null }), null);
});

test("taskOverdueDay: deadline first, then the Do it on day, else none", () => {
  assert.equal(taskOverdueDay({ dueDate: doItOn, deadline }), deadline);
  assert.equal(taskOverdueDay({ dueDate: doItOn, deadline: null }), doItOn);
  assert.equal(taskOverdueDay({ dueDate: null, deadline }), deadline);
  assert.equal(taskOverdueDay({ dueDate: null, deadline: null }), null);
});
