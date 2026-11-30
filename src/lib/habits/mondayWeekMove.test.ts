// Pins mondayWeekMove.ts, the pure model of migration 20261130000000_monday_weeks
// (mission 99). The OLD Sunday-week rules are re-implemented below, locally,
// because `startOfWeek` no longer exists; they are compared with the NEW
// Monday-week engine (schedule.ts, weekOverrides.ts) after the move, day by day
// over two years (2026 and 2027, so both DST changes are inside). Plain calendar
// dates, so the results are the same in every time zone.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addCalendarDays,
  calendarDaysBetween,
  dateInTrackingWeek,
  dayOfWeek,
  type CalendarDate,
} from "../householdDate";
import { printWeekdayMask, type Weekday } from "../habitVocabulary";
import { isDueWeek, isSameDay, isScheduledDay, scheduleFromRow } from "./schedule";
import { choreDayState } from "./weekOverrides";
import { anchorAfterMove, overrideWeekAfterMove } from "./mondayWeekMove";
import type { ChoreDayState, ScheduleSpec, WeekOverride } from "./types";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

// ---- The old Sunday-week rules, as they were before mission 99 ----
const oldStartOfWeek = (day: CalendarDate): CalendarDate => addCalendarDays(day, -dayOfWeek(day));

function oldIsDueWeek(anchorSunday: CalendarDate, day: CalendarDate): boolean {
  const weeks = calendarDaysBetween(anchorSunday, oldStartOfWeek(day)) / 7;
  return Math.abs(weeks) % 2 === 0;
}

function oldChoreDayState(days: readonly Weekday[], overrides: readonly WeekOverride[], day: CalendarDate): ChoreDayState {
  const weekday = dayOfWeek(day) as Weekday;
  const week = oldStartOfWeek(day);
  const changes = overrides.filter(
    (change) =>
      isSameDay(change.weekStart, week) &&
      days.includes(change.fromWeekday) &&
      !(change.action === "moved" && (change.toWeekday === null || change.toWeekday === change.fromWeekday)),
  );
  if (changes.some((change) => change.action === "moved" && change.toWeekday === weekday)) return "required";
  if (!days.includes(weekday)) return "none";
  const own = changes.find((change) => change.fromWeekday === weekday);
  if (!own) return "required";
  return own.action === "skipped" ? "excused" : "none";
}

/** Every day from `start` for `count` days. */
const daysFrom = (start: CalendarDate, count: number): CalendarDate[] =>
  Array.from({ length: count }, (_, i) => addCalendarDays(start, i));

/** Every Sunday of 2026 and 2027. */
const sundays = daysFrom(d(2026, 1, 4), 105 * 7).filter((day) => dayOfWeek(day) === 0 && day.year <= 2027);

// ---- anchorWeek ----
test("anchorAfterMove: a Sunday becomes the Monday after it, a Monday stays, and twice is the same as once", () => {
  assert.deepEqual(anchorAfterMove(d(2026, 11, 29)), d(2026, 11, 30)); // Sunday -> Monday
  assert.deepEqual(anchorAfterMove(d(2026, 12, 27)), d(2026, 12, 28));
  assert.deepEqual(anchorAfterMove(d(2028, 2, 27)), d(2028, 2, 28));
  assert.deepEqual(anchorAfterMove(d(2026, 11, 30)), d(2026, 11, 30)); // already Monday
  for (const sunday of sundays) {
    const once = anchorAfterMove(sunday);
    assert.equal(dayOfWeek(once), 1);
    assert.deepEqual(anchorAfterMove(once), once);
  }
});

test("biweekly: after the move, Monday to Saturday keep the same on and off weeks and Sunday flips, for every weekday mask over two years", () => {
  // Anchors on many Sundays, around both DST changes (Mar 8 and Nov 1 2026, Mar 14 and Nov 7 2027).
  const anchors = [d(2026, 1, 4), d(2026, 3, 8), d(2026, 6, 14), d(2026, 11, 1), d(2026, 11, 29), d(2027, 3, 14), d(2027, 11, 7)];
  const days = daysFrom(d(2026, 1, 1), 730);
  for (const anchor of anchors) {
    for (let bits = 1; bits < 128; bits++) {
      const mask = WEEKDAYS.filter((weekday) => bits & (1 << weekday));
      const spec = scheduleFromRow({
        schedule: "biweekly",
        weekdays: printWeekdayMask(mask),
        times: null,
        anchorWeek: anchorAfterMove(anchor),
      }) as ScheduleSpec;
      assert.ok(spec);
      for (const day of days) {
        const weekday = dayOfWeek(day) as Weekday;
        const before = mask.includes(weekday) && oldIsDueWeek(anchor, day);
        const after = isScheduledDay(spec, day);
        if (weekday === 0) assert.equal(after, mask.includes(0) && !oldIsDueWeek(anchor, day), `Sunday flips: ${anchor.month}/${anchor.day} ${day.year}-${day.month}-${day.day} mask ${bits}`);
        else assert.equal(after, before, `same week: ${anchor.month}/${anchor.day} ${day.year}-${day.month}-${day.day} mask ${bits}`);
      }
    }
  }
});

test("biweekly: the due week itself (isDueWeek) is unchanged Monday to Saturday and flipped on Sunday", () => {
  for (const anchor of sundays.filter((_, i) => i % 7 === 0)) {
    const spec = scheduleFromRow({ schedule: "biweekly", weekdays: "1111111", times: null, anchorWeek: anchorAfterMove(anchor) }) as ScheduleSpec;
    for (const day of daysFrom(d(2026, 1, 1), 730)) {
      const old = oldIsDueWeek(anchor, day);
      assert.equal(isDueWeek(spec, day), dayOfWeek(day) === 0 ? !old : old);
    }
  }
});

// ---- ChoreWeekOverride ----
test("overrideWeekAfterMove: from 1 to 6 becomes Sunday + 1, from 0 becomes Sunday - 6, a Monday week stays", () => {
  assert.deepEqual(overrideWeekAfterMove(d(2026, 11, 1), 3), d(2026, 11, 2));
  assert.deepEqual(overrideWeekAfterMove(d(2026, 11, 1), 6), d(2026, 11, 2));
  assert.deepEqual(overrideWeekAfterMove(d(2026, 11, 1), 0), d(2026, 10, 26));
  assert.deepEqual(overrideWeekAfterMove(d(2026, 11, 2), 0), d(2026, 11, 2));
  assert.deepEqual(overrideWeekAfterMove(d(2026, 11, 2), 4), d(2026, 11, 2));
});

test("overrides: keys are always Mondays after the move and no two rows of one habit collide", () => {
  const seen = new Set<string>();
  for (const sunday of sundays) {
    for (const from of WEEKDAYS) {
      const week = overrideWeekAfterMove(sunday, from);
      assert.equal(dayOfWeek(week), 1);
      const key = `${week.year}-${week.month}-${week.day}/${from}`;
      assert.ok(!seen.has(key), `collision on ${key}`);
      seen.add(key);
    }
  }
});

test("overrides: the day the turn was taken FROM is excused or moved on the same real date before and after, for every from, action and to", () => {
  for (const sunday of sundays) {
    for (const from of WEEKDAYS) {
      const days = [from];
      const newWeek = overrideWeekAfterMove(sunday, from);
      const oldFromDate = addCalendarDays(sunday, from);
      const newFromDate = dateInTrackingWeek(newWeek, from);
      assert.deepEqual(newFromDate, oldFromDate, "same real date for the day taken from");
      const spec: ScheduleSpec = { schedule: "weekdays", days };

      const skipped: WeekOverride = { weekStart: sunday, fromWeekday: from, action: "skipped", toWeekday: null };
      const skippedAfter: WeekOverride = { ...skipped, weekStart: newWeek };
      assert.equal(oldChoreDayState(days, [skipped], oldFromDate), "excused");
      assert.equal(choreDayState(spec, [skippedAfter], newFromDate), "excused");

      for (const to of WEEKDAYS) {
        if (to === from) continue;
        const moved: WeekOverride = { weekStart: sunday, fromWeekday: from, action: "moved", toWeekday: to };
        const movedAfter: WeekOverride = { ...moved, weekStart: newWeek };
        const label = `week ${sunday.year}-${sunday.month}-${sunday.day} from ${from} to ${to}`;
        assert.equal(oldChoreDayState(days, [moved], oldFromDate), "none", label);
        assert.equal(choreDayState(spec, [movedAfter], newFromDate), "none", label);

        const oldTarget = addCalendarDays(sunday, to);
        const newTarget = dateInTrackingWeek(newWeek, to);
        assert.equal(oldChoreDayState(days, [moved], oldTarget), "required", label);
        assert.equal(choreDayState(spec, [movedAfter], newTarget), "required", label);
        // Where the target lands. Nothing else in either week reads as changed.
        if (to === 0) {
          // A move to Sunday now means the NEW week's Sunday (the Sunday after the old one).
          assert.deepEqual(newTarget, addCalendarDays(oldTarget, 7), `to Sunday lands on the new week's Sunday: ${label}`);
          assert.equal(dayOfWeek(newTarget), 0);
        } else if (from === 0) {
          // A Sunday turn moved to Monday..Saturday: the week now ends on that Sunday, so the target is seven days earlier than the old date (crosses Sunday).
          assert.deepEqual(newTarget, addCalendarDays(oldTarget, -7), `from Sunday crosses Sunday: ${label}`);
        } else {
          assert.deepEqual(newTarget, oldTarget, `to Monday..Saturday lands on the same real date: ${label}`);
        }
        for (const day of daysFrom(newWeek, 7)) {
          if (isSameDay(day, newFromDate)) continue;
          if (isSameDay(day, newTarget)) continue;
          assert.equal(choreDayState(spec, [movedAfter], day), isScheduledDay(spec, day) ? "required" : "none", label);
        }
      }
    }
  }
});

test("overrides: an old-keyed row read by the new engine would miss its week, a moved row does not", () => {
  const spec: ScheduleSpec = { schedule: "weekdays", days: [3] };
  const sunday = d(2026, 11, 1);
  const row: WeekOverride = { weekStart: sunday, fromWeekday: 3, action: "skipped", toWeekday: null };
  const wednesday = d(2026, 11, 4);
  assert.equal(choreDayState(spec, [row], wednesday), "required"); // not yet moved: missed
  assert.equal(choreDayState(spec, [{ ...row, weekStart: overrideWeekAfterMove(sunday, 3) }], wednesday), "excused");
});
