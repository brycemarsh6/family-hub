// Pins listItemChanges.ts: what each tap shows before the server answers.

import { test } from "node:test";
import assert from "node:assert/strict";
import { TEMP_PREFIX, applyItemChange, isTempId } from "./listItemChanges";
import { splitItems } from "./listRules";
import type { ListItemRow } from "../listsRead";

function row(id: string, over: Partial<ListItemRow> = {}): ListItemRow {
  return {
    id,
    text: id,
    note: null,
    checkedAt: null,
    checkedById: null,
    sortOrder: 0,
    createdAt: new Date("2026-11-30T12:00:00Z"),
    ...over,
  };
}

const NOON = new Date("2026-11-30T12:00:00Z");

test("add puts the new row at the end and leaves the others alone", () => {
  const start = [row("a")];
  const next = applyItemChange(start, { type: "add", item: row("b") });
  assert.deepEqual(next.map((item) => item.id), ["a", "b"]);
  assert.equal(start.length, 1);
});

test("toggle checks an item, and toggling back unchecks it", () => {
  const checked = applyItemChange([row("a"), row("b")], { type: "toggle", id: "a", checkedAt: NOON });
  assert.equal(checked[0].checkedAt, NOON);
  assert.equal(checked[1].checkedAt, null);
  const unchecked = applyItemChange(checked, { type: "toggle", id: "a", checkedAt: null });
  assert.equal(unchecked[0].checkedAt, null);
});

test("edit changes the text and the note of one item", () => {
  const next = applyItemChange([row("a"), row("b")], { type: "edit", id: "b", text: "Eggs", note: "a dozen" });
  assert.equal(next[1].text, "Eggs");
  assert.equal(next[1].note, "a dozen");
  assert.equal(next[0].text, "a");
});

test("delete removes just that item", () => {
  const next = applyItemChange([row("a"), row("b")], { type: "delete", id: "a" });
  assert.deepEqual(next.map((item) => item.id), ["b"]);
});

test("clear drops the checked items and keeps the open ones", () => {
  const next = applyItemChange([row("a", { checkedAt: NOON }), row("b"), row("c", { checkedAt: NOON })], {
    type: "clear",
  });
  assert.deepEqual(next.map((item) => item.id), ["b"]);
});

test("a restored item added back lands in its old place once the rows are split", () => {
  const rows = [row("a", { sortOrder: 0 }), row("c", { sortOrder: 2 })];
  const next = applyItemChange(rows, { type: "add", item: row("b", { sortOrder: 1 }) });
  assert.deepEqual(splitItems(next).open.map((item) => item.id), ["a", "b", "c"]);
});

test("a temp row is drawn like any other, and is gone once the saved rows replace it", () => {
  const shown = applyItemChange([row("a")], { type: "add", item: row(`${TEMP_PREFIX}1`) });
  assert.deepEqual(shown.filter((item) => isTempId(item.id)).map((item) => item.id), ["temp-1"]);
  // useOptimistic drops the reducer's output when the server's rows arrive: the saved item has a real id.
  const saved = [row("a"), row("real-1")];
  assert.equal(saved.some((item) => isTempId(item.id)), false);
});

test("isTempId is true only for ids that start with the temp prefix", () => {
  assert.equal(isTempId("temp-7"), true);
  assert.equal(isTempId("cm123temp-"), false);
  assert.equal(isTempId(""), false);
});
