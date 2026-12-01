// Pins grocerySnapshot.ts: a client's snapshot is narrowed, never trusted.

import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LOCATION } from "./constants";
import { readGrocerySnapshot, type GrocerySnapshot } from "./grocerySnapshot";

const row: GrocerySnapshot = {
  id: "g1",
  name: "Ground beef",
  quantity: 2.5,
  unit: "lbs",
  category: "Meat",
  checked: true,
  note: "lean",
  store: "Costco",
  addedById: "u1",
  location: "Fridge",
  categoryEdited: true,
  pantryItemId: "p1",
  createdAt: new Date("2026-11-01T10:00:00.000Z"),
  checkedAt: new Date("2026-11-02T11:00:00.000Z"),
};

test("a real row round-trips with every field", () => {
  assert.deepEqual(readGrocerySnapshot(row), row);
});

test("dates sent as ISO strings come back as Dates", () => {
  const sent = { ...row, createdAt: row.createdAt.toISOString(), checkedAt: row.checkedAt?.toISOString() };
  assert.deepEqual(readGrocerySnapshot(sent), row);
});

test("a location of null stays null, and so do the other optional fields", () => {
  const bare = { ...row, location: null, unit: null, note: null, store: null, addedById: null, pantryItemId: null, checkedAt: null };
  assert.deepEqual(readGrocerySnapshot(bare), bare);
});

test("a location that is not a real one falls back to the default, not null", () => {
  assert.equal(readGrocerySnapshot({ ...row, location: "Garage" })?.location, DEFAULT_LOCATION);
});

test("the name is trimmed", () => {
  assert.equal(readGrocerySnapshot({ ...row, name: "  Milk  " })?.name, "Milk");
});

test("junk is rejected", () => {
  assert.equal(readGrocerySnapshot(null), null);
  assert.equal(readGrocerySnapshot(undefined), null);
  assert.equal(readGrocerySnapshot(5), null);
  assert.equal(readGrocerySnapshot("x"), null);
  assert.equal(readGrocerySnapshot({ ...row, id: undefined }), null);
  assert.equal(readGrocerySnapshot({ ...row, id: "" }), null);
  assert.equal(readGrocerySnapshot({ ...row, name: "   " }), null);
  assert.equal(readGrocerySnapshot({ ...row, name: 7 }), null);
  assert.equal(readGrocerySnapshot({ ...row, quantity: NaN }), null);
  assert.equal(readGrocerySnapshot({ ...row, quantity: 0 }), null);
  assert.equal(readGrocerySnapshot({ ...row, quantity: "2" }), null);
});

test("a bad date is rejected", () => {
  assert.equal(readGrocerySnapshot({ ...row, createdAt: "not a date" }), null);
  assert.equal(readGrocerySnapshot({ ...row, createdAt: undefined }), null);
  assert.equal(readGrocerySnapshot({ ...row, checkedAt: "not a date" }), null);
  assert.equal(readGrocerySnapshot({ ...row, checkedAt: new Date(NaN) }), null);
});
