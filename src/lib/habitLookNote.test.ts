import test from "node:test";
import assert from "node:assert/strict";
import { habitLookNote, type HabitLookNoteRow } from "./habitLookNote";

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
