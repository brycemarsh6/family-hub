// Pins tabletLens.ts (mission 114): when a cookie is a valid lens, and the
// viewer every dashboard loader gets with and without one.

import { test } from "node:test";
import assert from "node:assert/strict";
import { ROLES } from "./constants";
import { dashboardReaders, lensFromCookie, TABLET_VIEWING_COOKIE, TABLET_VIEWING_MAX_AGE_SECONDS } from "./tabletLens";
import type { HouseholdPerson } from "./householdPeople";

const emily: HouseholdPerson = { id: "emily", displayName: "Emily", avatarColor: "blue" };
const sam: HouseholdPerson = { id: "sam", displayName: "Sam", avatarColor: "rust" };
const faces = [emily, sam];

test("the cookie name and its 12 hour backstop", () => {
  assert.equal(TABLET_VIEWING_COOKIE, "marshee_tablet_viewing");
  assert.equal(TABLET_VIEWING_MAX_AGE_SECONDS, 43200);
});

test("lensFromCookie: the device gets the person a valid cookie names (positive control)", () => {
  assert.deepEqual(lensFromCookie("device", "emily", faces), emily);
});

test("lensFromCookie: null for every role but the device, even with a valid id", () => {
  for (const role of ROLES.filter((r) => r !== "device")) assert.equal(lensFromCookie(role, "emily", faces), null, role);
});

test("lensFromCookie: null for no cookie, an empty one, an unknown id and a hidden person", () => {
  assert.equal(lensFromCookie("device", undefined, faces), null);
  assert.equal(lensFromCookie("device", "", faces), null);
  assert.equal(lensFromCookie("device", "stranger", faces), null);
  // A hidden, deactivated or device id is not in `faces`, so it is the same case.
  assert.equal(lensFromCookie("device", "sam", [emily]), null);
  assert.equal(lensFromCookie("device", "emily", []), null);
});

test("dashboardReaders: no lens is exactly today's shapes for a person", () => {
  assert.deepEqual(dashboardReaders({ userId: "mom", role: "parent", isDevice: false }, null), {
    habits: { userId: "mom", role: "parent" },
    goals: { userId: "mom", isDevice: false },
    lists: { userId: "mom", role: "parent" },
    calendar: { userId: "mom", role: "parent" },
    personNotes: true,
    logFor: null,
  });
});

test("dashboardReaders: no lens is exactly today's shapes for the device", () => {
  assert.deepEqual(dashboardReaders({ userId: "tablet", role: "device", isDevice: true }, null), {
    habits: null,
    goals: { userId: "tablet", isDevice: true },
    lists: { userId: "tablet", role: "device" },
    calendar: { userId: "tablet", role: "device" },
    personNotes: false,
    logFor: null,
  });
});

test("dashboardReaders: a lens builds only the safe shapes, whatever the login's own ids", () => {
  assert.deepEqual(dashboardReaders({ userId: "tablet", role: "device", isDevice: true }, emily), {
    habits: { userId: "emily", role: "device" },
    goals: { userId: "emily", isDevice: false, throughTablet: true },
    lists: { userId: "emily", role: "device", throughTablet: true },
    calendar: { userId: "emily", role: "device" },
    personNotes: false,
    logFor: "emily",
  });
});
