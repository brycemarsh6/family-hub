// Pins listRules.ts: the caps, cleaning, counting and ordering.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ITEM_NOTE_MAX,
  ITEM_TEXT_MAX,
  LIST_NAME_MAX,
  MAX_ITEMS_PER_LIST,
  MAX_LISTS,
  cleanItemNote,
  cleanItemText,
  cleanListName,
  LIST_ROW_ORDER,
  itemTextProblem,
  itemsLeft,
  listNameProblem,
  nextSortOrder,
  splitItems,
} from "./listRules";

test("the caps are the agreed numbers", () => {
  assert.equal(LIST_NAME_MAX, 60);
  assert.equal(ITEM_TEXT_MAX, 200);
  assert.equal(ITEM_NOTE_MAX, 200);
  assert.equal(MAX_LISTS, 200);
  assert.equal(MAX_ITEMS_PER_LIST, 500);
});

test("cleanListName trims and collapses spaces", () => {
  assert.equal(cleanListName("  Honey   do  list "), "Honey do list");
});

test("cleanListName refuses empty, blank, non-text and over-cap names", () => {
  assert.equal(cleanListName(""), null);
  assert.equal(cleanListName("   "), null);
  assert.equal(cleanListName(undefined), null);
  assert.equal(cleanListName(42), null);
  assert.equal(cleanListName("a".repeat(LIST_NAME_MAX)), "a".repeat(LIST_NAME_MAX));
  assert.equal(cleanListName("a".repeat(LIST_NAME_MAX + 1)), null);
});

test("cleanItemText trims, collapses and applies the cap", () => {
  assert.equal(cleanItemText("  fix \n the   fence "), "fix the fence");
  assert.equal(cleanItemText(" "), null);
  assert.equal(cleanItemText("a".repeat(ITEM_TEXT_MAX)), "a".repeat(ITEM_TEXT_MAX));
  assert.equal(cleanItemText("a".repeat(ITEM_TEXT_MAX + 1)), null);
});

test("cleanItemNote: empty is null, too long is undefined, otherwise tidied", () => {
  assert.equal(cleanItemNote(""), null);
  assert.equal(cleanItemNote("   "), null);
  assert.equal(cleanItemNote(null), null);
  assert.equal(cleanItemNote("  from  the garage "), "from the garage");
  assert.equal(cleanItemNote("a".repeat(ITEM_NOTE_MAX)), "a".repeat(ITEM_NOTE_MAX));
  assert.equal(cleanItemNote("a".repeat(ITEM_NOTE_MAX + 1)), undefined);
});

const day = (n: number) => new Date(Date.UTC(2026, 10, n));
const row = (id: string, sortOrder: number, created: number, done = false) => ({
  id,
  sortOrder,
  createdAt: day(created),
  checkedAt: done ? day(30) : null,
});

test("itemsLeft counts the unchecked items", () => {
  assert.equal(itemsLeft([]), 0);
  assert.equal(itemsLeft([row("a", 0, 1), row("b", 1, 2, true), row("c", 2, 3)]), 2);
});

test("splitItems separates open from done and orders each by sortOrder then createdAt", () => {
  const { open, done } = splitItems([
    row("c", 2, 1),
    row("b2", 1, 5),
    row("b1", 1, 3),
    row("d2", 4, 1, true),
    row("d1", 3, 9, true),
  ]);
  assert.deepEqual(open.map((r) => r.id), ["b1", "b2", "c"]);
  assert.deepEqual(done.map((r) => r.id), ["d1", "d2"]);
});

test("splitItems leaves its input alone", () => {
  const input = [row("b", 1, 1), row("a", 0, 1)];
  splitItems(input);
  assert.deepEqual(input.map((r) => r.id), ["b", "a"]);
});

test("nextSortOrder is one past the biggest, 0 for an empty list", () => {
  assert.equal(nextSortOrder([]), 0);
  assert.equal(nextSortOrder([{ sortOrder: 0 }]), 1);
  assert.equal(nextSortOrder([{ sortOrder: 4 }, { sortOrder: 9 }, { sortOrder: 2 }]), 10);
});

test("listNameProblem says empty, tooLong or nothing", () => {
  assert.equal(listNameProblem(""), "empty");
  assert.equal(listNameProblem("   "), "empty");
  assert.equal(listNameProblem(42), "empty");
  assert.equal(listNameProblem("a".repeat(LIST_NAME_MAX)), null);
  assert.equal(listNameProblem("a".repeat(LIST_NAME_MAX + 1)), "tooLong");
  assert.equal(listNameProblem("Groceries"), null);
});

test("itemTextProblem says empty, tooLong or nothing", () => {
  assert.equal(itemTextProblem(""), "empty");
  assert.equal(itemTextProblem("  \n "), "empty");
  assert.equal(itemTextProblem(null), "empty");
  assert.equal(itemTextProblem("a".repeat(ITEM_TEXT_MAX)), null);
  assert.equal(itemTextProblem("a".repeat(ITEM_TEXT_MAX + 1)), "tooLong");
  assert.equal(itemTextProblem("Milk"), null);
});

test("LIST_ROW_ORDER is sortOrder then createdAt, ascending", () => {
  assert.deepEqual([...LIST_ROW_ORDER], [{ sortOrder: "asc" }, { createdAt: "asc" }]);
});
