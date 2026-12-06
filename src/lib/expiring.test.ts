import { test } from "node:test";
import assert from "node:assert/strict";
import { expiresWithin, leftoverExpiry, urgencyFor } from "./expiring";
import { buildExpiringList } from "./expiringList";
import { calendarDateInZone } from "./householdDate";

test("urgencyFor: now through 1, week through 6, later after, overdue is now", () => {
  assert.equal(urgencyFor(-3), "now");
  assert.equal(urgencyFor(0), "now");
  assert.equal(urgencyFor(1), "now");
  assert.equal(urgencyFor(2), "week");
  assert.equal(urgencyFor(6), "week");
  assert.equal(urgencyFor(7), "later");
});

test("expiresWithin: inclusive at the window edge, overdue counts", () => {
  assert.equal(expiresWithin(7, 7), true);
  assert.equal(expiresWithin(8, 7), false);
  assert.equal(expiresWithin(-1, 7), true);
});

const DENVER = "America/Denver";
const leftover = (expiresAt: Date, restockedAt: Date) => ({
  name: "Chili",
  category: "Leftovers",
  location: "Fridge",
  expiresAt,
  restockedAt,
});

test("leftoverExpiry: logged at Denver noon, days left on the household date equal days good", () => {
  const noon = new Date("2026-06-10T18:00:00Z"); // Wed Jun 10, 12:00 in Denver
  const today = calendarDateInZone(noon, DENVER);
  for (const days of [1, 3, 7]) {
    const [entry] = buildExpiringList([leftover(leftoverExpiry(days, noon, DENVER), noon)], today, DENVER, 30);
    assert.equal(entry.daysLeft, days);
  }
});

test("leftoverExpiry: an evening log (already tomorrow in UTC) still counts from the household date", () => {
  const evening = new Date("2026-06-11T03:30:00Z"); // Wed Jun 10, 21:30 in Denver
  const today = calendarDateInZone(evening, DENVER);
  const [entry] = buildExpiringList([leftover(leftoverExpiry(3, evening, DENVER), evening)], today, DENVER, 30);
  assert.equal(entry.daysLeft, 3);
});
