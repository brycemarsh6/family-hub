// Real unit tests (node:test, zero new dependencies) for the tablet's rule
// helpers, mission 39. No database involved: each rule is a pure decision
// over a role, the lastAdminGuard.test.ts precedent.

import { test } from "node:test";
import assert from "node:assert/strict";
import { ROLES } from "./constants";
import {
  tabletMayAddWishes,
  tabletMayChangeFaces,
  tabletMayChangeHabitLooks,
  tabletMayChangePermissions,
  tabletMayChooseViewer,
  tabletMayChangeWallTablet,
  tabletMayCompleteAnyTask,
  tabletMayCustomizeDashboard,
  tabletMayManageRewards,
  tabletMayRedeemRewards,
} from "./tabletRules";

test("tabletMayCompleteAnyTask: true for the device role", () => {
  assert.equal(tabletMayCompleteAnyTask("device"), true);
});

test("tabletMayCompleteAnyTask: false for admin, parent and kid (the helper only adds device)", () => {
  assert.equal(tabletMayCompleteAnyTask("admin"), false);
  assert.equal(tabletMayCompleteAnyTask("parent"), false);
  assert.equal(tabletMayCompleteAnyTask("kid"), false);
});

test("tabletMayCompleteAnyTask: device is the only role that passes", () => {
  const allowed = ROLES.filter((role) => tabletMayCompleteAnyTask(role));
  assert.deepEqual(allowed, ["device"]);
});

test("tabletMayChangeWallTablet: true for the device role", () => {
  assert.equal(tabletMayChangeWallTablet("device"), true);
});

test("tabletMayChangeWallTablet: device is the only role that passes", () => {
  const allowed = ROLES.filter((role) => tabletMayChangeWallTablet(role));
  assert.deepEqual(allowed, ["device"]);
});

test("the tablet's reward rules: device is the only role that passes", () => {
  for (const rule of [tabletMayRedeemRewards, tabletMayManageRewards, tabletMayAddWishes]) {
    assert.deepEqual(
      ROLES.filter((role) => rule(role)),
      ["device"],
    );
  }
});

test("tabletMayCustomizeDashboard: true for the device role", () => {
  assert.equal(tabletMayCustomizeDashboard("device"), true);
});

test("tabletMayCustomizeDashboard: device is the only role that passes", () => {
  assert.deepEqual(
    ROLES.filter((role) => tabletMayCustomizeDashboard(role)),
    ["device"],
  );
});

test("tabletMayChangePermissions: device is the only role that passes", () => {
  assert.equal(tabletMayChangePermissions("device"), true);
  assert.deepEqual(
    ROLES.filter((role) => tabletMayChangePermissions(role)),
    ["device"],
  );
});

test("tabletMayChooseViewer and tabletMayChangeFaces: device is the only role that passes", () => {
  for (const rule of [tabletMayChooseViewer, tabletMayChangeFaces]) {
    assert.equal(rule("device"), true);
    assert.deepEqual(
      ROLES.filter((role) => rule(role)),
      ["device"],
    );
  }
});

test("tabletMayChangeHabitLooks: device is the only role that passes", () => {
  assert.equal(tabletMayChangeHabitLooks("device"), true);
  assert.deepEqual(
    ROLES.filter((role) => tabletMayChangeHabitLooks(role)),
    ["device"],
  );
});
