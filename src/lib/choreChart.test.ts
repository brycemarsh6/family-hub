// Pins choreChart.ts: the chore header (streak, Monday shout-out, vacation
// line), the chart page (who may open it, the chips, the Default week, This
// week with its tags) and the vacation list order. Thursday 2026-11-05 unless
// a test says otherwise; days are plain calendar dates, so the results are the
// same in every time zone.

import { startingHabitLook } from "./habits/habitLook";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { CalendarDate } from "./householdDate";
import type { HabitActor, HabitLogDay } from "./habits/types";
import { buildChoreChart, choreCacheFromRow, choreHeader, orderVacations, overrideWindowStart, personChipsFor } from "./choreChart";
import { buildFamilyPage } from "./habitsFamily";
import { buildTodayPage, type TodayHabitInput } from "./habitsToday";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
const today = d(2026, 11, 5); // Thursday
const sunday = d(2026, 11, 8);
const monday = d(2026, 11, 9);
const old = new Date("2026-01-01T12:00:00Z");
const utc = (day: CalendarDate) => new Date(Date.UTC(day.year, day.month - 1, day.day));
const done = (userId: string, day: CalendarDate): HabitLogDay => ({ userId, day, status: "done" });

const amy: HabitActor = { userId: "amy", role: "parent" };
const ben: HabitActor = { userId: "ben", role: "kid" };
const tablet: HabitActor = { userId: "tablet", role: "device" };
const people = [
  { id: "amy", displayName: "Amy Smith", avatarColor: "blue", look: startingHabitLook("parent") },
  { id: "ben", displayName: "Ben", avatarColor: "red", look: startingHabitLook("parent") },
  { id: "cat", displayName: "Cat", avatarColor: "green", look: startingHabitLook("parent") },
];

function chore(id: string, weekdays: string, extra: Partial<TodayHabitInput> & { who?: string[] } = {}): TodayHabitInput {
  const { who = ["ben"], ...rest } = extra;
  return {
    id, title: id, icon: null, kind: "chore", mode: "build", timeOfDay: null, lifeArea: null, sharing: "each", isPrivate: false,
    everyone: false, carryOver: false, createdAt: old, archivedAt: null, schedule: "weekdays", weekdays, times: null, anchorWeek: null,
    participants: who.map((userId) => ({ userId, sortOrder: 0, joinedAt: old, user: { displayName: userId, avatarColor: "blue", deactivatedAt: null } })),
    ...rest,
  };
}

const TUE_THU = "0010100"; // Tuesday and Thursday (Sunday first)
// A day of This week by its weekday number (0 = Sunday); the week itself reads Monday first.
const dayOn = (chart: NonNullable<ReturnType<typeof buildChoreChart>>, weekday: number) => chart.thisWeek.days.find((day) => day.weekday === weekday)!;
const noLogs = new Map<string, HabitLogDay[]>();
const week = (from: CalendarDate, days: number[]) => days.map((n) => d(from.year, from.month, from.day + n));
const override = (weekStart: CalendarDate, fromWeekday: number, action: string, toWeekday: number | null = null) => ({ weekStart: utc(weekStart), fromWeekday, action, toWeekday });

// ---- the header ----

test("choreHeader: the cached streak is aged to today, and no cache means 0", () => {
  const dishes = chore("dishes", "1111111");
  const cache = { current: 4, best: 6, asOf: d(2026, 11, 4) };
  assert.equal(choreHeader("ben", [dishes], noLogs, today, [], cache).choreStreak, 4); // yesterday counted, today still open
  assert.equal(choreHeader("ben", [dishes], noLogs, today, [], { current: 4, best: 6, asOf: d(2026, 11, 2) }).choreStreak, 0); // Nov 3 and 4 passed undone
  assert.equal(choreHeader("ben", [dishes], noLogs, today, [], choreCacheFromRow(null)).choreStreak, 0);
});

test("choreHeader: a vacation day covering the gap keeps the streak", () => {
  const dishes = chore("dishes", "1111111");
  const vacation = [{ start: d(2026, 11, 3), end: d(2026, 11, 4) }];
  assert.equal(choreHeader("ben", [dishes], noLogs, today, vacation, { current: 4, best: 4, asOf: d(2026, 11, 2) }).choreStreak, 4);
});

test("choreHeader: the vacation line is the end of the period holding today, else null", () => {
  const dishes = chore("dishes", "1111111");
  const cache = choreCacheFromRow(null);
  assert.equal(choreHeader("ben", [dishes], noLogs, today, [{ start: d(2026, 11, 4), end: d(2026, 11, 12) }], cache).vacationThrough, "2026-11-12");
  assert.equal(choreHeader("ben", [dishes], noLogs, today, [{ start: d(2026, 11, 6), end: d(2026, 11, 12) }], cache).vacationThrough, null);
  assert.equal(choreHeader("ben", [dishes], noLogs, today, [], cache).vacationThrough, null);
});

test("choreHeader: the shout-out is Mondays only, after a clean week with a chore done", () => {
  const sundayChore = chore("trash", "1000000", { who: ["ben"] }); // Sundays
  const logs = new Map([["trash", [done("ben", d(2026, 11, 8))]]]); // the Sunday that ended last week
  const cache = choreCacheFromRow(null);
  assert.equal(choreHeader("ben", [sundayChore], logs, monday, [], cache).shoutOut, true);
  assert.equal(choreHeader("ben", [sundayChore], logs, sunday, [], cache).shoutOut, false); // the Sunday itself: not the day for it
  assert.equal(choreHeader("ben", [sundayChore], logs, d(2026, 11, 10), [], cache).shoutOut, false); // Tuesday
  assert.equal(choreHeader("ben", [sundayChore], noLogs, monday, [], cache).shoutOut, false); // missed
  assert.equal(choreHeader("ben", [], noLogs, monday, [], cache).shoutOut, false); // nothing was due
});

test("choreHeader: only the person's own live chores count", () => {
  const sundayChore = chore("trash", "1000000", { who: ["amy"] });
  const logs = new Map([["trash", [done("amy", d(2026, 11, 8))]]]);
  assert.equal(choreHeader("ben", [sundayChore], logs, monday, [], choreCacheFromRow(null)).shoutOut, false); // Ben is not on it
  assert.equal(choreHeader("amy", [{ ...sundayChore, archivedAt: old }], logs, monday, [], choreCacheFromRow(null)).shoutOut, false); // archived
});

test("buildTodayPage and buildFamilyPage carry the header fields", () => {
  const sundayChore = chore("trash", "1000000", { who: ["ben"] });
  const logs = new Map([["trash", [done("ben", d(2026, 11, 8))]]]);
  const vacations = new Map([["ben", [{ start: d(2026, 11, 9), end: d(2026, 11, 10) }]]]);
  const cache = { current: 3, best: 3, asOf: sunday };
  const page = buildTodayPage(ben, [sundayChore], logs, monday, vacations, [], cache);
  assert.deepEqual([page.choreStreak, page.shoutOut, page.vacationThrough], [3, true, "2026-11-10"]);
  const family = buildFamilyPage(amy, [sundayChore], people, logs, monday, vacations, new Map([["ben", cache]]));
  const column = family.columns.find((c) => c.id === "ben")!;
  assert.deepEqual([column.choreStreak, column.shoutOut, column.onVacation], [3, true, true]);
  const other = family.columns.find((c) => c.id === "cat")!;
  assert.deepEqual([other.choreStreak, other.shoutOut, other.onVacation], [0, false, false]);
});

// ---- the chart ----

test("buildChoreChart: null unless the viewer may edit that chart, or the person is not in the household", () => {
  assert.equal(buildChoreChart(ben, "amy", people, [], today), null); // a kid edits only their own
  assert.equal(buildChoreChart(tablet, "ben", people, [], today), null);
  assert.equal(buildChoreChart(amy, "ghost", people, [], today), null);
  assert.ok(buildChoreChart(amy, "ben", people, [], today)); // a parent edits anyone
  assert.ok(buildChoreChart(ben, "ben", people, [], today));
});

test("buildChoreChart: chips are first names, the viewer first and selected by default, a kid sees only themselves", () => {
  const chart = buildChoreChart(amy, "amy", people, [], today)!;
  assert.deepEqual(chart.chips.map((c) => [c.name, c.selected]), [["Amy", true], ["Ben", false], ["Cat", false]]);
  const asBen = buildChoreChart(ben, "ben", people, [], today)!;
  assert.deepEqual(asBen.chips.map((c) => c.id), ["ben"]);
  const reordered = buildChoreChart({ userId: "cat", role: "parent" }, "ben", people, [], today)!;
  assert.deepEqual(reordered.chips.map((c) => [c.id, c.selected]), [["cat", false], ["amy", false], ["ben", true]]);
  assert.equal(chart.subtitle, "Amy's week");
});

test("buildChoreChart: the Default week lists each weekdays chore under its days, shared ones with a who label", () => {
  const sheets = chore("sheets", TUE_THU);
  const trash = chore("trash", "0001000", { who: ["ben", "cat"], sharing: "together" }); // Wednesday
  const water = chore("water", "1111111", { kind: "habit" }); // a habit, not a chore
  const everyDay = chore("sweep", "1111111", { schedule: "daily", weekdays: null }); // not a weekdays chore
  const gone = chore("gone", TUE_THU, { archivedAt: old });
  const chart = buildChoreChart(amy, "ben", people, [sheets, trash, water, everyDay, gone], today)!;
  const titles = chart.defaultWeek.map((day) => day.chores.map((c) => c.title));
  assert.deepEqual(titles, [[], ["sheets"], ["trash"], ["sheets"], [], [], []]);
  assert.deepEqual(chart.defaultWeek.map((day) => day.name), ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
  assert.equal(chart.defaultWeek[2].chores[0].who, "Together");
  assert.equal(chart.defaultWeek[1].chores[0].who, null);
});

test("buildChoreChart: a chore of another person, or another person's private chore, does not show", () => {
  const theirs = chore("theirs", TUE_THU, { who: ["cat"] });
  const secret = chore("secret", TUE_THU, { who: ["ben"], isPrivate: true });
  assert.deepEqual(buildChoreChart(amy, "ben", people, [theirs, secret], today)!.defaultWeek.flatMap((day) => day.chores), []);
  assert.deepEqual(buildChoreChart(ben, "ben", people, [secret], today)!.defaultWeek[1].chores.map((c) => c.title), ["secret"]); // their own
});

test("buildChoreChart: This week runs Monday to Sunday with no changes, and a past day cannot change", () => {
  const sheets = chore("sheets", TUE_THU);
  const chart = buildChoreChart(amy, "ben", people, [sheets], today)!;
  assert.deepEqual([chart.thisWeek.start, chart.thisWeek.end, chart.today], ["2026-11-02", "2026-11-08", "2026-11-05"]);
  assert.deepEqual(chart.thisWeek.days.map((day) => day.date), week(d(2026, 11, 2), [0, 1, 2, 3, 4, 5, 6]).map((x) => `2026-11-0${x.day}`));
  assert.deepEqual(chart.thisWeek.days.map((day) => day.weekday), [1, 2, 3, 4, 5, 6, 0]); // Monday first, Sunday last
  const tuesday = dayOn(chart, 2);
  assert.equal(tuesday.chores[0].canChange, false); // Nov 3 is past
  const thursday = dayOn(chart, 4);
  assert.equal(thursday.isToday, true);
  assert.deepEqual(thursday.chores[0], { id: "sheets", title: "sheets", icon: null, picture: null, who: null, fromWeekday: 4, state: "required", tag: null, changed: false, canChange: true, askParent: false, canEdit: true, originalDayPast: false, moveTargets: [5, 6, 0] });
});

test("buildChoreChart: a move shows on both days, a skip on its own, with the tags", () => {
  const sheets = chore("sheets", TUE_THU, { weekOverrides: [override(d(2026, 11, 2), 4, "moved", 6)] });
  const mop = chore("mop", TUE_THU, { weekOverrides: [override(d(2026, 11, 2), 4, "skipped")] });
  const chart = buildChoreChart(amy, "ben", people, [sheets, mop], today)!;
  const [thu, sat] = [dayOn(chart, 4), dayOn(chart, 6)];
  assert.deepEqual(thu.chores.map((c) => [c.id, c.state, c.tag, c.changed]), [["sheets", "moved-away", "Moved to Sat", true], ["mop", "skipped", "Skipped this week", true]]);
  assert.deepEqual(sat.chores.map((c) => [c.id, c.state, c.tag, c.fromWeekday, c.changed, c.canChange]), [["sheets", "required", "This week only", 4, true, true]]);
  assert.deepEqual(sat.chores[0].moveTargets, [5, 6, 0]); // today and later except its own Thursday (Saturday is where it sits now)
});

test("buildChoreChart: an override from an earlier week changes nothing", () => {
  const sheets = chore("sheets", TUE_THU, { weekOverrides: [override(d(2026, 10, 26), 4, "skipped")] });
  const thursday = dayOn(buildChoreChart(amy, "ben", people, [sheets], today)!, 4);
  assert.deepEqual(thursday.chores.map((c) => [c.state, c.tag]), [["required", null]]);
});

test("buildChoreChart: a past day's turn that was moved or skipped stays changeable, without a way back (decision 126)", () => {
  const sheets = chore("sheets", TUE_THU, { weekOverrides: [override(d(2026, 11, 2), 2, "moved", 4)] }); // Tuesday moved to today
  const chart = buildChoreChart(amy, "ben", people, [sheets], today)!;
  const [tuesday, thursday] = [dayOn(chart, 2), dayOn(chart, 4)];
  assert.deepEqual(tuesday.chores.map((c) => [c.state, c.canChange, c.originalDayPast]), [["moved-away", true, true]]);
  const moved = thursday.chores.find((c) => c.fromWeekday === 2)!;
  assert.deepEqual([moved.canChange, moved.originalDayPast, moved.changed], [true, true, true]);
  assert.deepEqual(moved.moveTargets, [4, 5, 6, 0], "only today and later days, never its original day (the sheet drops the column it was opened from)");
  // The untouched Tuesday chore of another chore stays locked.
  const plain = dayOn(buildChoreChart(amy, "ben", people, [chore("plain", TUE_THU)], today)!, 2).chores[0];
  assert.deepEqual([plain.canChange, plain.originalDayPast], [false, true]);
});

test("buildChoreChart: a moved turn is locked once its moved-to day has passed; a still-ahead move and a skip stay changeable (decision 129)", () => {
  const flagsFor = (action: string, to: number | null) => {
    const sheets = chore("sheets", TUE_THU, { weekOverrides: [override(d(2026, 11, 2), 2, action, to)] });
    const days = buildChoreChart(amy, "ben", people, [sheets], today)!.thisWeek.days;
    return days.flatMap((day) => day.chores.map((c) => [day.weekday, c.canChange]));
  };
  // Tuesday moved to Wednesday, Thursday today: both rows locked.
  assert.deepEqual(flagsFor("moved", 3).filter(([w]) => w === 2 || w === 3), [[2, false], [3, false]]);
  // Tuesday moved to Friday: both rows still open.
  assert.deepEqual(flagsFor("moved", 5).filter(([w]) => w === 2 || w === 5), [[2, true], [5, true]]);
  // Tuesday skipped, now Thursday: the skipped row stays open (it may move to a day ahead).
  assert.deepEqual(flagsFor("skipped", null).filter(([w]) => w === 2), [[2, true]]);
});

test("buildChoreChart: a kid on a shared chore is told to ask a parent; a parent, and a kid on their own chore, are not (decision 125)", () => {
  const shared = chore("shared", TUE_THU, { who: ["ben", "cat"] });
  const solo = chore("solo", TUE_THU, { who: ["ben"] });
  const flagsFor = (viewer: HabitActor) => dayOn(buildChoreChart(viewer, "ben", people, [shared, solo], today)!, 4).chores.map((c) => [c.id, c.askParent]);
  assert.deepEqual(flagsFor(ben), [["shared", true], ["solo", false]]);
  assert.deepEqual(flagsFor(amy), [["shared", false], ["solo", false]]);
});

test("buildChoreChart: canEdit is canEditHabit and not askParent (mission 89, D4)", () => {
  const shared = chore("shared", TUE_THU, { who: ["ben", "cat"] });
  const solo = chore("solo", TUE_THU, { who: ["ben"] });
  const secret = chore("secret", TUE_THU, { who: ["ben"], isPrivate: true });
  const editFor = (viewer: HabitActor) => dayOn(buildChoreChart(viewer, "ben", people, [shared, solo, secret], today)!, 4).chores.map((c) => [c.id, c.canEdit]);
  assert.deepEqual(editFor(amy), [["shared", true], ["solo", true]]); // a parent edits any chore they see; another's private one never shows
  assert.deepEqual(editFor(ben), [["shared", false], ["solo", true], ["secret", true]]); // a kid on a shared chore is told to ask a parent
});

test("personChipsFor: the viewer first, then the given order, first names, the selected one marked", () => {
  const chips = personChipsFor(amy, [people[1], people[2], people[0]], "cat");
  assert.deepEqual(chips.map((c) => [c.id, c.name, c.selected]), [["amy", "Amy", false], ["ben", "Ben", false], ["cat", "Cat", true]]);
});

test("overrideWindowStart: two weeks back, or the Monday of the oldest cache's day when that is earlier", () => {
  assert.deepEqual(overrideWindowStart(today, []), d(2026, 10, 19)); // Oct 22 is a Thursday: its Monday
  assert.deepEqual(overrideWindowStart(today, [null, d(2026, 11, 3)]), d(2026, 10, 19));
  assert.deepEqual(overrideWindowStart(today, [d(2026, 10, 1), null]), d(2026, 9, 28)); // Oct 1 is a Thursday
});

// ---- the vacation list ----

test("orderVacations: current, then upcoming soonest first, then past newest first", () => {
  const row = (id: string, from: CalendarDate, to: CalendarDate) => ({ id, startDay: utc(from), endDay: utc(to) });
  const list = orderVacations(
    [
      row("past-old", d(2026, 8, 1), d(2026, 8, 5)),
      row("later", d(2026, 12, 20), d(2026, 12, 28)),
      row("past-new", d(2026, 10, 1), d(2026, 10, 3)),
      row("now", d(2026, 11, 4), d(2026, 11, 12)),
      row("soon", d(2026, 11, 20), d(2026, 11, 22)),
    ],
    today,
  );
  assert.deepEqual(list.map((v) => [v.id, v.status]), [["now", "current"], ["soon", "upcoming"], ["later", "upcoming"], ["past-new", "past"], ["past-old", "past"]]);
  assert.deepEqual([list[0].from, list[0].through], ["2026-11-04", "2026-11-12"]);
});

test("orderVacations: a vacation ending today is current, one starting tomorrow is upcoming", () => {
  const row = (id: string, from: CalendarDate, to: CalendarDate) => ({ id, startDay: utc(from), endDay: utc(to) });
  const list = orderVacations([row("a", d(2026, 11, 1), today), row("b", d(2026, 11, 6), d(2026, 11, 7))], today);
  assert.deepEqual(list.map((v) => v.status), ["current", "upcoming"]);
});

test("picture: a chore's picture reaches the chart's chore", () => {
  const chart = buildChoreChart(amy, "ben", people, [chore("dishes", TUE_THU, { picture: "dishes" })], today)!;
  assert.equal(chart.defaultWeek.flatMap((day) => day.chores)[0].picture, "dishes");
});
