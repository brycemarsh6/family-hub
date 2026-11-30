// Pins listSnapshot.ts: a client's snapshot is narrowed, never trusted.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readItemSnapshot, readItemSnapshots } from "./listSnapshot";
import { ITEM_NOTE_MAX, ITEM_TEXT_MAX } from "./listRules";

const good = {
  text: "  Milk  ",
  note: "2%",
  checkedAt: "2026-11-30T12:00:00.000Z",
  checkedById: "u1",
  sortOrder: 3.7,
  createdById: "u2",
};

test("a good row is narrowed and tidied", () => {
  assert.deepEqual(readItemSnapshot(good), {
    text: "Milk",
    note: "2%",
    checkedAt: new Date("2026-11-30T12:00:00.000Z"),
    checkedById: "u1",
    sortOrder: 3,
    createdById: "u2",
  });
});

test("text empty or too long is rejected", () => {
  assert.equal(readItemSnapshot({ ...good, text: "   " }), null);
  assert.equal(readItemSnapshot({ ...good, text: "a".repeat(ITEM_TEXT_MAX + 1) }), null);
});

test("a note that is too long is rejected", () => {
  assert.equal(readItemSnapshot({ ...good, note: "a".repeat(ITEM_NOTE_MAX + 1) }), null);
});

test("a bad date is rejected", () => {
  assert.equal(readItemSnapshot({ ...good, checkedAt: "not a date" }), null);
});

test("a sortOrder outside the Postgres int range, or not finite, becomes 0", () => {
  assert.equal(readItemSnapshot({ ...good, sortOrder: 1e12 })?.sortOrder, 0);
  assert.equal(readItemSnapshot({ ...good, sortOrder: -1e12 })?.sortOrder, 0);
  assert.equal(readItemSnapshot({ ...good, sortOrder: Infinity })?.sortOrder, 0);
  assert.equal(readItemSnapshot({ ...good, sortOrder: "7" })?.sortOrder, 0);
});

test("ids that are not strings become null", () => {
  const row = readItemSnapshot({ ...good, checkedById: 5, createdById: "" });
  assert.equal(row?.checkedById, null);
  assert.equal(row?.createdById, null);
});

test("something that is not a row is rejected", () => {
  assert.equal(readItemSnapshot(null), null);
  assert.equal(readItemSnapshot("x"), null);
});

test("a non-array gives an empty list, and bad rows are dropped", () => {
  assert.deepEqual(readItemSnapshots("nope"), []);
  assert.deepEqual(readItemSnapshots(null), []);
  assert.equal(readItemSnapshots([good, { text: "" }, null]).length, 1);
});
