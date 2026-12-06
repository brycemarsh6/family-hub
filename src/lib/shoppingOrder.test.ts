// Unit tests (node:test) for shoppingOrder.ts: the Shopping page's aisle order.
// Run with `npm test`.

import { test } from "node:test";
import assert from "node:assert/strict";
import { sortToBuy } from "./shoppingOrder";
import { CATEGORIES } from "./constants";

const first = CATEGORIES[0].name;
const last = CATEGORIES[CATEGORIES.length - 1].name;

test("sortToBuy puts rows in supermarket aisle order", () => {
  const rows = [{ id: "a", category: last }, { id: "b", category: first }];
  assert.deepEqual(sortToBuy(rows).map((r) => r.id), ["b", "a"]);
});

test("sortToBuy keeps the arrival order inside one aisle", () => {
  const rows = [{ id: "z", category: first }, { id: "a", category: first }, { id: "m", category: first }];
  assert.deepEqual(sortToBuy(rows).map((r) => r.id), ["z", "a", "m"]);
});

test("sortToBuy sends an unknown category to the end and does not change the input", () => {
  const rows = [{ id: "x", category: "Old renamed aisle" }, { id: "y", category: first }];
  assert.deepEqual(sortToBuy(rows).map((r) => r.id), ["y", "x"]);
  assert.deepEqual(rows.map((r) => r.id), ["x", "y"]);
});
