// Pins listsTile.ts: which list a tile shows, the rows each size takes and the
// To-do counts. Run with `npm test`.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LISTS_TILE_ROWS,
  TODO_CHOICE,
  resolveTileList,
  showsNewItemLine,
  takeRows,
  tileListName,
  todoTileCounts,
  todoTileRows,
  type ListChoice,
} from "./listsTile";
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
