import test from "node:test";
import assert from "node:assert/strict";
import { ROLES, type Role } from "../constants";
import {
  biggestCelebration,
  canChangeHabitLook,
  celebrationColumns,
  greatJobLine,
  startingHabitLook,
  tilePictureSize,
  toHabitLook,
  type CelebrationSize,
} from "./habitLook";

test("startingHabitLook: kids Big list + Large + Big celebration, every other role List + Small + Small", () => {
  assert.deepEqual(startingHabitLook("kid"), { layout: "bigList", pictureSize: "large", celebration: "big" });
  for (const role of ["admin", "parent", "device"] as const) {
    assert.deepEqual(startingHabitLook(role), { layout: "list", pictureSize: "small", celebration: "small" });
  }
});

test("toHabitLook: nothing saved is the starting look", () => {
  for (const role of ROLES) {
    assert.deepEqual(toHabitLook(null, role), startingHabitLook(role));
    assert.deepEqual(toHabitLook(undefined, role), startingHabitLook(role));
    assert.deepEqual(toHabitLook({ habitLayout: null, habitPictureSize: null }, role), startingHabitLook(role));
  }
});

test("toHabitLook: two valid halves pass through", () => {
  assert.deepEqual(toHabitLook({ habitLayout: "tiles", habitPictureSize: "medium" }, "kid"), { layout: "tiles", pictureSize: "medium", celebration: "big" });
  assert.deepEqual(toHabitLook({ habitLayout: "bigList", habitPictureSize: "large" }, "parent"), { layout: "bigList", pictureSize: "large", celebration: "small" });
});

test("toHabitLook: each half is repaired on its own", () => {
  assert.deepEqual(toHabitLook({ habitLayout: "tiles", habitPictureSize: "huge" }, "kid"), { layout: "tiles", pictureSize: "large", celebration: "big" });
  assert.deepEqual(toHabitLook({ habitLayout: "grid", habitPictureSize: "medium" }, "parent"), { layout: "list", pictureSize: "medium", celebration: "small" });
  assert.deepEqual(toHabitLook({ habitLayout: "tiles" }, "parent"), { layout: "tiles", pictureSize: "small", celebration: "small" });
});

test("toHabitLook: junk in both halves is the starting look", () => {
  assert.deepEqual(toHabitLook({ habitLayout: "", habitPictureSize: "LARGE" }, "kid"), startingHabitLook("kid"));
  assert.deepEqual(toHabitLook({ habitLayout: "nope", habitPictureSize: "x" }, "parent"), startingHabitLook("parent"));
});

test("toHabitLook: the celebration is repaired from the old switch and the saved size", () => {
  const celebration = (stored: Parameters<typeof toHabitLook>[0], role: Role) => toHabitLook(stored, role).celebration;
  for (const size of ["big", "small", "off", "junk", null]) {
    assert.equal(celebration({ celebrations: false, celebrationSize: size }, "kid"), "off", `false + ${size}`);
  }
  assert.equal(celebration({ celebrations: true, celebrationSize: "big" }, "parent"), "big");
  assert.equal(celebration({ celebrations: true, celebrationSize: "small" }, "kid"), "small");
  for (const size of ["off", "BIG", "", "junk", null, undefined]) {
    assert.equal(celebration({ celebrations: true, celebrationSize: size }, "kid"), "big", `kid true + ${size}`);
    assert.equal(celebration({ celebrations: true, celebrationSize: size }, "parent"), "small", `parent true + ${size}`);
  }
  assert.equal(celebration({ celebrationSize: "big" }, "parent"), "big"); // switch not read: not false
  assert.equal(celebration(null, "kid"), "big");
  assert.equal(celebration(null, "admin"), "small");
});

test("celebrationColumns: off only turns the switch off, big and small turn it on with the size", () => {
  assert.deepEqual(celebrationColumns("off"), { celebrations: false });
  assert.deepEqual(celebrationColumns("big"), { celebrations: true, celebrationSize: "big" });
  assert.deepEqual(celebrationColumns("small"), { celebrations: true, celebrationSize: "small" });
});

test("biggestCelebration: big over small over off, nobody is off", () => {
  const orders: CelebrationSize[][] = [
    ["big", "small", "off"],
    ["off", "small", "big"],
    ["small", "big"],
    ["off", "big", "off"],
  ];
  for (const sizes of orders) assert.equal(biggestCelebration(sizes), "big", sizes.join());
  assert.equal(biggestCelebration(["off", "small"]), "small");
  assert.equal(biggestCelebration(["small", "small"]), "small");
  assert.equal(biggestCelebration(["off", "off"]), "off");
  assert.equal(biggestCelebration([]), "off");
});

test("greatJobLine: nobody, one, two and three names", () => {
  assert.equal(greatJobLine([]), "Great job!");
  assert.equal(greatJobLine(["Ledger"]), "Great job, Ledger!");
  assert.equal(greatJobLine(["Ledger", "Emily"]), "Great job, Ledger and Emily!");
  assert.equal(greatJobLine(["Ledger", "Emily", "Bryce"]), "Great job, Ledger, Emily and Bryce!");
});

const person = (id: string, role: Role) => ({ userId: id, role });

test("canChangeHabitLook: admin, parent and the Tablet may change anyone but a device", () => {
  const targets: { id: string; role: Role }[] = [
    { id: "k", role: "kid" },
    { id: "p", role: "parent" },
    { id: "a", role: "admin" },
  ];
  for (const actor of [person("a", "admin"), person("p", "parent"), person("t", "device")]) {
    for (const target of targets) assert.equal(canChangeHabitLook(actor, target), true, `${actor.role} on ${target.role}`);
  }
  assert.equal(canChangeHabitLook(person("a", "admin"), { id: "a", role: "admin" }), true); // self
  assert.equal(canChangeHabitLook(person("p", "parent"), { id: "p", role: "parent" }), true); // self
});

test("canChangeHabitLook: a kid changes nobody's look, not even their own", () => {
  assert.equal(canChangeHabitLook(person("k", "kid"), { id: "k", role: "kid" }), false);
  assert.equal(canChangeHabitLook(person("k", "kid"), { id: "j", role: "kid" }), false);
  assert.equal(canChangeHabitLook(person("k", "kid"), { id: "p", role: "parent" }), false);
});

test("canChangeHabitLook: nobody changes a device's look", () => {
  for (const role of ROLES) assert.equal(canChangeHabitLook(person("x", role), { id: "t", role: "device" }), false, role);
  assert.equal(canChangeHabitLook(person("t", "device"), { id: "t", role: "device" }), false);
});

test("tilePictureSize: Large is drawn as Medium on a dashboard tile, Small and Medium stay", () => {
  assert.equal(tilePictureSize("small"), "small");
  assert.equal(tilePictureSize("medium"), "medium");
  assert.equal(tilePictureSize("large"), "medium");
});
