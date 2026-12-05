// Pins habitsToday.ts for vacation, this week's changes and chores (Chores PR D).
// "Today" is Thursday 2026-11-05; see testing/habitsTodayFixtures.ts.
// Siblings (all pin habitsToday.ts): habitsTodayRows.test.ts, habitsTodayPlanned.test.ts, habitsTodayPast.test.ts, habitsTodayHours.test.ts.

import { test } from "node:test";
import assert from "node:assert/strict";
import { isExcused } from "./habits/weekOverrides";
import { allRequiredDoneToday, buildTodayPage, buildTodayRows } from "./habitsToday";
import { d, flags, habit, logsFor, MONDAYS_ONLY, me, noLogs, today, withStreak } from "./testing/habitsTodayFixtures";

// ---- Chores PR D: vacation, this week's changes, no flame on a chore ----

const THURSDAY_ONLY = "0000100";
const thisWeek = new Date("2026-11-02T00:00:00Z"); // the Monday of today's week
const vacationToday = new Map([["me", [{ start: d(2026, 11, 3), end: d(2026, 11, 12) }]]]);

test("buildTodayRows: a row due on a vacation day is marked, an off-day row stays out, and a normal day is unmarked (decision 115)", () => {
  const due = habit({ id: "due" });
  const [row] = buildTodayRows(me, [due], noLogs, today, vacationToday);
  assert.equal(row.onVacation, true);
  assert.equal(row.dueState, "required", "the check still works");
  assert.equal(buildTodayRows(me, [habit({ id: "mondays", schedule: "weekdays", weekdays: MONDAYS_ONLY })], noLogs, today, vacationToday).length, 0);
  assert.equal(buildTodayRows(me, [due], noLogs, today)[0].onVacation, false);
  const other = new Map([["sib", [{ start: d(2026, 11, 3), end: d(2026, 11, 12) }]]]);
  assert.equal(buildTodayRows(me, [due], noLogs, today, other)[0].onVacation, false, "only the viewer's own vacation counts");
});

test("buildTodayRows: a row checked on a vacation day is still marked but counts as done, not excused (decision 127)", () => {
  const due = habit({ id: "due" });
  const checked = new Map([["due", [{ userId: "me", day: today, status: "done" as const }]]]);
  const [row] = buildTodayRows(me, [due], checked, today, vacationToday);
  assert.equal(row.onVacation, true);
  assert.equal(row.doneToday, true);
  assert.equal(isExcused(row), false);
  assert.equal(isExcused(buildTodayRows(me, [due], noLogs, today, vacationToday)[0]), true, "undone is excused");
});

test("buildTodayRows: the vacation window is inclusive on its last day and over the day after", () => {
  const due = habit({ id: "due" });
  const lastDay = new Map([["me", [{ start: d(2026, 11, 1), end: d(2026, 11, 5) }]]]);
  const over = new Map([["me", [{ start: d(2026, 11, 1), end: d(2026, 11, 4) }]]]);
  assert.equal(buildTodayRows(me, [due], noLogs, today, lastDay)[0].onVacation, true);
  assert.equal(buildTodayRows(me, [due], noLogs, today, over)[0].onVacation, false);
});

test("allRequiredDoneToday: vacation and skipped-this-week rows leave the confetti rule, so an all-excused day has none", () => {
  const row = (extra: object) => ({ ...flags("required", false, false), ...extra });
  assert.equal(allRequiredDoneToday([row({ onVacation: true })]), false);
  assert.equal(allRequiredDoneToday([row({ skippedThisWeek: true })]), false);
  assert.equal(allRequiredDoneToday([row({ onVacation: true }), flags("required", true, false)]), true);
  assert.equal(allRequiredDoneToday([row({ skippedThisWeek: true }), flags("required", false, false)]), false);
  // Decision 127: a vacation row that was done counts as a required, done row.
  assert.equal(allRequiredDoneToday([{ ...flags("required", true, false), onVacation: true }]), true);
  assert.equal(allRequiredDoneToday([{ ...flags("required", true, false), onVacation: true }, row({})]), false);
});

test("allRequiredDoneToday: a week-skipped row done anyway counts as a required, done row (decision 130)", () => {
  assert.equal(allRequiredDoneToday([{ ...flags("required", true, false), skippedThisWeek: true }]), true);
  assert.equal(allRequiredDoneToday([{ ...flags("required", true, false), skippedThisWeek: true }, flags("required", false, false)]), false);
});

test("buildTodayRows: a chore moved to today is required today with the 'This week only' tag", () => {
  const chore = habit({ id: "bins", kind: "chore", schedule: "weekdays", weekdays: MONDAYS_ONLY, weekOverrides: [{ weekStart: thisWeek, fromWeekday: 1, action: "moved", toWeekday: 4 }] });
  const [row] = buildTodayRows(me, [chore], noLogs, today);
  assert.equal(row.dueState, "required");
  assert.equal(row.weekTag, "This week only");
  assert.equal(row.skippedThisWeek, false);
});

test("buildTodayRows: a chore moved off today stays out, unless it was already checked", () => {
  const chore = habit({ id: "bins", kind: "chore", schedule: "weekdays", weekdays: THURSDAY_ONLY, weekOverrides: [{ weekStart: thisWeek, fromWeekday: 4, action: "moved", toWeekday: 6 }] });
  assert.equal(buildTodayRows(me, [chore], noLogs, today).length, 0);
  const [row] = buildTodayRows(me, [chore], logsFor("bins", [{ day: today, status: "done", userId: "me" }]), today);
  assert.equal(row.weekTag, "Moved to Sat");
});

test("buildTodayRows: a chore skipped this week is excused, tagged, and still shows", () => {
  const chore = habit({ id: "bins", kind: "chore", schedule: "weekdays", weekdays: THURSDAY_ONLY, weekOverrides: [{ weekStart: thisWeek, fromWeekday: 4, action: "skipped", toWeekday: null }] });
  const [row] = buildTodayRows(me, [chore], noLogs, today);
  assert.equal(row.skippedThisWeek, true);
  assert.equal(row.weekTag, "Skipped this week");
  assert.equal(row.dueState, "required");
  const nextWeek = new Date("2026-11-09T00:00:00Z");
  const later = habit({ id: "bins", kind: "chore", schedule: "weekdays", weekdays: THURSDAY_ONLY, weekOverrides: [{ weekStart: nextWeek, fromWeekday: 4, action: "skipped", toWeekday: null }] });
  assert.equal(buildTodayRows(me, [later], noLogs, today)[0].skippedThisWeek, false, "another week's change does not apply");
});

test("buildTodayRows: a carried-over chore day that this week's change took away is not carried", () => {
  // Carry-over on, due Mondays, Monday Nov 2 skipped this week and unchecked: not a missed day.
  const monday = new Date("2026-11-02T00:00:00Z"); // the Monday that starts the week
  const base = { id: "bins", kind: "chore", schedule: "weekdays", weekdays: MONDAYS_ONLY, carryOver: true, createdAt: new Date("2026-10-01T12:00:00Z") };
  assert.notEqual(buildTodayRows(me, [habit(base)], noLogs, today)[0]?.carriedFrom ?? null, null, "baseline: Monday is carried");
  const skipped = habit({ ...base, weekOverrides: [{ weekStart: monday, fromWeekday: 1, action: "skipped", toWeekday: null }] });
  assert.equal(buildTodayRows(me, [skipped], noLogs, today).length, 0);
});

test("buildTodayRows: a chore row has no streak label of its own, though the number stays (decision 120)", () => {
  const chore = habit({ id: "dishes", kind: "chore", participants: [withStreak("me", 12, new Date("2026-11-04T00:00:00Z")), withStreak("sib", 5, new Date("2026-11-04T00:00:00Z"))] });
  const [row] = buildTodayRows(me, [chore], noLogs, today);
  assert.equal(row.streak, 12);
  assert.equal(row.streakLabel, null);
  assert.deepEqual(row.participants.map((p) => p.streakLabel), [null, null]);
  const [habitRow] = buildTodayRows(me, [{ ...chore, kind: "habit" }], noLogs, today);
  assert.equal(habitRow.streakLabel, "12 days");
});

test("buildTodayPage: an all-vacation day with nothing done has no confetti; a row done on it does (decision 127)", () => {
  const undone = buildTodayPage(me, [habit({ id: "a" })], noLogs, today, vacationToday);
  assert.equal(undone.confetti, false);
  const page = buildTodayPage(me, [habit({ id: "a" })], logsFor("a", [{ day: today, status: "done", userId: "me" }]), today, vacationToday);
  assert.equal(page.confetti, true);
});
