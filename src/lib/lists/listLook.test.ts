// Pins listLook.ts: the key sets, the narrowers and the CSS variable.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_LIST_COLOR,
  DEFAULT_LIST_ICON,
  LIST_COLORS,
  LIST_ICONS,
  listColorVar,
  toListColor,
  toListIcon,
} from "./listLook";

test("the six colors and seven icons are the agreed keys", () => {
  assert.deepEqual([...LIST_COLORS], ["sage", "blue", "brick", "rust", "gold", "plum"]);
  assert.deepEqual([...LIST_ICONS], ["list", "wrench", "bag", "gift", "home", "star", "luggage"]);
});

test("toListColor keeps a known key and repairs the rest to sage", () => {
  for (const color of LIST_COLORS) assert.equal(toListColor(color), color);
  assert.equal(DEFAULT_LIST_COLOR, "sage");
  assert.equal(toListColor("#ff0000"), "sage");
  assert.equal(toListColor(""), "sage");
  assert.equal(toListColor(null), "sage");
  assert.equal(toListColor(7), "sage");
});

test("toListIcon keeps a known key and repairs the rest to list", () => {
  for (const icon of LIST_ICONS) assert.equal(toListIcon(icon), icon);
  assert.equal(DEFAULT_LIST_ICON, "list");
  assert.equal(toListIcon("Wrench"), "list");
  assert.equal(toListIcon(undefined), "list");
});

test("listColorVar names the token", () => {
  assert.equal(listColorVar("gold"), "var(--list-gold)");
  assert.equal(listColorVar("sage"), "var(--list-sage)");
});
