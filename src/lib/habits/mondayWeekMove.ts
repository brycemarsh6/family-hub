import { addCalendarDays, dayOfWeek, type CalendarDate } from "../householdDate";
import type { Weekday } from "../habitVocabulary";

// The data move behind Monday weeks (mission 99, migration
// 20261130000000_monday_weeks), as pure code so tests can prove it. The SQL
// is the real thing; these two functions mirror it line for line. Plain
// calendar dates, no db.
//
// Dormant on purpose: no app caller beyond `anchorAfterMove`, which
// `scheduleFromRow` uses to guard a stray Sunday anchor; the rest proves
// migration 20261130000000_monday_weeks.

/**
 * `Habit.anchorWeek` after the move: a Sunday becomes the Monday after it
 * (Monday to Saturday keep the same on and off weeks; the Sunday flips). A
 * Monday, or any other day, is left alone, so running it twice changes nothing.
 */
export function anchorAfterMove(anchor: CalendarDate): CalendarDate {
  return dayOfWeek(anchor) === 0 ? addCalendarDays(anchor, 1) : anchor;
}

/**
 * `ChoreWeekOverride.weekStart` after the move, for the turn taken from
 * `fromWeekday` (0 = Sunday). Sunday week S: from 1 to 6 becomes S + 1; from 0
 * becomes S - 6 (that Sunday ends the previous Monday week). A week already
 * keyed to a Monday is left alone.
 */
export function overrideWeekAfterMove(weekStart: CalendarDate, fromWeekday: Weekday): CalendarDate {
  if (dayOfWeek(weekStart) !== 0) return weekStart;
  return addCalendarDays(weekStart, fromWeekday === 0 ? -6 : 1);
}
