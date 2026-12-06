// Unit tests (node:test) for expiringList.ts: the shared expiring list.
// Written to pass under TZ=America/Denver and TZ=UTC alike, since the days
// left come from the household zone, not the process zone. Run with `npm test`.

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildExpiringList } from "./expiringList";

const ZONE = "America/Denver";
const today = { year: 2026, month: 12, day: 6 };
const restockedAt = new Date("2026-12-01T12:00:00Z");

function row(name: string, expiresAt: Date | null, extra: Partial<{ category: string; location: string }> = {}) {
  return { name, category: extra.category ?? "Produce", location: extra.location ?? "Fridge", expiresAt, restockedAt };
}

// Noon UTC is 5 AM Denver the same day, so each date below is unambiguous.
const on = (day: number) => new Date(`2026-12-${String(day).padStart(2, "0")}T12:00:00Z`);

test("expiringList: days left count household calendar days", () => {
  const out = buildExpiringList([row("Milk", on(6)), row("Eggs", on(7)), row("Old", on(4))], today, ZONE, 14);
  assert.deepEqual(out.map((e) => [e.row.name, e.daysLeft]), [["Old", -2], ["Milk", 0], ["Eggs", 1]]);
});

test("expiringList: a late-evening Denver expiry is that Denver day, whatever the server zone", () => {
  // 9 PM Denver on the 6th is already the 7th in UTC. It is still today in Denver.
  const evening = new Date("2026-12-07T04:00:00Z");
  assert.equal(buildExpiringList([row("Soup", evening)], today, ZONE, 14)[0].daysLeft, 0);
});

test("expiringList: the window is inclusive and overdue counts", () => {
  const out = buildExpiringList([row("In", on(20)), row("Out", on(21)), row("Gone", on(1))], today, ZONE, 14);
  assert.deepEqual(out.map((e) => e.row.name), ["Gone", "In"]);
});

test("expiringList: sorted by days left, then name", () => {
  const out = buildExpiringList([row("Pears", on(8)), row("Apples", on(8)), row("Kale", on(7))], today, ZONE, 14);
  assert.deepEqual(out.map((e) => e.row.name), ["Kale", "Apples", "Pears"]);
});

test("expiringList: urgency follows urgencyFor", () => {
  const out = buildExpiringList([row("A", on(7)), row("B", on(10)), row("C", on(15))], today, ZONE, 14);
  assert.deepEqual(out.map((e) => e.urgency), ["now", "week", "later"]);
});

test("expiringList: a real date is not an estimate; an item with no date and no estimate is left out", () => {
  const out = buildExpiringList([row("Real", on(8)), row("Cumin", null, { category: "Spices", location: "Pantry" })], today, ZONE, 14);
  assert.deepEqual(out.map((e) => [e.row.name, e.isEstimate]), [["Real", false]]);
});

test("expiringList: empty in, empty out", () => {
  assert.deepEqual(buildExpiringList([], today, ZONE, 14), []);
});
