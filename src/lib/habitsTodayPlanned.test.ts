// Pins habitsToday.ts for planned days and Pick a day prompts.
// "Today" is Thursday 2026-11-05; see testing/habitsTodayFixtures.ts.
// Siblings (all pin habitsToday.ts): habitsTodayRows.test.ts, habitsTodayVacation.test.ts, habitsTodayPast.test.ts, habitsTodayHours.test.ts.

import { test } from "node:test";
import assert from "node:assert/strict";
import type { CalendarDate } from "./householdDate";
import { buildTodayPage, buildTodayRows, sharedNeedsMorePeople } from "./habitsToday";
import { d, habit, logsFor, me, noLogs, old, stranger, today } from "./testing/habitsTodayFixtures";

// --- Planned days (decisions 143, 145) -------------------------------------

const weeklyTwice = (id: string) => habit({ id, schedule: "weekly", times: 2 });
const plannedOn = (id: string, ...days: CalendarDate[]) => new Map([[id, days]]);

test("buildTodayRows: a weekly habit is open until planned for today, then a required row that says so", () => {
  const [open] = buildTodayRows(me, [weeklyTwice("w")], noLogs, today);
  assert.equal(open.dueState, "open");
  assert.equal(open.plannedToday, false);
  const [planned] = buildTodayRows(me, [weeklyTwice("w")], noLogs, today, new Map(), plannedOn("w", today));
  assert.equal(planned.dueState, "required");
  assert.equal(planned.plannedToday, true);
});

test("buildTodayRows: a day planned for later carries its label (decision 162)", () => {
  const [row] = buildTodayRows(me, [weeklyTwice("w")], noLogs, today, new Map(), plannedOn("w", d(2026, 11, 7)));
  assert.equal(row.plannedLater, "Planned for Sat");
  const [none] = buildTodayRows(me, [weeklyTwice("w")], noLogs, today);
  assert.equal(none.plannedLater, null);
});

test("buildTodayRows: no 'Planned for' once the period target is met", () => {
  const once = habit({ id: "w", schedule: "weekly", times: 1 });
  const [row] = buildTodayRows(me, [once], logsFor("w", [{ userId: "me", day: today, status: "done" }]), today, new Map(), plannedOn("w", d(2026, 11, 7)));
  assert.equal(row.dueState, "none");
  assert.equal(row.plannedLater, null);
});

test("buildTodayRows: a day planned for later is not planned today", () => {
  const [row] = buildTodayRows(me, [weeklyTwice("w")], noLogs, today, new Map(), plannedOn("w", d(2026, 11, 7)));
  assert.equal(row.dueState, "open");
  assert.equal(row.plannedToday, false);
});

test("buildTodayPage: a planned row is required (so it holds the confetti back), an unplanned open one is not", () => {
  const unplanned = buildTodayPage(me, [weeklyTwice("w")], noLogs, today);
  assert.equal(unplanned.confetti, false);
  const done = logsFor("w", [{ userId: "me", day: today, status: "done" }]);
  const planned = buildTodayPage(me, [weeklyTwice("w")], noLogs, today, new Map(), [], undefined, plannedOn("w", today));
  assert.equal(planned.rows[0].dueState, "required");
  assert.equal(planned.confetti, false); // required and not yet done
  const finished = buildTodayPage(me, [weeklyTwice("w")], done, today, new Map(), [], undefined, plannedOn("w", today));
  assert.equal(finished.rows[0].doneToday, true);
  assert.equal(finished.rows[0].plannedToday, true);
});

// --- Pick a day prompts reach the page (decisions 39, 142, 143; the rules are pinned in habitsPrompts.test.ts) ---

const friday = d(2026, 11, 6);

test("prompts: the page carries them, but not for an archived habit or someone else's", () => {
  assert.equal(buildTodayPage(me, [weeklyTwice("w")], noLogs, friday).prompts.length, 1);
  assert.deepEqual(buildTodayPage(me, [{ ...weeklyTwice("w"), archivedAt: old }], noLogs, friday).prompts, []);
  assert.deepEqual(buildTodayPage(stranger, [weeklyTwice("w")], noLogs, friday).prompts, []);
});

test("prompts: only the viewer's own vacation silences them", () => {
  const mine = new Map([["me", [{ start: d(2026, 11, 3), end: d(2026, 11, 6) }]]]);
  assert.deepEqual(buildTodayPage(me, [weeklyTwice("w")], noLogs, friday, mine).prompts, []);
  const someoneElse = new Map([["stranger", [{ start: d(2026, 11, 3), end: d(2026, 11, 6) }]]]);
  assert.equal(buildTodayPage(me, [weeklyTwice("w")], noLogs, friday, someoneElse).prompts.length, 1);
});

test("sharedNeedsMorePeople: Together or Side by side with fewer than two people is refused, Just me never is", () => {
  assert.equal(sharedNeedsMorePeople(true, 0), true);
  assert.equal(sharedNeedsMorePeople(true, 1), true);
  assert.equal(sharedNeedsMorePeople(true, 2), false);
  assert.equal(sharedNeedsMorePeople(true, 5), false);
  assert.equal(sharedNeedsMorePeople(false, 1), false);
});
