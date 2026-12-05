import test from "node:test";
import assert from "node:assert/strict";
import { ROLES, type Role } from "../constants";
import { canChangeHabitLook, habitLookNote, startingHabitLook, toHabitLook, type HabitLookNoteRow } from "./habitLook";

test("startingHabitLook: kids Big list + Large, every other role List + Small", () => {
  assert.deepEqual(startingHabitLook("kid"), { layout: "bigList", pictureSize: "large" });
  for (const role of ["admin", "parent", "device"] as const) {
    assert.deepEqual(startingHabitLook(role), { layout: "list", pictureSize: "small" });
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
  assert.deepEqual(toHabitLook({ habitLayout: "tiles", habitPictureSize: "medium" }, "kid"), { layout: "tiles", pictureSize: "medium" });
  assert.deepEqual(toHabitLook({ habitLayout: "bigList", habitPictureSize: "large" }, "parent"), { layout: "bigList", pictureSize: "large" });
});

test("toHabitLook: each half is repaired on its own", () => {
  assert.deepEqual(toHabitLook({ habitLayout: "tiles", habitPictureSize: "huge" }, "kid"), { layout: "tiles", pictureSize: "large" });
  assert.deepEqual(toHabitLook({ habitLayout: "grid", habitPictureSize: "medium" }, "parent"), { layout: "list", pictureSize: "medium" });
  assert.deepEqual(toHabitLook({ habitLayout: "tiles" }, "parent"), { layout: "tiles", pictureSize: "small" });
});

test("toHabitLook: junk in both halves is the starting look", () => {
  assert.deepEqual(toHabitLook({ habitLayout: "", habitPictureSize: "LARGE" }, "kid"), startingHabitLook("kid"));
  assert.deepEqual(toHabitLook({ habitLayout: "nope", habitPictureSize: "x" }, "parent"), startingHabitLook("parent"));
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

const noteRow = (over: Partial<HabitLookNoteRow> = {}): HabitLookNoteRow => ({
  doneToday: false,
  skippedToday: false,
  onVacation: false,
  weekTag: null,
  carriedFrom: null,
  dueState: "open",
  progress: null,
  hours: null,
  ...over,
});
const day = { year: 2026, month: 12, day: 1 };
const prog = (count: number, target: number, label: string) => ({ count, target, label, doneToday: false }) as unknown as HabitLookNoteRow["progress"];
const hoursView = { doneText: "6½ of 10 hours this week" } as HabitLookNoteRow["hours"];

test("habitLookNote: nothing to say is null", () => {
  assert.equal(habitLookNote(noteRow()), null);
});

test("habitLookNote: each branch", () => {
  assert.equal(habitLookNote(noteRow({ skippedToday: true })), "Skipped today");
  assert.equal(habitLookNote(noteRow({ onVacation: true })), "On vacation");
  assert.equal(habitLookNote(noteRow({ weekTag: "Skipped this week" })), "Skipped this week");
  assert.equal(habitLookNote(noteRow({ carriedFrom: day })), "Carried over");
  assert.equal(habitLookNote(noteRow({ hours: hoursView })), "6½ of 10 hours this week");
  assert.equal(habitLookNote(noteRow({ progress: prog(2, 4, "this week") })), "2 of 4 this week");
});

test("habitLookNote: a done row drops vacation, carried and progress", () => {
  assert.equal(habitLookNote(noteRow({ doneToday: true, onVacation: true })), null);
  assert.equal(habitLookNote(noteRow({ doneToday: true, carriedFrom: day })), null);
  assert.equal(habitLookNote(noteRow({ doneToday: true, progress: prog(4, 4, "this week") })), null);
});

test("habitLookNote: a target of 1 or a non-open row has no progress note", () => {
  assert.equal(habitLookNote(noteRow({ progress: prog(0, 1, "today") })), null);
  assert.equal(habitLookNote(noteRow({ dueState: "none", progress: prog(1, 4, "this week") })), null);
});

test("habitLookNote: order when two apply", () => {
  assert.equal(habitLookNote(noteRow({ skippedToday: true, onVacation: true })), "Skipped today");
  assert.equal(habitLookNote(noteRow({ onVacation: true, carriedFrom: day })), "On vacation");
  assert.equal(habitLookNote(noteRow({ weekTag: "Skipped this week", carriedFrom: day })), "Skipped this week");
  assert.equal(habitLookNote(noteRow({ carriedFrom: day, hours: hoursView })), "Carried over");
});
