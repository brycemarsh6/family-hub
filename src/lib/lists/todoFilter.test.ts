// Tests for To-do's People filter rule (mission 117). Pure functions only.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  filterTodoGroups,
  filterTodoTasks,
  filteredTodoCounts,
  todoFilterCount,
  todoHiddenPeople,
  todoShownPeople,
  todoTaskShown,
  todoToggleFrom,
  todoToggleHidden,
  type TodoCountTask,
} from "./todoFilter";
import { todoCounts } from "./todoGroups";
import { todoShowingNames } from "../listVocabulary";

const PEOPLE = ["a", "b", "c"];
const task = (...ids: string[]) => ({ people: ids.map((userId) => ({ userId })) });

test("hidden people: Everyone with nothing saved hides nobody", () => {
  assert.deepEqual(todoHiddenPeople(null, null, PEOPLE), []);
});

test("hidden people: a face with nothing saved hides everyone but the face", () => {
  assert.deepEqual(todoHiddenPeople(null, "b", PEOPLE), ["a", "c"]);
});

test("hidden people: saved nobody under a face stays nobody", () => {
  assert.deepEqual(todoHiddenPeople([], "b", PEOPLE), []);
});

test("hidden people: a saved id that is not a household person is dropped", () => {
  assert.deepEqual(todoHiddenPeople(["a", "gone"], null, PEOPLE), ["a"]);
});

test("hidden people: a face that is not in the list hides everyone", () => {
  assert.deepEqual(todoHiddenPeople(null, "ghost", PEOPLE), ["a", "b", "c"]);
});

test("task shown: nobody on it shows even with everyone hidden", () => {
  assert.equal(todoTaskShown(task(), PEOPLE), true);
});

test("task shown: several people shows if any one is shown", () => {
  assert.equal(todoTaskShown(task("a", "b"), ["a"]), true);
  assert.equal(todoTaskShown(task("a", "b"), ["a", "b"]), false);
});

test("task shown: hidden when all its people are hidden", () => {
  assert.equal(todoTaskShown(task("a"), ["a"]), false);
});

test("task shown: a person never hidden by the live rule shows", () => {
  const hidden = todoHiddenPeople(["a", "gone"], null, PEOPLE);
  assert.equal(todoTaskShown(task("gone"), hidden), true);
});

test("filterTodoGroups drops an emptied group and keeps order", () => {
  const groups = [
    { key: "overdue", tasks: [task("a")] },
    { key: "today", tasks: [task("b"), task("a", "b")] },
    { key: "later", tasks: [task("c")] },
  ];
  const kept = filterTodoGroups(groups, ["a"]);
  assert.deepEqual(kept.map((group) => group.key), ["today", "later"]);
  assert.equal(kept[0].tasks.length, 2);
});

test("filterTodoGroups and filterTodoTasks return the same array when nothing is hidden", () => {
  const groups = [{ key: "today", tasks: [task("a")] }];
  assert.equal(filterTodoGroups(groups, []), groups);
  const flat = [task("a")];
  assert.equal(filterTodoTasks(flat, []), flat);
  assert.deepEqual(filterTodoTasks([task("a"), task("b")], ["a"]), [task("b")]);
});

test("filter count is 1 when anyone is hidden, else 0", () => {
  assert.equal(todoFilterCount([]), 0);
  assert.equal(todoFilterCount(["a"]), 1);
  assert.equal(todoFilterCount(["a", "b"]), 1);
});

test("shown people keep their order", () => {
  const people = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(todoShownPeople(people, ["b"]), [{ id: "a" }, { id: "c" }]);
  assert.deepEqual(todoShownPeople(people, []), people);
});

test("toggle adds and removes", () => {
  assert.deepEqual(todoToggleHidden([], "a"), ["a"]);
  assert.deepEqual(todoToggleHidden(["a", "b"], "a"), ["b"]);
});

test("filtered counts follow the filter, and match todoCounts when nothing is hidden", () => {
  const today = { year: 2026, month: 12, day: 4 };
  const day = (d: number) => new Date(Date.UTC(2026, 11, d));
  const tasks: TodoCountTask[] = [
    { dueDate: day(3), deadline: null, completedAt: null, people: [{ userId: "a" }] },
    { dueDate: day(4), deadline: null, completedAt: null, people: [{ userId: "b" }] },
    { dueDate: day(20), deadline: null, completedAt: null, people: [] },
    { dueDate: day(4), deadline: null, completedAt: day(4), people: [{ userId: "b" }] },
  ];
  assert.deepEqual(filteredTodoCounts(tasks, today, []), todoCounts(tasks, today));
  assert.deepEqual(filteredTodoCounts(tasks, today, ["a"]), { open: 2, todayAndOverdue: 1 });
  assert.deepEqual(filteredTodoCounts(tasks, today, ["a", "b"]), { open: 1, todayAndOverdue: 0 });
});

test("showing names for 0, 1, 2 and 3 names", () => {
  assert.equal(todoShowingNames([]), "nobody");
  assert.equal(todoShowingNames(["Emily"]), "Emily");
  assert.equal(todoShowingNames(["Emily", "Sam"]), "Emily and Sam");
  assert.equal(todoShowingNames(["Emily", "Sam", "Alex"]), "Emily, Sam and Alex");
});

test("todoToggleFrom: Everyone with nothing saved starts from nobody hidden", () => {
  assert.deepEqual(todoToggleFrom(null, null, ["a", "b"], "a"), ["a"]);
});

test("todoToggleFrom: a face with nothing saved starts from everyone else hidden, so tapping another shows them", () => {
  assert.deepEqual(todoToggleFrom(null, "a", ["a", "b", "c"], "b"), ["c"]);
  assert.deepEqual(todoToggleFrom(null, "a", ["a", "b", "c"], "a"), ["b", "c", "a"]);
});

test("todoToggleFrom: a face with something saved toggles that list, not the starting one", () => {
  assert.deepEqual(todoToggleFrom(["b"], "a", ["a", "b", "c"], "c"), ["b", "c"]);
  assert.deepEqual(todoToggleFrom([], "a", ["a", "b", "c"], "b"), ["b"]);
});
