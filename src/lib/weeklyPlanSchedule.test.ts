// Pins weeklyPlanSchedule.ts: the add kinds, what a prep is, where the forms
// start, who starts ticked and the summary's limit.

import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarBackHref } from "./calendarBackLink";
import { SCHEDULE_START_HOUR, eventWhenLabel, isPrepAdd, parseAddKind, scheduleSeed, scheduleSeedPeople, stepCalendarHref, summaryScheduled } from "./weeklyPlanSchedule";

test("kinds parse and refuse", () => {
  assert.equal(parseAddKind("event"), "event");
  assert.equal(parseAddKind("task"), "task");
  assert.equal(parseAddKind("meals"), null);
  assert.equal(parseAddKind(undefined), null);
  assert.equal(parseAddKind(7), null);
});

test("a prep is an add with a stored meal key", () => {
  assert.equal(isPrepAdd({ mealKeys: "" }), false);
  assert.equal(isPrepAdd({ mealKeys: "2026-11-30:Dinner" }), true);
});

test("planning next week seeds Monday at 9", () => {
  const monday = { year: 2026, month: 11, day: 30 };
  assert.equal(SCHEDULE_START_HOUR, 9);
  assert.deepEqual(scheduleSeed(monday, { year: 2026, month: 11, day: 29 }), { dateISO: "2026-11-30", startHour: 9 });
});

test("planning the current week seeds nothing (Monday and Saturday)", () => {
  const monday = { year: 2026, month: 11, day: 30 };
  assert.deepEqual(scheduleSeed(monday, { year: 2026, month: 11, day: 30 }), { dateISO: null, startHour: null });
  assert.deepEqual(scheduleSeed(monday, { year: 2026, month: 12, day: 5 }), { dateISO: null, startHour: null });
});

test("the daylight saving week and a year end seed by calendar day", () => {
  // Monday 2026-11-02 follows the fall-back Sunday 2026-11-01.
  assert.deepEqual(scheduleSeed({ year: 2026, month: 11, day: 2 }, { year: 2026, month: 11, day: 1 }), { dateISO: "2026-11-02", startHour: 9 });
  assert.deepEqual(scheduleSeed({ year: 2026, month: 11, day: 2 }, { year: 2026, month: 11, day: 3 }), { dateISO: null, startHour: null });
  // Monday 2026-12-28 and the year end.
  assert.deepEqual(scheduleSeed({ year: 2026, month: 12, day: 28 }, { year: 2026, month: 12, day: 27 }), { dateISO: "2026-12-28", startHour: 9 });
  assert.deepEqual(scheduleSeed({ year: 2026, month: 12, day: 28 }, { year: 2027, month: 1, day: 1 }), { dateISO: null, startHour: null });
});

test("people: Together ticks everyone with the viewer first, Separate only the viewer", () => {
  const others = [{ id: "emily" }, { id: "sam" }];
  const roster = ["bryce", "emily", "sam"];
  assert.deepEqual(scheduleSeedPeople({ sharing: "together", others }, "bryce", roster), ["bryce", "emily", "sam"]);
  assert.deepEqual(scheduleSeedPeople({ sharing: "each", others }, "bryce", roster), ["bryce"]);
});

test("people: someone not on the roster (deactivated) is left out, the viewer stays first", () => {
  const others = [{ id: "bryce" }, { id: "gone" }, { id: "emily" }];
  assert.deepEqual(scheduleSeedPeople({ sharing: "together", others }, "bryce", ["bryce", "emily"]), ["bryce", "emily"]);
});

test("an event's label: all-day is date only, timed has the clock (household zone)", () => {
  assert.equal(eventWhenLabel({ startAt: new Date("2026-11-30T00:00:00.000Z"), allDay: true }), "Mon, Nov 30");
  assert.equal(eventWhenLabel({ startAt: new Date("2026-11-30T21:00:00.000Z"), allDay: false }), "Mon, Nov 30, 2:00 PM");
});

test("the summary shows up to three and counts the rest", () => {
  assert.deepEqual(summaryScheduled([]), { shown: [], more: 0 });
  assert.deepEqual(summaryScheduled([1, 2, 3]), { shown: [1, 2, 3], more: 0 });
  assert.deepEqual(summaryScheduled([1, 2, 3, 4, 5]), { shown: [1, 2, 3], more: 2 });
});

test("the View calendar link opens the planning week and its back value is one Calendar accepts", () => {
  const href = stepCalendarHref("2026-11-30", "topic_1");
  assert.equal(href, "/calendar?date=2026-11-30&back=%2Fweekly-planning%2Fsession%3Fweek%3D2026-11-30%26topic%3Dtopic_1");
  const params = new URL(href, "https://example.test").searchParams;
  assert.equal(params.get("date"), "2026-11-30");
  assert.equal(calendarBackHref(params.get("back")), "/weekly-planning/session?week=2026-11-30&topic=topic_1");
});
