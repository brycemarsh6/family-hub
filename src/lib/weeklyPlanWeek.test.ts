// Pins weeklyPlanWeek.ts: Monday to Sunday weeks, the This/Next choice, the
// strict URL parsers and the stored shape. Must pass under TZ=UTC and Denver.

import { test } from "node:test";
import assert from "node:assert/strict";
import { householdToday } from "./assistant/today";
import {
  choiceForWeek,
  defaultWeekChoice,
  liveHabitsWeek,
  mondayOf,
  parseHistoryWeek,
  parseSessionWeek,
  previousWeek,
  weekForChoice,
  weekFromStored,
  weekKey,
  weekStartInstant,
} from "./weeklyPlanWeek";

const day = (text: string) => householdToday(new Date(), text)!;
const monday = (text: string) => weekKey(mondayOf(day(text)));

test("every weekday of one week maps to that week's Monday", () => {
  for (const text of ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29"]) {
    assert.equal(monday(text), "2026-11-23");
  }
  assert.equal(monday("2026-11-30"), "2026-11-30");
});

test("Sunday defaults to next week and Monday to Saturday to this week", () => {
  for (const text of ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28"]) {
    assert.equal(defaultWeekChoice(day(text)), "this");
  }
  assert.equal(defaultWeekChoice(day("2026-11-29")), "next");
});

test("this week is today's Monday and next week is seven days on", () => {
  const today = day("2026-11-25");
  assert.equal(weekKey(weekForChoice(today, "this")), "2026-11-23");
  assert.equal(weekKey(weekForChoice(today, "next")), "2026-11-30");
  assert.equal(weekKey(weekForChoice(day("2026-11-29"), "next")), "2026-11-30");
});

test("the daylight saving end week (2026-11-01) keeps whole Mondays", () => {
  assert.equal(monday("2026-10-31"), "2026-10-26");
  assert.equal(monday("2026-11-01"), "2026-10-26");
  assert.equal(monday("2026-11-02"), "2026-11-02");
  assert.equal(weekKey(weekForChoice(day("2026-11-01"), "next")), "2026-11-02");
  assert.equal(weekKey(weekForChoice(day("2026-10-28"), "next")), "2026-11-02");
});

test("the daylight saving start week (2026-03-08) keeps whole Mondays", () => {
  assert.equal(monday("2026-03-07"), "2026-03-02");
  assert.equal(monday("2026-03-08"), "2026-03-02");
  assert.equal(monday("2026-03-09"), "2026-03-09");
  assert.equal(weekKey(weekForChoice(day("2026-03-08"), "next")), "2026-03-09");
});

test("a Monday 05:30Z is still Sunday in Denver, and 07:30Z is Monday", () => {
  const early = householdToday(new Date("2026-11-30T05:30:00Z"))!;
  assert.equal(weekKey(early), "2026-11-29");
  assert.equal(defaultWeekChoice(early), "next");
  const later = householdToday(new Date("2026-11-30T07:30:00Z"))!;
  assert.equal(weekKey(later), "2026-11-30");
  assert.equal(defaultWeekChoice(later), "this");
});

test("choiceForWeek names this week and next week, and nothing else", () => {
  const today = day("2026-11-25");
  assert.equal(choiceForWeek(today, day("2026-11-23")), "this");
  assert.equal(choiceForWeek(today, day("2026-11-30")), "next");
  assert.equal(choiceForWeek(today, day("2026-11-16")), null);
  assert.equal(choiceForWeek(today, day("2026-12-07")), null);
});

test("parseSessionWeek accepts this and next Monday only", () => {
  const today = day("2026-11-25");
  assert.equal(weekKey(parseSessionWeek("2026-11-23", today)!), "2026-11-23");
  assert.equal(weekKey(parseSessionWeek("2026-11-30", today)!), "2026-11-30");
  assert.equal(parseSessionWeek("2026-11-16", today), null);
  assert.equal(parseSessionWeek("2026-12-07", today), null);
  assert.equal(parseSessionWeek("2026-11-24", today), null);
  assert.equal(parseSessionWeek("2026-02-30", today), null);
  assert.equal(parseSessionWeek(["2026-11-23"], today), null);
  assert.equal(parseSessionWeek(20261123, today), null);
  assert.equal(parseSessionWeek(undefined, today), null);
});

test("parseHistoryWeek accepts a Monday before this week and refuses this week and later ones", () => {
  const today = day("2026-11-25");
  assert.equal(weekKey(parseHistoryWeek("2026-11-16", today)!), "2026-11-16");
  assert.equal(parseHistoryWeek("2026-11-23", today), null);
  assert.equal(parseHistoryWeek("2026-11-30", today), null);
  assert.equal(parseHistoryWeek("2026-11-17", today), null);
  assert.equal(parseHistoryWeek(["2026-11-16"], today), null);
});

test("previousWeek steps back seven days across a month", () => {
  assert.equal(weekKey(previousWeek(day("2026-12-07"))), "2026-11-30");
  assert.equal(weekKey(previousWeek(day("2026-03-02"))), "2026-02-23");
});

test("a week round trips through its stored UTC-midnight instant", () => {
  const week = day("2026-11-30");
  const stored = weekStartInstant(week);
  assert.equal(stored.toISOString(), "2026-11-30T00:00:00.000Z");
  assert.deepEqual(weekFromStored(stored), week);
});

test("liveHabitsWeek is the Monday after the Habits week's Sunday, for a Sunday, a Monday and a Saturday", () => {
  assert.equal(weekKey(liveHabitsWeek(day("2026-11-29"))), "2026-11-30");
  assert.equal(weekKey(liveHabitsWeek(day("2026-11-30"))), "2026-11-30");
  assert.equal(weekKey(liveHabitsWeek(day("2026-12-05"))), "2026-11-30");
  assert.equal(weekKey(liveHabitsWeek(day("2026-12-06"))), "2026-12-07");
});
