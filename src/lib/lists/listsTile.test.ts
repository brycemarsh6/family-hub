// Pins listsTile.ts: which list a tile shows, the rows each size takes and the
// To-do counts. Run with `npm test`.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LISTS_TILE_ROWS,
  TODO_CHOICE,
  holdTodoRows,
  resolveTileList,
  showsNewItemLine,
  takeRows,
  tileListName,
  todoTileCounts,
  todoTileRows,
  type ListChoice,
} from "./listsTile";
import { canSeeList, visibleListsWhere, type ListAccessRow, type ListViewer } from "./access";
import { MANAGER_ROLES } from "../constants";
import { LISTS_TODO_CHOICE } from "../dashboardWidgetOptions";
import { EMPTY_TODO_TITLE, LISTS_WIDGET_WORDS, TODO_TITLE, type TodoGroupKey } from "../listVocabulary";

const lists: ListChoice[] = [
  { id: "l1", name: "Hardware store", color: "rust", icon: "wrench" },
  { id: "l2", name: "Trip", color: "blue", icon: "luggage" },
];

test("resolveTileList: no choice, todo, an unknown id all give todo", () => {
  assert.equal(resolveTileList(undefined, ["l1"]), "todo");
  assert.equal(resolveTileList("todo", ["l1"]), "todo");
  assert.equal(resolveTileList("gone", ["l1", "l2"]), "todo");
  assert.equal(resolveTileList("l1", []), "todo");
  assert.equal(TODO_CHOICE, "todo");
});

test("resolveTileList: a visible id is kept, and a private list is hidden only from others", () => {
  assert.equal(resolveTileList("l2", new Set(["l1", "l2"])), "l2");
  // Someone else's private list never reaches the viewer's visible ids, so the Tablet falls back.
  const tabletSees = ["l1"];
  const makerSees = ["l1", "private-1"];
  assert.equal(resolveTileList("private-1", tabletSees), "todo");
  // Positive control: the same id and the same code give the id when the maker can see it.
  assert.equal(resolveTileList("private-1", makerSees), "private-1");
});

test("tileListName: To-do for todo and for a choice that falls back, else the list's name", () => {
  assert.equal(tileListName("todo", lists), TODO_TITLE);
  assert.equal(tileListName(undefined, lists), "To-do");
  assert.equal(tileListName("gone", lists), "To-do");
  assert.equal(tileListName("l1", lists), "Hardware store");
  assert.equal(tileListName("l1", []), "To-do");
});

test("LISTS_TILE_ROWS: Medium 3, Large 5, Extra large 8, no Small", () => {
  assert.deepEqual(LISTS_TILE_ROWS, { m: 3, l: 5, xl: 8 });
  assert.ok(!("s" in LISTS_TILE_ROWS));
});

test("takeRows: the first rows and how many are left out", () => {
  assert.deepEqual(takeRows([1, 2, 3, 4], 3), { shown: [1, 2, 3], more: 1 });
  assert.deepEqual(takeRows([1, 2], 5), { shown: [1, 2], more: 0 });
  assert.deepEqual(takeRows([], 3), { shown: [], more: 0 });
  assert.deepEqual(takeRows([1, 2], 0), { shown: [], more: 2 });
});

const g = (key: TodoGroupKey, tasks: string[]) => ({ key, tasks });

test("todoTileRows: a limit inside the first group", () => {
  const out = todoTileRows([g("overdue", ["a", "b", "c"]), g("today", ["d"])], 2);
  assert.deepEqual(out, { groups: [g("overdue", ["a", "b"])], more: 2 });
});

test("todoTileRows: a limit that spans groups cuts the last group it reaches", () => {
  const out = todoTileRows([g("overdue", ["a"]), g("today", ["b", "c"]), g("week", ["d", "e"])], 3);
  assert.deepEqual(out, { groups: [g("overdue", ["a"]), g("today", ["b", "c"])], more: 2 });
  const cut = todoTileRows([g("overdue", ["a"]), g("today", ["b", "c"]), g("week", ["d", "e"])], 4);
  assert.deepEqual(cut, { groups: [g("overdue", ["a"]), g("today", ["b", "c"]), g("week", ["d"])], more: 1 });
});

test("todoTileRows: a limit larger than the total, and empty groups", () => {
  const all = [g("today", ["a"]), g("later", ["b"])];
  assert.deepEqual(todoTileRows(all, 8), { groups: all, more: 0 });
  assert.deepEqual(todoTileRows([g("overdue", []), g("today", ["a"]), g("week", [])], 5), { groups: [g("today", ["a"])], more: 0 });
  assert.deepEqual(todoTileRows([], 5), { groups: [], more: 0 });
  assert.deepEqual(todoTileRows(all, 0), { groups: [], more: 2 });
});

test("todoTileCounts: open is every task, overdue is the overdue group", () => {
  assert.deepEqual(todoTileCounts([g("overdue", ["a", "b"]), g("today", ["c"]), g("anytime", ["d"])]), { open: 4, overdue: 2 });
  assert.deepEqual(todoTileCounts([g("today", ["a"])]), { open: 1, overdue: 0 });
  assert.deepEqual(todoTileCounts([]), { open: 0, overdue: 0 });
});

test("showsNewItemLine: only a list (not To-do) at Extra large", () => {
  assert.equal(showsNewItemLine("l1", "xl"), true);
  assert.equal(showsNewItemLine("l1", "l"), false);
  assert.equal(showsNewItemLine("l1", "s"), false);
  assert.equal(showsNewItemLine("todo", "xl"), false);
  assert.equal(showsNewItemLine(undefined, "xl"), false);
});

test("LISTS_WIDGET_WORDS: exact text, no em or en dashes", () => {
  assert.equal(LISTS_WIDGET_WORDS.shows, "Shows");
  assert.equal(LISTS_WIDGET_WORDS.overdue(2), "2 overdue");
  assert.equal(LISTS_WIDGET_WORDS.left(3), "3 left");
  assert.equal(LISTS_WIDGET_WORDS.listEmpty, "Nothing left");
  assert.equal(LISTS_WIDGET_WORDS.todoEmpty, EMPTY_TODO_TITLE);
  for (const word of [LISTS_WIDGET_WORDS.shows, LISTS_WIDGET_WORDS.overdue(1), LISTS_WIDGET_WORDS.left(1), LISTS_WIDGET_WORDS.listEmpty, LISTS_WIDGET_WORDS.todoEmpty]) {
    assert.ok(!/[\u2013\u2014]/.test(word), word);
  }
});

// Held To-do rows (L4, decision 3): a task ticked on the tile stays until the page reloads.
type Task = { id: string; done?: boolean };
const t = (id: string): Task => ({ id });
const gk = (key: TodoGroupKey, ...ids: string[]) => ({ key, tasks: ids.map(t) });
const flat = (out: { groups: { key: TodoGroupKey; tasks: Task[] }[] }) => out.groups.map((x) => `${x.key}:${x.tasks.map((y) => y.id).join(",")}`);

test("holdTodoRows: with nothing held it is todoTileRows", () => {
  const groups = [gk("overdue", "a"), gk("today", "b", "c"), gk("week", "d")];
  const out = holdTodoRows(groups, [], [], 3);
  assert.deepEqual(out, todoTileRows(groups, 3));
});

test("holdTodoRows: a held task the server dropped returns to its group at its old index, drawn from done", () => {
  const fresh = { id: "b", done: true };
  const out = holdTodoRows([gk("today", "a", "c", "d")], [fresh], [{ id: "b", key: "today", index: 1 }], 5);
  assert.deepEqual(flat(out), ["today:a,b,c,d"]);
  assert.equal(out.groups[0].tasks[1], fresh);
});

test("holdTodoRows: a held task found in neither the open groups nor done is dropped", () => {
  const out = holdTodoRows([gk("today", "a")], [t("x")], [{ id: "b", key: "today", index: 0 }], 5);
  assert.deepEqual(flat(out), ["today:a"]);
});

test("holdTodoRows: a held task back in the open groups (unchecked or undone) is drawn where the server has it", () => {
  const out = holdTodoRows([gk("today", "a", "b")], [t("b")], [{ id: "b", key: "overdue", index: 0 }], 5);
  assert.deepEqual(flat(out), ["today:a,b"]);
});

test("holdTodoRows: the old index is clamped, and the group is made when it has no open tasks left", () => {
  const out = holdTodoRows([gk("today", "a")], [t("b"), t("c")], [{ id: "b", key: "today", index: 9 }, { id: "c", key: "overdue", index: 4 }], 5);
  assert.deepEqual(flat(out), ["overdue:c", "today:a,b"]);
});

test("holdTodoRows: held rows count toward the limit, so the tile does not grow", () => {
  const out = holdTodoRows([gk("today", "a", "c", "d", "e")], [t("b")], [{ id: "b", key: "today", index: 1 }], 3);
  assert.deepEqual(flat(out), ["today:a,b,c"]);
  assert.equal(out.more, 2);
});

test("holdTodoRows: several held tasks go back in index order, groups come in TODO_GROUP_ORDER, empty groups are left out", () => {
  const groups = [gk("later", "z"), gk("today"), gk("overdue", "o")];
  const held = [
    { id: "h2", key: "today" as const, index: 1 },
    { id: "h1", key: "today" as const, index: 0 },
  ];
  const out = holdTodoRows(groups, [t("h1"), t("h2")], held, 9);
  assert.deepEqual(flat(out), ["overdue:o", "today:h1,h2", "later:z"]);
  assert.equal(out.more, 0);
  assert.deepEqual(holdTodoRows([], [], [], 5), { groups: [], more: 0 });
});

test("LISTS_WIDGET_DEFAULTS and the tile read one To-do choice", () => {
  assert.equal(TODO_CHOICE, LISTS_TODO_CHOICE);
});

// The privacy proof (the done criterion): the Tablet's tile never gets a private list.
const rows: (ListAccessRow & { id: string })[] = [
  { id: "p", isPrivate: true, createdById: "u-mom" },
  { id: "s", isPrivate: false, createdById: "u-dad" },
];

/** A tiny matcher for the two OR branches `visibleListsWhere` returns, so the where-clause is checked against the same rows. */
function matchesWhere(row: ListAccessRow, where: ReturnType<typeof visibleListsWhere>): boolean {
  return where.OR.some((branch) =>
    Object.entries(branch).every(([column, value]) => (row as Record<string, unknown>)[column] === value),
  );
}

test("privacy: the Tablet never sees a private list, so a tile choosing it falls back to To-do", () => {
  const tablet: ListViewer = { userId: "u-tablet", role: "device" };
  const ids = rows.filter((row) => canSeeList(row, tablet)).map((row) => row.id);
  assert.deepEqual(ids, ["s"]);
  assert.equal(resolveTileList("p", ids), "todo");
  assert.deepEqual(rows.filter((row) => matchesWhere(row, visibleListsWhere(tablet))).map((row) => row.id), ids);
});

test("privacy: the maker (a parent) sees it, and the where-clause agrees with canSeeList for everyone", () => {
  const parent = MANAGER_ROLES.find((role) => role === "parent")!;
  const mom: ListViewer = { userId: "u-mom", role: parent };
  const ids = rows.filter((row) => canSeeList(row, mom)).map((row) => row.id);
  assert.deepEqual(ids, ["p", "s"]);
  assert.equal(resolveTileList("p", ids), "p");
  for (const viewer of [mom, { userId: "u-dad", role: "admin" }, { userId: "u-tablet", role: "device" }]) {
    for (const row of rows) assert.equal(matchesWhere(row, visibleListsWhere(viewer)), canSeeList(row, viewer), `${viewer.userId} ${row.id}`);
  }
});
