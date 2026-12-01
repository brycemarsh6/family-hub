// Pins the perfect-days count the Report's week view carries for the
// dashboard's Week report tile: the stats page's rule (every required habit
// done or skipped; chores, vacation days and nothing-required days never
// count), from the week's Monday through today. "Today" is Thursday 2026-11-05.
// Covers habitsReport.ts (the week view's `perfectDays`); the rest of habitsReport.ts is pinned in habitsReport.test.ts.

import { test } from "node:test";
import assert from "node:assert/strict";
import type { CalendarDate } from "./householdDate";
import type { HabitActor, HabitLogDay, Vacation } from "./habits/types";
import { buildHabitReport, type ReportData } from "./habitsReport";
import { reportScope, type ReportParams } from "./habitsReportScope";
import type { TodayHabitInput } from "./habitsToday";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
const today = d(2026, 11, 5);
const OCT_1 = new Date("2026-10-01T18:00:00Z");
const amy: HabitActor = { userId: "amy", role: "parent" };
const people = [{ id: "amy", displayName: "Amy Marsh", avatarColor: "blue" }];

function habit(id: string, overrides: Partial<TodayHabitInput> = {}): TodayHabitInput {
  return {
    id, title: id, icon: null, kind: "habit", mode: "build", timeOfDay: null, lifeArea: null, sharing: "each",
    isPrivate: false, everyone: false, carryOver: false, schedule: "daily", weekdays: null, times: null, anchorWeek: null,
    createdAt: OCT_1, archivedAt: null,
    participants: [{ userId: "amy", sortOrder: 0, joinedAt: OCT_1, user: { displayName: "amy", avatarColor: "blue", deactivatedAt: null } }],
    ...overrides,
  };
}

const log = (day: CalendarDate, status: HabitLogDay["status"] = "done"): HabitLogDay => ({ day, status });

function perfectDays(habits: TodayHabitInput[], logs: Record<string, HabitLogDay[]>, week = d(2026, 11, 2), vacations: Vacation[] = []) {
  const params: ReportParams = { view: "week", week, month: d(2026, 11, 1), year: 2026, person: null, filter: "all", item: null };
  const data: ReportData = { logsByHabit: new Map(Object.entries(logs)), overridesByHabit: new Map(), vacations };
  return buildHabitReport(reportScope(amy, params, habits, people, today), data, today).perfectDays;
}

const nov = (...days: number[]) => days.map((day) => log(d(2026, 11, day)));

test("perfect days: a day counts when every required habit is done or skipped, through today only", () => {
  const habits = [habit("a"), habit("b")];
  const logs = { a: [...nov(2, 3, 4, 5), log(d(2026, 11, 6))], b: [...nov(2), log(d(2026, 11, 3), "skipped"), ...nov(5)] };
  // Mon: both done. Tue: done and skipped. Wed: only a. Thu (today): both. Fri is after today.
  assert.equal(perfectDays(habits, logs), 3);
});

test("perfect days: a late check keeps the day missed", () => {
  assert.equal(perfectDays([habit("a")], { a: [log(d(2026, 11, 2), "late"), ...nov(3)] }), 1);
});

test("perfect days: chores never count or break a day", () => {
  const habits = [habit("a"), habit("chore", { kind: "chore" })];
  assert.equal(perfectDays(habits, { a: nov(2, 3) }), 2);
});

test("perfect days: a vacation day is neither perfect nor imperfect", () => {
  const vacations = [{ start: d(2026, 11, 3), end: d(2026, 11, 3) }];
  assert.equal(perfectDays([habit("a")], { a: nov(2, 3, 4) }, d(2026, 11, 2), vacations), 2);
});

test("perfect days: a past week counts the whole week; other views carry none", () => {
  const week = [...Array.from({ length: 6 }, (_, index) => log(d(2026, 10, 26 + index))), log(d(2026, 11, 1))];
  assert.equal(perfectDays([habit("a")], { a: week }, d(2026, 10, 26)), 7);
  const params: ReportParams = { view: "month", week: d(2026, 11, 2), month: d(2026, 11, 1), year: 2026, person: null, filter: "all", item: null };
  const month = buildHabitReport(reportScope(amy, params, [habit("a")], people, today), { logsByHabit: new Map(), overridesByHabit: new Map(), vacations: [] }, today);
  assert.equal(month.perfectDays, null);
});
