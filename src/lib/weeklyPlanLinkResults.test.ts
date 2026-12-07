// Pins weeklyPlanLinkResults.ts: a linked habit's target, last week's result
// and live progress. Each result is compared with what Habits & Chores and
// Plans & Goals read: `windowProgress` (habits/progress.ts) for checks, and
// `weekTotals` (habits/hours.ts, the stats page's weekly totals) for hours.

import { test } from "node:test";
import assert from "node:assert/strict";
import { type PlanHabit } from "./goalsProgress";
import { weekTotals } from "./habits/hours";
import { windowProgress } from "./habits/progress";
import type { HabitLogDay, ScheduleSpec, TimeEntry } from "./habits/types";
import { formatHours } from "./habitsHours";
import type { CalendarDate } from "./householdDate";
import { weekForChoice } from "./weeklyPlanWeek";
import { directLinkHabit, directLinkResult, habitPlanItem, liveProgressLines, planResult, type DirectLinkHabit } from "./weeklyPlanLinkResults";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
const WEEK = d(2026, 11, 30); // the planning Monday; Habits' last week is Mon Nov 23 to Sun Nov 29

const item = habitPlanItem({ id: "h1", title: "Exercise" });

function checks(spec: ScheduleSpec, days: CalendarDate[], startDay?: CalendarDate): PlanHabit {
  const logs: HabitLogDay[] = days.map((day) => ({ day, status: "done", userId: "u1" }));
  return { spec, schedule: { schedule: spec.schedule, times: "times" in spec ? spec.times : null }, logs, startDay };
}

function hours(entries: TimeEntry[], forUserId: string | null, targetMinutes = 600): PlanHabit {
  return {
    spec: { schedule: "weekly", times: 1 },
    schedule: { schedule: "weekly", times: 1 },
    logs: [],
    hours: { targetMinutes, paceDays: "monsat", entries, forUserId },
  };
}

test("habitPlanItem is a habit item for the habit, with no shape of its own", () => {
  const made = habitPlanItem({ id: "h9", title: "Read" });
  assert.deepEqual([made.kind, made.habitId, made.title, made.timesPerPeriod, made.period, made.doneAt], ["habit", "h9", "Read", null, null, null]);
});

test("last week is Mon Nov 23 to Sun Nov 29 and a checks result equals windowProgress at that week", () => {
  const spec: ScheduleSpec = { schedule: "weekly", times: 3 };
  const habit = checks(spec, [d(2026, 11, 23), d(2026, 11, 24), d(2026, 11, 29), d(2026, 11, 22), d(2026, 11, 30)]);
  const result = planResult(item, habit, WEEK, WEEK);
  const habitsWeek = windowProgress(spec, habit.logs, d(2026, 11, 29));
  assert.equal(habitsWeek.count, 3);
  assert.equal(result.lastWeek?.line, `Last week (Nov 23 to 29): ${habitsWeek.count} of ${habitsWeek.target}`);
  assert.deepEqual([result.lastWeek?.fraction, result.lastWeek?.met], [1, true]);
  assert.equal(result.targetText, "3 times a week");
});

test("a check on Monday Nov 30 counts in this week, not last week", () => {
  const spec: ScheduleSpec = { schedule: "weekly", times: 3 };
  const habit = checks(spec, [d(2026, 11, 29), d(2026, 11, 30)]);
  const result = planResult(item, habit, WEEK, WEEK);
  assert.equal(result.lastWeek?.line, "Last week (Nov 23 to 29): 1 of 3");
  assert.equal(result.thisWeek?.line, "1 of 3 this week");
  const now = windowProgress(spec, habit.logs, WEEK);
  assert.equal(now.count, 1);
  assert.deepEqual([result.thisWeek?.met, result.thisWeek?.fraction], [false, 1 / 3]);
});

test("an hours result equals weekTotals for the Habits week, and Monday's minutes belong to this week", () => {
  const entries: TimeEntry[] = [
    { userId: "u1", day: d(2026, 11, 22), minutes: 999 },
    { userId: "u1", day: d(2026, 11, 23), minutes: 120 },
    { userId: "u1", day: d(2026, 11, 29), minutes: 270 },
    { userId: "u1", day: d(2026, 11, 30), minutes: 60 },
    { userId: "u2", day: d(2026, 11, 25), minutes: 500 },
  ];
  const result = planResult(item, hours(entries, "u1"), WEEK, WEEK);
  const own = entries.filter((entry) => entry.userId === "u1");
  const lastMinutes = weekTotals(own, d(2026, 11, 29), 1)[0];
  const thisMinutes = weekTotals(own, WEEK, 1)[0];
  assert.deepEqual([lastMinutes, thisMinutes], [390, 60]);
  assert.equal(result.lastWeek?.line, `Last week (Nov 23 to 29): ${formatHours(lastMinutes)} of 10 hours`);
  assert.equal(result.lastWeek?.line, "Last week (Nov 23 to 29): 6½ of 10 hours");
  assert.deepEqual([result.lastWeek?.fraction, result.lastWeek?.met], [390 / 600, false]);
  assert.equal(result.thisWeek?.line, `${formatHours(thisMinutes)} of 10 hours this week`);
  assert.equal(result.targetText, "10 hours a week");
});

test("a minutes habit's target and week read in min", () => {
  const habit: PlanHabit = { ...hours([{ day: d(2026, 11, 30), minutes: 45, userId: "u1" }], "u1", 120), hours: { targetMinutes: 120, paceDays: "monsat", timeUnit: "minutes", entries: [{ day: d(2026, 11, 30), minutes: 45, userId: "u1" }], forUserId: "u1" } };
  const result = planResult(item, habit, WEEK, WEEK);
  assert.equal(result.targetText, "120 min a week");
  assert.equal(result.lastWeek?.line, "Last week (Nov 23 to 29): 0 of 120 min");
  assert.equal(result.thisWeek?.line, "45 of 120 min this week");
});

test("an hours habit with nobody to read shows only its target", () => {
  const entries: TimeEntry[] = [{ userId: "u1", day: d(2026, 11, 24), minutes: 300 }];
  const result = planResult(item, hours(entries, null), WEEK, WEEK);
  assert.deepEqual(result, { targetText: "10 hours a week", lastWeek: null, thisMonth: null, thisWeek: null, isNew: false });
});

test("a monthly habit shows this month so far and no last week", () => {
  const spec: ScheduleSpec = { schedule: "monthly", times: 4 };
  const habit = checks(spec, [d(2026, 11, 3), d(2026, 11, 10), d(2026, 11, 29), d(2026, 10, 30)]);
  const result = planResult(item, habit, WEEK, WEEK);
  const month = windowProgress(spec, habit.logs, WEEK);
  assert.equal(result.thisMonth?.line, `${month.count} of ${month.target} this month`);
  assert.equal(result.thisMonth?.line, "3 of 4 this month");
  assert.deepEqual([result.lastWeek, result.thisWeek, result.targetText], [null, null, "4 times a month"]);
});

test("the daylight saving week: last week Oct 26 to Nov 1 ends on the Nov 1 change day, Nov 2 starts the live week", () => {
  const spec: ScheduleSpec = { schedule: "weekly", times: 2 };
  const habit = checks(spec, [d(2026, 10, 25), d(2026, 10, 31), d(2026, 11, 1), d(2026, 11, 2)]);
  const result = planResult(item, habit, d(2026, 11, 2), d(2026, 11, 4));
  assert.equal(result.lastWeek?.line, "Last week (Oct 26 to Nov 1): 2 of 2");
  assert.equal(result.thisWeek?.line, "1 of 2 this week");
  const entries: TimeEntry[] = [
    { userId: "u1", day: d(2026, 10, 31), minutes: 90 },
    { userId: "u1", day: d(2026, 11, 1), minutes: 30 },
    { userId: "u1", day: d(2026, 11, 3), minutes: 30 },
  ];
  const hoursResult = planResult(item, hours(entries, "u1", 120), d(2026, 11, 2), d(2026, 11, 4));
  assert.equal(hoursResult.lastWeek?.line, `Last week (Oct 26 to Nov 1): ${formatHours(weekTotals(entries, d(2026, 11, 1), 1)[0])} of 2 hours`);
  assert.equal(hoursResult.lastWeek?.line, "Last week (Oct 26 to Nov 1): 2 of 2 hours");
  assert.equal(hoursResult.thisWeek?.line, "½ of 2 hours this week");
});

test("a last week that crosses a month reads Nov 30 to Dec 6", () => {
  const habit = checks({ schedule: "weekly", times: 2 }, [d(2026, 12, 1)]);
  assert.equal(planResult(item, habit, d(2026, 12, 7), d(2026, 12, 7)).lastWeek?.line, "Last week (Nov 30 to Dec 6): 1 of 2");
});

test("a daily habit's target is 7, or the days left of its first week", () => {
  const spec: ScheduleSpec = { schedule: "daily" };
  const all = [23, 24, 25, 26, 27, 28, 29].map((day) => d(2026, 11, day));
  const result = planResult(item, checks(spec, all), WEEK, WEEK);
  assert.equal(result.lastWeek?.line, "Last week (Nov 23 to 29): 7 of 7");
  assert.equal(result.targetText, "Every day");
  // Made on Thu Nov 26: that week counts Thu, Fri, Sat, Sun (the engine's rule).
  const young = checks(spec, [d(2026, 11, 26), d(2026, 11, 27)], d(2026, 11, 26));
  assert.equal(windowProgress(spec, young.logs, d(2026, 11, 29), young.startDay).target, 4);
  assert.equal(planResult(item, young, WEEK, WEEK).lastWeek?.line, "Last week (Nov 23 to 29): 2 of 4");
  // Made after that week ended: no last week to show.
  assert.equal(planResult(item, checks(spec, [], d(2026, 11, 30)), WEEK, WEEK).lastWeek, null);
});

test("on Sunday Nov 29 2026 the Next week tab's last week is Nov 23 to 29, not this week", () => {
  const sunday = d(2026, 11, 29);
  const nextWeek = weekForChoice(sunday, "next");
  assert.deepEqual(nextWeek, WEEK);
  const spec: ScheduleSpec = { schedule: "daily" };
  const all = [23, 24, 25, 26, 27, 28, 29].map((day) => d(2026, 11, day));
  assert.equal(planResult(item, checks(spec, all), nextWeek, sunday).lastWeek?.line, "Last week (Nov 23 to 29): 7 of 7");
});

test("isNew is true for a habit made after last week ended, and false for one that existed then", () => {
  const spec: ScheduleSpec = { schedule: "weekly", times: 3 };
  assert.equal(planResult(item, checks(spec, [], d(2026, 11, 30)), WEEK, WEEK).isNew, true);
  assert.equal(planResult(item, checks(spec, [], d(2026, 11, 29)), WEEK, WEEK).isNew, false); // made on last week's Sunday
  assert.equal(planResult(item, checks(spec, [], d(2026, 10, 1)), WEEK, WEEK).isNew, false);
  assert.equal(planResult(item, checks(spec, []), WEEK, WEEK).isNew, false);
  // A new habit shows no last week, which is what "New this week" stands in for.
  assert.equal(planResult(item, checks(spec, [], d(2026, 11, 30)), WEEK, WEEK).lastWeek, null);
});

test("isNew is false with no readable habit, and a direct link read as someone not on it keeps it", () => {
  assert.equal(planResult(item, null, WEEK, WEEK).isNew, false);
  const base = checks({ schedule: "weekly", times: 3 }, [], d(2026, 11, 30));
  const habit: DirectLinkHabit = { ...base, id: "h1", title: "Calls", participantIds: ["emily"] };
  assert.equal(directLinkResult(habit, "emily", WEEK, WEEK).isNew, true);
  assert.equal(directLinkResult(habit, "sam", WEEK, WEEK).isNew, true);
});

test("an off week of a biweekly habit has no target, so no last week line", () => {
  const spec: ScheduleSpec = { schedule: "biweekly", days: [1], anchorWeek: d(2026, 11, 23) };
  assert.equal(planResult(item, checks(spec, []), d(2026, 12, 7), d(2026, 12, 7)).lastWeek, null);
  assert.equal(planResult(item, checks(spec, []), d(2026, 11, 30), d(2026, 11, 30)).lastWeek?.line, "Last week (Nov 23 to 29): 0 of 1");
});

test("with no readable habit the target comes from the item's own columns and nothing else shows", () => {
  const own = { ...item, timesPerPeriod: 3, period: "week" as const };
  assert.deepEqual(planResult(own, null, WEEK, WEEK), { targetText: "3 times a week", lastWeek: null, thisMonth: null, thisWeek: null, isNew: false });
  const unscheduled: PlanHabit = { spec: null, schedule: { schedule: "weekly", times: 2 }, logs: [] };
  assert.deepEqual(planResult({ ...own, period: "month", timesPerPeriod: 1 }, unscheduled, WEEK, WEEK), { targetText: "1 time a month", lastWeek: null, thisMonth: null, thisWeek: null, isNew: false });
  assert.equal(planResult(item, null, WEEK, WEEK).targetText, "");
});

// A directly linked habit is read as the viewer's own Habits & Chores reads it
// (`logsForUser`, the same filter `habitsToday.ts` uses).

function direct(logs: HabitLogDay[], participantIds: string[], times = 3): DirectLinkHabit {
  const spec: ScheduleSpec = { schedule: "weekly", times };
  return { id: "h1", title: "Read", spec, schedule: { schedule: "weekly", times }, logs, participantIds };
}

const lastWeekDays = [d(2026, 11, 23), d(2026, 11, 24), d(2026, 11, 25)]; // Mon Tue Wed

test("a Side by side habit reads only the viewer's checks: Bryce 0 of 3, Emily 3 of 3", () => {
  const logs: HabitLogDay[] = lastWeekDays.map((day) => ({ day, status: "done", userId: "emily" }));
  const habit = direct(logs, ["bryce", "emily"]);
  assert.equal(directLinkResult(habit, "bryce", WEEK, WEEK).lastWeek?.line, "Last week (Nov 23 to 29): 0 of 3");
  assert.equal(directLinkResult(habit, "emily", WEEK, WEEK).lastWeek?.line, "Last week (Nov 23 to 29): 3 of 3");
  assert.equal(directLinkHabit(habit, "bryce").logs.length, 0);
  assert.equal(windowProgress(habit.spec as ScheduleSpec, directLinkHabit(habit, "emily").logs, d(2026, 11, 29)).count, 3);
});

test("a Together habit reads the same for both people (one row per participant)", () => {
  const logs: HabitLogDay[] = lastWeekDays.flatMap((day) => ["bryce", "emily"].map((userId) => ({ day, status: "done" as const, userId })));
  const habit = direct(logs, ["bryce", "emily"]);
  assert.equal(directLinkResult(habit, "bryce", WEEK, WEEK).lastWeek?.line, "Last week (Nov 23 to 29): 3 of 3");
  assert.equal(directLinkResult(habit, "emily", WEEK, WEEK).lastWeek?.line, "Last week (Nov 23 to 29): 3 of 3");
});

test("someone not on a linked habit sees its target only", () => {
  const logs: HabitLogDay[] = lastWeekDays.map((day) => ({ day, status: "done", userId: "emily" }));
  const result = directLinkResult(direct(logs, ["emily"]), "sam", WEEK, WEEK);
  assert.deepEqual(result, { targetText: "3 times a week", lastWeek: null, thisMonth: null, thisWeek: null, isNew: false });
});

test("a linked hours habit is read for the viewer when on it, else nobody", () => {
  const entries: TimeEntry[] = [{ userId: "emily", day: d(2026, 11, 24), minutes: 300 }];
  const base = hours(entries, null);
  const habit: DirectLinkHabit = { ...base, id: "h1", title: "Calls", participantIds: ["emily"] };
  assert.equal(directLinkHabit(habit, "emily").hours?.forUserId, "emily");
  assert.equal(directLinkHabit(habit, "bryce").hours?.forUserId, null);
  assert.equal(directLinkResult(habit, "bryce", WEEK, WEEK).lastWeek, null);
  assert.equal(directLinkResult(habit, "emily", WEEK, WEEK).lastWeek?.line, `Last week (Nov 23 to 29): ${formatHours(300)} of 10 hours`);
});

test("progress lines list the linked plans and skip a plan with no live result", () => {
  const live = (line: string) => ({ line, fraction: 0.5, met: false });
  const plan = (title: string, thisWeek: ReturnType<typeof live> | null, thisMonth: ReturnType<typeof live> | null = null) => ({
    linkId: null, habitId: title, title, targetText: "", lastWeek: null, thisMonth, thisWeek,
  });
  const links = { plans: [plan("Calls", live("2 of 10 hours this week")), plan("Idle", null), plan("Visits", null, live("1 of 4 this month"))] };
  assert.deepEqual(liveProgressLines(links), ["Calls: 2 of 10 hours this week", "Visits: 1 of 4 this month"]);
  assert.deepEqual(liveProgressLines(undefined), []);
});
