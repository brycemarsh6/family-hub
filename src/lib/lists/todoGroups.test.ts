// Pins the To-do rules: the five groups for every case of the overdue rule,
// the card counts, the 7-day done window, and the row words. Dates are built
// only from CalendarDate and explicit instants, so the tests mean the same in
// any TZ.

import { test } from "node:test";
import assert from "node:assert/strict";
import { addCalendarDays, utcMidnightInstant, type CalendarDate } from "../householdDate";
import {
  groupTodos,
  recentlyDone,
  TODO_DONE_WINDOW_DAYS,
  TODO_GROUP_ORDER,
  todoCounts,
  todoDoneSince,
  todoDayLabel,
  todoDueTag,
  todoGroupOf,
  todoRowParts,
  type TodoGroupKey,
} from "./todoGroups";
import { TODO_GROUP_LABELS, openCountLabel } from "../listVocabulary";

// Wednesday, Nov 25, 2026.
const today: CalendarDate = { year: 2026, month: 11, day: 25 };
const at = (n: number): Date => utcMidnightInstant(addCalendarDays(today, n));

const doItOn = (n: number) => ({ dueDate: at(n), deadline: null });
const deadline = (n: number) => ({ dueDate: null, deadline: at(n) });
const both = (due: number, dead: number) => ({ dueDate: at(due), deadline: at(dead) });
const group = (task: { dueDate: Date | null; deadline: Date | null }) => todoGroupOf(task, today);

test("the group order is overdue, today, week, later, anytime", () => {
  assert.deepEqual(TODO_GROUP_ORDER, ["overdue", "today", "week", "later", "anytime"]);
});

test("a task with no days is anytime", () => {
  assert.equal(group({ dueDate: null, deadline: null }), "anytime");
});

test("Do it on only: past, today, +1, +6, +7", () => {
  assert.equal(group(doItOn(-1)), "overdue");
  assert.equal(group(doItOn(-30)), "overdue");
  assert.equal(group(doItOn(0)), "today");
  assert.equal(group(doItOn(1)), "week");
  assert.equal(group(doItOn(6)), "week");
  assert.equal(group(doItOn(7)), "later");
});

test("deadline only: past, today, +1, +6, +7", () => {
  assert.equal(group(deadline(-1)), "overdue");
  assert.equal(group(deadline(0)), "today");
  assert.equal(group(deadline(1)), "week");
  assert.equal(group(deadline(6)), "week");
  assert.equal(group(deadline(7)), "later");
});

test("both days, Do it on passed: deadline past is overdue, today is today, ahead follows the deadline", () => {
  assert.equal(group(both(-3, -1)), "overdue");
  assert.equal(group(both(-3, 0)), "today");
  assert.equal(group(both(-3, 4)), "week");
  assert.equal(group(both(-3, 20)), "later");
});

test("both days in the future: the soonest wins", () => {
  assert.equal(group(both(0, 21)), "today");
  assert.equal(group(both(2, 21)), "week");
  assert.equal(group(both(10, 3)), "week");
  assert.equal(group(both(10, 12)), "later");
  assert.equal(group(both(1, 0)), "today");
});

test("a deadline before Do it on: a passed deadline is overdue", () => {
  assert.equal(group(both(5, -2)), "overdue");
  assert.equal(group(both(0, -1)), "overdue");
});

test("a Do it on that passed with a later deadline is overdue only by the deadline rule", () => {
  // The plan's overdue rule is the deadline when there is one, so this is not overdue.
  assert.equal(group(both(-1, 3)), "week");
});

type T = { id: string; dueDate: Date | null; deadline: Date | null; completedAt: Date | null };
const task = (id: string, days: { dueDate: Date | null; deadline: Date | null }, completedAt: Date | null = null): T => ({
  id,
  ...days,
  completedAt,
});
const ids = (groups: { key: TodoGroupKey; tasks: T[] }[]) =>
  groups.map((g) => [g.key, g.tasks.map((t) => t.id)] as const);

test("groupTodos files open tasks in order and leaves empty groups out", () => {
  const tasks = [
    task("later", doItOn(30)),
    task("none", { dueDate: null, deadline: null }),
    task("done", doItOn(0), new Date(Date.UTC(2026, 10, 25, 12))),
    task("late", doItOn(-2)),
    task("today", doItOn(0)),
  ];
  assert.deepEqual(ids(groupTodos(tasks, today)), [
    ["overdue", ["late"]],
    ["today", ["today"]],
    ["later", ["later"]],
    ["anytime", ["none"]],
  ]);
});

test("groupTodos with no open tasks gives no groups", () => {
  assert.deepEqual(groupTodos([], today), []);
  assert.deepEqual(groupTodos([task("d", doItOn(0), new Date(0))], today), []);
});

test("inside a group: sorted by the placing day, ties and anytime keep input order", () => {
  const tasks = [
    task("w5", doItOn(5)),
    task("w2a", doItOn(2)),
    task("w2b", deadline(2)),
    task("w3", doItOn(3)),
    task("o-1", doItOn(-1)),
    task("o-9", deadline(-9)),
    task("o-4", doItOn(-4)),
    task("a2", { dueDate: null, deadline: null }),
    task("a1", { dueDate: null, deadline: null }),
  ];
  assert.deepEqual(ids(groupTodos(tasks, today)), [
    ["overdue", ["o-9", "o-4", "o-1"]],
    ["week", ["w2a", "w2b", "w3", "w5"]],
    ["anytime", ["a2", "a1"]],
  ]);
});

test("a task is sorted by the day that placed it, not its other day", () => {
  const tasks = [task("x", both(-3, 5)), task("y", doItOn(2))];
  assert.deepEqual(ids(groupTodos(tasks, today)), [["week", ["y", "x"]]]);
});

test("todoCounts counts open tasks and the open ones overdue or today", () => {
  const tasks = [
    task("a", doItOn(-1)),
    task("b", deadline(0)),
    task("c", doItOn(3)),
    task("d", { dueDate: null, deadline: null }),
    task("e", doItOn(-5), new Date(0)),
  ];
  assert.deepEqual(todoCounts(tasks, today), { open: 4, todayAndOverdue: 2 });
  assert.deepEqual(todoCounts([], today), { open: 0, todayAndOverdue: 0 });
});

test("the done window is 7 days", () => {
  assert.equal(TODO_DONE_WINDOW_DAYS, 7);
});

test("recentlyDone: exactly 7 days is in, just over is out, newest first, open tasks out", () => {
  const now = new Date(Date.UTC(2026, 10, 25, 18, 0, 0));
  const day = 24 * 60 * 60 * 1000;
  const items = [
    { id: "edge", completedAt: new Date(now.getTime() - 7 * day) },
    { id: "over", completedAt: new Date(now.getTime() - 7 * day - 1) },
    { id: "new", completedAt: new Date(now.getTime() - 1000) },
    { id: "mid", completedAt: new Date(now.getTime() - 3 * day) },
    { id: "open", completedAt: null },
  ];
  assert.deepEqual(
    recentlyDone(items, now).map((t) => t.id),
    ["new", "mid", "edge"],
  );
});

test("todoDayLabel: today, tomorrow, weekday for 2 to 6 days, then the dated form", () => {
  assert.equal(todoDayLabel(at(0), today), "Today");
  assert.equal(todoDayLabel(at(1), today), "Tomorrow");
  assert.equal(todoDayLabel(at(2), today), "Fri");
  assert.equal(todoDayLabel(at(6), today), "Tue");
  assert.equal(todoDayLabel(at(7), today), "Wed, Dec 2");
  assert.equal(todoDayLabel(at(-3), today), "Sun, Nov 22");
});

test("todoDayLabel writes the year when it is not this year", () => {
  assert.equal(todoDayLabel(at(40), today), "Mon, Jan 4, 2027");
  assert.equal(todoDayLabel(at(-330), today), "Tue, Dec 30, 2025");
});

test("todoDueTag", () => {
  assert.equal(todoDueTag(at(0), today), "Due today");
  assert.equal(todoDueTag(at(1), today), "Due tomorrow");
  assert.equal(todoDueTag(at(2), today), "Due Fri");
  assert.equal(todoDueTag(at(3), today), "Due Sat");
  assert.equal(todoDueTag(at(7), today), "Due Wed, Dec 2");
  assert.equal(todoDueTag(at(40), today), "Due Mon, Jan 4, 2027");
});

const people = [{ displayName: "Bryce" }, { displayName: "Sam" }];

test("todoRowParts: names joined, no days gives nulls", () => {
  assert.deepEqual(todoRowParts({ dueDate: null, deadline: null, people }, today), {
    names: "Bryce, Sam",
    doItOn: null,
    due: null,
    doItOnLate: false,
    dueLate: false,
  });
  assert.equal(todoRowParts({ dueDate: null, deadline: null, people: [] }, today).names, "");
});

test("todoRowParts: Do it on today is left out, another day is worded", () => {
  assert.equal(todoRowParts({ ...doItOn(0), people }, today).doItOn, null);
  assert.equal(todoRowParts({ ...doItOn(1), people }, today).doItOn, "Tomorrow");
  assert.equal(todoRowParts({ ...doItOn(-2), people }, today).doItOn, "Mon, Nov 23");
});

test("todoRowParts: a deadline gives the Due tag; each part is late on its own", () => {
  const dueFri = todoRowParts({ ...deadline(2), people }, today);
  assert.equal(dueFri.due, "Due Fri");
  assert.equal(dueFri.dueLate, false);
  assert.equal(dueFri.doItOnLate, false);
  const late = todoRowParts({ ...both(-3, -1), people }, today);
  assert.equal(late.doItOnLate, true);
  assert.equal(late.dueLate, true);
  assert.equal(late.due, "Due Tue, Nov 24");
  const onlyDoItOn = todoRowParts({ ...doItOn(-1), people }, today);
  assert.equal(onlyDoItOn.doItOnLate, true);
  assert.equal(onlyDoItOn.dueLate, false);
  const deadlineToday = todoRowParts({ ...deadline(0), people }, today);
  assert.equal(deadlineToday.doItOnLate, false);
  assert.equal(deadlineToday.dueLate, false);
});

test("todoRowParts: a passed Do it on with a deadline still ahead is not late and is left out", () => {
  const parts = todoRowParts({ ...both(-1, 3), people }, today);
  assert.equal(parts.doItOn, null);
  assert.equal(parts.due, "Due Sat");
  assert.equal(parts.doItOnLate, false);
  assert.equal(parts.dueLate, false);
});

test("todoRowParts: an overdue task still shows its passed Do it on day", () => {
  const parts = todoRowParts({ ...both(-3, -1), people }, today);
  assert.equal(parts.doItOn, "Sun, Nov 22");
  assert.equal(parts.doItOnLate, true);
});

test("todoRowParts: a deadline that passed, Do it on still ahead, only the deadline is late", () => {
  const parts = todoRowParts({ ...both(5, -2), people }, today);
  assert.equal(parts.doItOnLate, false);
  assert.equal(parts.dueLate, true);
});

test("todoDoneSince is 7 x 24 hours before now", () => {
  const now = new Date(Date.UTC(2026, 10, 25, 18, 0, 0));
  assert.equal(todoDoneSince(now).getTime(), now.getTime() - 7 * 24 * 60 * 60 * 1000);
});

test("the group labels use the app's words", () => {
  assert.deepEqual(TODO_GROUP_LABELS, {
    overdue: "Overdue",
    today: "Today",
    week: "This week",
    later: "Later",
    anytime: "Anytime",
  });
  assert.equal(openCountLabel(7), "7 open");
});
