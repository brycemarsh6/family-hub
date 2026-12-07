// Pins habitsHours.ts: the hours words (decisions 187 to 199), the row view,
// what an hours habit overrides on a Today row, the goal-plan view and the
// stats page's hours data. "Today" is Friday 2026-11-06 unless said otherwise;
// days are plain calendar days, so the results are the same in every time zone.

import { test } from "node:test";
import assert from "node:assert/strict";
import type { CalendarDate } from "./householdDate";
import type { HabitActor, TimeEntry } from "./habits/types";
import {
  addHoursMinutes,
  lastWeekAfterText,
  buildHoursStats,
  formatAmount,
  formatHours,
  goalHoursLine,
  goalLeftLine,
  timeAWeek,
  formatTime,
  hoursDoneText,
  hoursRowFields,
  hoursSpecOf,
  hoursViewFor,
  managerHours,
  planHoursView,
  sheetToday,
  type HoursSpec,
  type StatsTimeEntry,
} from "./habitsHours";
import { buildStatsData, type StatsBuildInput } from "./habitsFamily";
import type { GoalRow } from "./goals";
import type { PlanHabit, PlanItemRow } from "./goalsProgress";
import { weekRecap } from "./goalsRecap";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
const friday = d(2026, 11, 6);
const saturday = d(2026, 11, 7);
const sunday = d(2026, 11, 8);
const monday = d(2026, 11, 9);
const spec: HoursSpec = { targetMinutes: 600, paceDays: "monsat", timeUnit: "hours", since: null };
const entry = (day: CalendarDate, minutes: number, userId = "me"): TimeEntry => ({ day, minutes, userId });

test("formatHours: whole hours plus quarters, under an hour as the fraction alone", () => {
  assert.equal(formatHours(0), "0");
  assert.equal(formatHours(15), "¼");
  assert.equal(formatHours(30), "½");
  assert.equal(formatHours(45), "¾");
  assert.equal(formatHours(60), "1");
  assert.equal(formatHours(90), "1½");
  assert.equal(formatHours(105), "1¾");
  assert.equal(formatHours(600), "10");
  assert.equal(formatHours(690), "11½");
});

test("formatAmount: minutes under an hour, else hours with the right unit", () => {
  assert.equal(formatAmount(30, "hours"), "30 min");
  assert.equal(formatAmount(60, "hours"), "1 hour");
  assert.equal(formatAmount(90, "hours"), "1½ hours");
  assert.equal(formatAmount(120, "hours"), "2 hours");
  assert.equal(formatAmount(720, "hours"), "12 hours");
});

test("timeAWeek: Manage's line, singular at one hour (decision 199)", () => {
  assert.equal(timeAWeek(360, "hours"), "6 hours a week");
  assert.equal(timeAWeek(60, "hours"), "1 hour a week");
});

// ---- Minutes habits (mission 127) ----

const minutesSpec: HoursSpec = { targetMinutes: 120, paceDays: "monsat", timeUnit: "minutes", since: null };

test("minutes words: '120 min a week', amounts always in min, never a quarter", () => {
  assert.equal(timeAWeek(120, "minutes"), "120 min a week");
  assert.equal(timeAWeek(15, "minutes"), "15 min a week");
  assert.equal(formatAmount(20, "minutes"), "20 min");
  assert.equal(formatAmount(90, "minutes"), "90 min");
  assert.equal(formatAmount(720, "minutes"), "720 min");
  assert.equal(formatTime(20, "minutes"), "20");
  assert.notEqual(formatTime(20, "minutes"), "¼");
  assert.equal(formatTime(20, "hours"), "¼", "an hours habit keeps its quarters");
});

test("minutes row view: '45 of 120 min this week', '75 min left · about 15 a day' and the unit survives a tap", () => {
  const view = hoursViewFor(minutesSpec, "me", [entry(d(2026, 11, 9), 45)], d(2026, 11, 9), []);
  assert.equal(view.doneText, "45 of 120 min this week");
  assert.equal(view.leftShort, "75 min left");
  assert.equal(view.leftText, "75 min left · about 15 a day"); // Mon to Sat is 6 days: 75 / 6 = 12.5, up to 15
  assert.equal(view.unit, "minutes");
  const tapped = addHoursMinutes(view, 20);
  assert.equal(tapped.unit, "minutes");
  assert.equal(tapped.doneText, "65 of 120 min this week");
  assert.equal(tapped.leftShort, "55 min left");
  assert.equal(addHoursMinutes(tapped, 55).doneText, "120 of 120 min this week · done");
});

test("minutes row view: the last counted day reads '· today' and the pace shows exact minutes", () => {
  const view = hoursViewFor(minutesSpec, "me", [entry(d(2026, 11, 2), 50)], saturday, []);
  assert.equal(view.leftText, "70 min left · today");
  const odd = hoursViewFor({ ...minutesSpec, targetMinutes: 70 }, "me", [], friday, []);
  assert.equal(odd.leftText, "70 min left · about 35 a day");
  assert.equal(hoursViewFor({ ...minutesSpec, targetMinutes: 75 }, "me", [], d(2026, 11, 5), []).leftText, "75 min left · about 25 a day", "Thursday to Saturday: 3 days");
});

test("minutes row view: last week's line and goal lines read in min", () => {
  const view = hoursViewFor(minutesSpec, "me", [entry(d(2026, 11, 2), 45)], d(2026, 11, 9), []);
  assert.equal(lastWeekAfterText(view, 20), "65 of 120 min last week");
  const plan = planHoursView({ targetMinutes: 120, paceDays: "monsat", timeUnit: "minutes", forUserId: "me", entries: [entry(d(2026, 11, 2), 45)] }, friday);
  assert.equal(goalHoursLine("Guitar", plan), "Guitar · 45 of 120 min this week");
  assert.equal(goalLeftLine("Guitar", plan), "Guitar · 75 min left");
  assert.equal(hoursDoneText(45, 120, "last week", "minutes"), "45 of 120 min last week");
  assert.equal(hoursDoneText(120, 120, "this week", "minutes"), "120 of 120 min this week · done");
  assert.equal(managerHours({ track: "hours", weeklyMinutes: 120, paceDays: "monsat", timeUnit: "minutes", hoursSince: null })?.text, "120 min a week");
});

test("minutes stats: 'Thu · 20 min', totals and last weeks in minutes, 'Switched to time on'", () => {
  const data = hoursStats([stored("a", d(2026, 11, 5), 20), stored("b", d(2026, 11, 2), 45), stored("c", d(2026, 10, 30), 30)], {
    spec: { targetMinutes: 120, paceDays: "monsat", timeUnit: "minutes", since: friday },
  });
  assert.deepEqual(data.entries.thisWeek.map((e) => e.label), ["Thu · 20 min", "Mon · 45 min"]);
  assert.equal(data.entries.thisWeek.some((e) => e.label.includes("¼")), false);
  assert.equal(data.tiles.totalText, "95");
  assert.equal(data.lastWeeksText, "Last 4 weeks: 0 · 0 · 30 · 65 so far");
  assert.equal(data.view.doneText, "65 of 120 min this week");
  assert.equal(data.switchedText, "Switched to time on Nov 6");
});

test("the row view: '6½ of 10 hours this week', '3½ hours left · about 1¾ a day' and the bar", () => {
  const view = hoursViewFor(spec, "me", [entry(d(2026, 11, 2), 390)], friday, []);
  assert.equal(view.doneText, "6½ of 10 hours this week");
  assert.equal(view.leftText, "3½ hours left · about 1¾ a day"); // Friday and Saturday count: 210 / 2 = 105
  assert.equal(view.leftShort, "3½ hours left");
  assert.equal(view.met, false);
  assert.equal(view.fraction, 0.65);
  assert.equal(view.daysLeft, 2);
  assert.equal(view.paceDays, "monsat");
});

test("the row view: the last counted day reads '· today' (decision 188), and '1 hour left' is singular", () => {
  assert.equal(hoursViewFor(spec, "me", [entry(d(2026, 11, 2), 360)], saturday, []).leftText, "4 hours left · today");
  const one = hoursViewFor(spec, "me", [entry(d(2026, 11, 2), 540)], saturday, []);
  assert.equal(one.leftShort, "1 hour left");
  assert.equal(one.leftText, "1 hour left · today");
});

test("the row view: a Monday with Mon to Sat counts six days; Every day counts seven; the Sunday ends the week", () => {
  assert.equal(hoursViewFor(spec, "me", [], monday, []).daysLeft, 6, "the new week starts empty on Monday the 9th: Mon to Sat");
  assert.equal(hoursViewFor(spec, "me", [], monday, []).leftText, "10 hours left · about 1¾ a day"); // 600 / 6 = 100, up to 105
  assert.equal(hoursViewFor({ ...spec, paceDays: "every" }, "me", [], monday, []).daysLeft, 7);
  assert.equal(hoursViewFor(spec, "me", [], sunday, []).daysLeft, 0, "Sunday the 8th is the last day of its week and Mon to Sat skips it");
  assert.equal(hoursViewFor({ ...spec, paceDays: "every" }, "me", [], sunday, []).daysLeft, 1);
});

test("the row view: met reads done, with no left line (decision 189); over the goal keeps the real total", () => {
  const met = hoursViewFor(spec, "me", [entry(d(2026, 11, 2), 600)], friday, []);
  assert.equal(met.doneText, "10 of 10 hours this week · done");
  assert.equal(met.leftText, null);
  assert.equal(met.leftShort, null);
  assert.equal(met.met, true);
  const over = hoursViewFor(spec, "me", [entry(d(2026, 11, 2), 690)], friday, []);
  assert.equal(over.doneText, "11½ of 10 hours this week · done");
  assert.equal(over.fraction, 1);
});

test("the row view: under an hour reads as the fraction, one person's entries only, last week not counted", () => {
  assert.equal(hoursViewFor(spec, "me", [entry(d(2026, 11, 3), 30)], friday, []).doneText, "½ of 10 hours this week");
  const mixed = [entry(d(2026, 11, 3), 120, "you"), entry(d(2026, 10, 30), 300), entry(d(2026, 11, 2), 60)];
  assert.equal(hoursViewFor(spec, "me", mixed, friday, []).doneText, "1 of 10 hours this week");
  assert.equal(hoursDoneText(30, 60, "last week", "hours"), "½ of 1 hour last week");
});

test("a vacation leaves its days out of the pace but the row still shows (time can be logged)", () => {
  const view = hoursViewFor(spec, "me", [], friday, [{ start: friday, end: friday }]);
  assert.equal(view.daysLeft, 1);
  assert.equal(view.leftText, "10 hours left · today");
});

test("a row view carries last week's minutes and the server's today; the sheet's last-week line adds to them", () => {
  const view = hoursViewFor(spec, "me", [entry(d(2026, 10, 30), 300), entry(d(2026, 10, 31), 60, "you"), entry(d(2026, 11, 2), 60)], friday, []);
  assert.equal(view.lastWeek, 300, "only this person's");
  assert.equal(view.today, "2026-11-06");
  assert.equal(lastWeekAfterText(view, 90), "6½ of 10 hours last week");
  assert.equal(addHoursMinutes(view, 30).lastWeek, 300);
});

test("planHoursView: only forUserId's entries count, and nobody's when forUserId is null", () => {
  const mixed = [entry(d(2026, 11, 2), 120, "me"), entry(d(2026, 11, 3), 60, "you")];
  assert.equal(planHoursView({ targetMinutes: 600, paceDays: "monsat", forUserId: "you", entries: mixed }, friday).done, 60);
  const nobody = planHoursView({ targetMinutes: 600, paceDays: "monsat", forUserId: null, entries: mixed }, friday);
  assert.equal(nobody.done, 0);
  assert.equal(nobody.forUserId, null);
});

test("addHoursMinutes redraws the way the server would", () => {
  const before = hoursViewFor(spec, "me", [entry(d(2026, 11, 2), 390)], friday, []);
  const after = addHoursMinutes(before, 120);
  assert.equal(addHoursMinutes(after, 120).doneText, "10½ of 10 hours this week · done");
});

test("hoursSpecOf and managerHours: only a usable hours habit; the hours columns may be left off", () => {
  assert.equal(hoursSpecOf({}), null);
  assert.equal(hoursSpecOf({ track: "checks", weeklyMinutes: 300 }), null);
  assert.equal(hoursSpecOf({ track: "hours", weeklyMinutes: null }), null, "no goal: a plain weekly habit");
  assert.deepEqual(hoursSpecOf({ track: "hours", weeklyMinutes: 300, paceDays: "every" }), { targetMinutes: 300, paceDays: "every", timeUnit: "hours", since: null });
  assert.equal(managerHours({ track: "hours", weeklyMinutes: 360, paceDays: null })?.text, "6 hours a week");
  assert.equal(managerHours({ track: "checks" }), null);
});

test("hoursRowFields: nothing for a checks habit; for hours always open, never required, done mirrors met", () => {
  const members = [{ userId: "me", done: false, skipped: false }, { userId: "you", done: false, skipped: false }];
  assert.deepEqual(hoursRowFields(null, "me", [], friday, () => [], members), { hours: null });
  const fields = hoursRowFields(spec, "me", [entry(d(2026, 11, 2), 600), entry(d(2026, 11, 2), 60, "you")], friday, () => [], members);
  assert.ok("dueState" in fields);
  assert.equal(fields.dueState, "open");
  assert.equal(fields.doneToday, true);
  assert.equal(fields.carriedFrom, null);
  assert.equal(fields.progress, null);
  assert.equal(fields.plannedToday, false);
  assert.equal(fields.onVacation, false);
  assert.deepEqual(fields.participants.map((p) => p.done), [true, false], "each member's own week");
});

test("goal lines: 'Calling · 6½ of 10 hours this week' and 'Calling · 3½ hours left'", () => {
  const view = planHoursView({ targetMinutes: 600, paceDays: "monsat", forUserId: "me", entries: [entry(d(2026, 11, 2), 390)] }, friday);
  assert.equal(goalHoursLine("Calling", view), "Calling · 6½ of 10 hours this week");
  assert.equal(goalLeftLine("Calling", view), "Calling · 3½ hours left");
  const met = planHoursView({ targetMinutes: 600, paceDays: "monsat", forUserId: "me", entries: [entry(d(2026, 11, 2), 600)] }, friday);
  assert.equal(goalLeftLine("Calling", met), "Calling");
});

// ---- The stats page ----

const amy: HabitActor = { userId: "amy", role: "parent" };
const ben: HabitActor = { userId: "ben", role: "kid" };
const stored = (id: string, day: CalendarDate, minutes: number, userId = "amy"): StatsTimeEntry => ({ id, day, minutes, userId });
const everyone = [
  { userId: "amy", displayName: "Amy", avatarColor: "blue", deactivated: false },
  { userId: "ben", displayName: "Ben", avatarColor: "red", deactivated: false },
];

function hoursStats(entries: StatsTimeEntry[], extra: Partial<Parameters<typeof buildHoursStats>[0]> = {}) {
  return buildHoursStats({
    spec: { targetMinutes: 360, paceDays: "monsat", timeUnit: "hours", since: null },
    viewer: amy,
    access: { isPrivate: false, participantIds: ["amy", "ben"] },
    subjectId: "amy",
    entries,
    people: everyone,
    vacationsByUser: new Map(),
    today: friday,
    startDay: d(2026, 1, 1),
    streak: { current: 3, best: 5 },
    sideBySide: false,
    ...extra,
  });
}

test("hours stats: 'Last 4 weeks: 6 · 7 · 6½ · 2 so far' and the Total hours tile", () => {
  const data = hoursStats([stored("a", d(2026, 10, 12), 360), stored("b", d(2026, 10, 20), 420), stored("c", d(2026, 10, 27), 390), stored("d", d(2026, 11, 2), 120)]);
  assert.equal(data.lastWeeksText, "Last 4 weeks: 6 · 7 · 6½ · 2 so far");
  assert.deepEqual(data.tiles, { current: 3, best: 5, totalText: "21½" });
  assert.equal(data.view.doneText, "2 of 6 hours this week");
});

test("hours stats: the chart runs Monday to Sunday with minutes per day", () => {
  const data = hoursStats([stored("a", d(2026, 11, 2), 60), stored("b", d(2026, 11, 2), 90), stored("c", d(2026, 11, 5), 30)]);
  assert.deepEqual(data.chartDays.map((x) => x.label), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  assert.deepEqual(data.chartDays.map((x) => x.minutes), [150, 0, 0, 30, 0, 0, 0]);
  assert.equal(data.chartDays[0].day, "2026-11-02");
  assert.equal(data.chartDays[6].day, "2026-11-08");
});

test("hours stats: entries newest first in 'This week' and 'Last week', labelled 'Thu · 1½ hours'", () => {
  const data = hoursStats([
    stored("a", d(2026, 11, 2), 60),
    stored("b", d(2026, 11, 5), 90),
    stored("c", d(2026, 10, 30), 30),
    stored("d", d(2026, 10, 20), 60), // two weeks back: neither list
    stored("e", d(2026, 11, 5), 120, "ben"), // someone else's
  ]);
  assert.deepEqual(data.entries.thisWeek.map((e) => [e.id, e.label, e.canDelete]), [["b", "Thu · 1½ hours", true], ["a", "Mon · 1 hour", true]]);
  assert.deepEqual(data.entries.lastWeek.map((e) => [e.id, e.label, e.day]), [["c", "Fri · 30 min", "2026-10-30"]]);
});

test("hours stats: a viewer who may not log for the person cannot delete their entries", () => {
  const data = hoursStats([stored("a", d(2026, 11, 2), 60, "ben")], { viewer: { userId: "tablet", role: "kid" }, subjectId: "ben" });
  assert.equal(data.entries.thisWeek[0].canDelete, false);
});

test("hours stats: 'Switched to time on Nov 6' only when the habit was a checks habit first", () => {
  assert.equal(hoursStats([], { spec: { targetMinutes: 360, paceDays: "monsat", timeUnit: "hours", since: friday } }).switchedText, "Switched to time on Nov 6");
  assert.equal(hoursStats([], { spec: { targetMinutes: 360, paceDays: "monsat", timeUnit: "hours", since: d(2026, 1, 1) } }).switchedText, null, "made as hours");
  assert.equal(hoursStats([]).switchedText, null);
});

test("hours stats: one bar per active person for Side by side, none otherwise", () => {
  const entries = [stored("a", d(2026, 11, 2), 360), stored("b", d(2026, 11, 2), 60, "ben")];
  assert.equal(hoursStats(entries).perPerson, null);
  const per = hoursStats(entries, { sideBySide: true, people: [...everyone, { userId: "old", displayName: "Old", avatarColor: "x", deactivated: true }] }).perPerson!;
  assert.deepEqual(per.map((p) => [p.userId, p.view.met, p.view.doneText]), [["amy", true, "6 of 6 hours this week · done"], ["ben", false, "1 of 6 hours this week"]]);
});

function statsInput(over: Partial<StatsBuildInput["habit"]> = {}, rest: Partial<StatsBuildInput> = {}): StatsBuildInput {
  const old = new Date("2026-01-01T12:00:00Z");
  const member = (userId: string) => ({ userId, displayName: userId, avatarColor: "blue", joinedAt: old, deactivatedAt: null, currentStreak: 2, bestStreak: 4, streakAsOf: new Date(Date.UTC(2026, 10, 6)) });
  return {
    viewer: amy,
    habit: { id: "h1", title: "Calling", icon: null, kind: "habit", mode: "build", sharing: "each", isPrivate: false, everyone: false, archivedAt: null, createdAt: old, schedule: "weekly", weekdays: null, times: 1, anchorWeek: null, track: "hours", weeklyMinutes: 360, paceDays: "monsat", hoursSince: null, ...over },
    members: [member("amy"), member("ben")],
    logs: [],
    entries: [stored("a", d(2026, 11, 2), 120)],
    vacationsByUser: new Map(),
    subjectHabits: [],
    nudgedToday: [],
    today: friday,
    month: friday,
    ...rest,
  };
}

test("buildStatsData: an hours habit gets hours data, no month calendar, no check table, no perfect days, no nudges", () => {
  const data = buildStatsData(statsInput())!;
  assert.ok(data, "the stats page never 404s for an hours habit");
  assert.equal(data.habit.track, "hours");
  assert.equal(data.habit.scheduleLabel, "6 hours a week");
  assert.deepEqual(data.calendar.cells, []);
  assert.equal(data.calendar.nothingDue, null);
  assert.equal(data.sideBySide, null);
  assert.equal(data.perfectDays, 0);
  assert.deepEqual(data.nudgeable, []);
  assert.equal(data.hours!.view.doneText, "2 of 6 hours this week");
  assert.equal(data.hours!.tiles.current, 2);
  assert.equal(data.hours!.tiles.best, 4);
  assert.equal(data.hours!.perPerson!.length, 2, "Side by side: one bar per person");
});

test("buildStatsData: a checks habit has no hours data and keeps its month calendar", () => {
  const data = buildStatsData(statsInput({ track: "checks", weeklyMinutes: null, paceDays: null }, { entries: undefined }))!;
  assert.equal(data.hours, null);
  assert.equal(data.habit.track, "checks");
  assert.equal(data.calendar.cells.length, 30);
});

test("buildStatsData: a private hours habit is seen only by its person", () => {
  assert.equal(buildStatsData(statsInput({ isPrivate: true }, { viewer: { userId: "boss", role: "admin" } })), null);
  assert.ok(buildStatsData(statsInput({ isPrivate: true }, { viewer: ben })));
});

// ---- The Sunday recap ----

test("the recap carries an hours habit's last week as '6½ of 10 hours last week'", () => {
  const goal: GoalRow = {
    id: "g1", title: "Grow", area: "financial", why: null, targetDate: new Date(Date.UTC(2026, 11, 31)), ownerId: "me",
    owner: { id: "me", displayName: "Me", avatarColor: "sky" }, visibility: "shared", measureUnit: null, startValue: null,
    targetValue: null, currentValue: null, checkedInAt: null, completedAt: null, createdAt: new Date("2026-01-01T19:00:00Z"),
  };
  const row: PlanItemRow = { id: "i1", goalId: "g1", title: "Calling", kind: "habit", timesPerPeriod: 1, period: "week", habitId: "h1", doneAt: null, sortOrder: 0, createdAt: new Date("2026-01-01T19:00:00Z") };
  const habit: PlanHabit = { spec: { schedule: "weekly", times: 1 }, schedule: { schedule: "weekly", times: 1 }, logs: [], hours: { targetMinutes: 600, paceDays: "monsat", forUserId: "me", entries: [entry(d(2026, 10, 27), 390)] } };
  const recap = weekRecap([{ goal, items: [row], habits: new Map([["h1", habit]]), checkIns: [] }], d(2026, 10, 26))!;
  assert.equal(recap.habits[0].hoursText, "6½ of 10 hours last week");
  assert.equal(recap.habits[0].met, false);
  assert.deepEqual([recap.done, recap.total], [0, 1]);
});

test("sheetToday: the later of the server day and the browser day", () => {
  assert.deepEqual(sheetToday("2026-11-07", sunday), sunday);
  assert.deepEqual(sheetToday("2026-11-08", saturday), sunday);
  assert.deepEqual(sheetToday(undefined, saturday), saturday);
});
