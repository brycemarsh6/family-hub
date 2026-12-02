// Unit tests for the wall tablet's two gates (mission 113). Pure, no database.

import { test } from "node:test";
import assert from "node:assert/strict";
import { ROLES } from "./constants";
import { tabletCustomizeGate, tabletPermissionsGate } from "./tabletGates";

test("tabletCustomizeGate: the device with the switch off is open (positive control)", () => {
  assert.equal(tabletCustomizeGate("device", { customizeNeedsPin: false, pinSet: false }), "open");
  assert.equal(tabletCustomizeGate("device", { customizeNeedsPin: false, pinSet: true }), "open");
});

test("tabletCustomizeGate: the device with the switch on asks for the PIN, or says noPin when none is set", () => {
  assert.equal(tabletCustomizeGate("device", { customizeNeedsPin: true, pinSet: true }), "pin");
  assert.equal(tabletCustomizeGate("device", { customizeNeedsPin: true, pinSet: false }), "noPin");
});

test("tabletCustomizeGate: every other role is refused, switch or no switch", () => {
  for (const role of ROLES.filter((r) => r !== "device")) {
    for (const customizeNeedsPin of [false, true]) {
      for (const pinSet of [false, true]) {
        assert.equal(tabletCustomizeGate(role, { customizeNeedsPin, pinSet }), "no", role);
      }
    }
  }
});

test("tabletPermissionsGate: a parent and an admin are open (positive control)", () => {
  for (const pinSet of [false, true]) {
    assert.equal(tabletPermissionsGate("parent", pinSet), "open");
    assert.equal(tabletPermissionsGate("admin", pinSet), "open");
  }
});

test("tabletPermissionsGate: the device needs the PIN when one is set, is open when none is", () => {
  assert.equal(tabletPermissionsGate("device", true), "pin");
  assert.equal(tabletPermissionsGate("device", false), "open");
});

test("tabletPermissionsGate: a kid is refused", () => {
  assert.equal(tabletPermissionsGate("kid", true), "no");
  assert.equal(tabletPermissionsGate("kid", false), "no");
});

test("tabletPermissionsGate: only admin, parent and device get past", () => {
  const passed = ROLES.filter((role) => tabletPermissionsGate(role, true) !== "no");
  assert.deepEqual([...passed].sort(), ["admin", "device", "parent"]);
});
