import { TIME_LIMITS, checkWeeklyTarget, toTimeUnit, type TimeUnit } from "./habitHoursVocabulary";
import { HABIT_TIMES_LIMITS, timesRangeMessage } from "./habitVocabulary";
import type { HabitPeriod } from "./goalVocabulary";
import type { ScheduleSpec } from "./habits/types";

// A habit's weekly target changed on its own (Weekly Planning build 4, mission
// 100): the one rule for what may be set and what a step shows. Pure: no db, no
// React. `setHabitTarget` (actions/habits.ts) judges a request with
// `checkHabitTarget`; the Weekly Planning reader shows `habitTargetOf`. Only
// the count of a weekly or monthly checks habit, or the weekly goal of a time
// habit, can change here; anything with days to pick (every day, set weekdays,
// every other week) is changed in the full editor.

/** What the person asks for: a count for a checks habit, or the weekly minutes for a time habit (the unit is read from the stored habit). */
export type HabitTargetRequest = { times: number } | { weeklyMinutes: number };

/** What a habit's target is now, as a stepper starts from it. `track` tells which stepper to draw. */
export type HabitTargetView =
  | { track: "checks"; period: HabitPeriod; times: number }
  | { track: "hours"; timeUnit: TimeUnit; weeklyMinutes: number };

/** What the rule reads of a habit: how it is tracked and its schedule as the engine reads it. */
export type HabitTargetFacts = { track: "checks" | "hours"; timeUnit?: TimeUnit; spec: ScheduleSpec | null };

/** The columns a checked request writes: a checks habit's `times` (the plan item's `timesPerPeriod` follows it), or an hours habit's `weeklyMinutes`. */
export type CheckedHabitTarget = { times: number } | { weeklyMinutes: number };

export const TARGET_NOT_CHANGEABLE = "Change that one with Edit everything.";
export const TARGET_INVALID = "That target didn't come through. Try again.";

function isRecord(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}

/**
 * Judges a target request against the habit it is for. A checks habit takes
 * `{ times }` (a whole number from 1 to the schedule's limit, weekly or monthly
 * only); a time habit takes `{ weeklyMinutes }` (the same limits as
 * the habit form for the habit's own unit, through `checkWeeklyTarget`). Anything else is refused in words.
 */
export function checkHabitTarget(raw: unknown, habit: HabitTargetFacts): CheckedHabitTarget | { error: string } {
  if (!isRecord(raw)) return { error: TARGET_INVALID };
  if (habit.track === "hours") {
    if (!("weeklyMinutes" in raw)) return { error: TARGET_INVALID };
    // The pace is not changed here, so only the goal is checked.
    const checked = checkWeeklyTarget(raw.weeklyMinutes, toTimeUnit(habit.timeUnit));
    return "error" in checked ? { error: checked.error } : { weeklyMinutes: checked.weeklyMinutes };
  }
  if (!("times" in raw)) return { error: TARGET_INVALID };
  const schedule = habit.spec?.schedule;
  if (schedule !== "weekly" && schedule !== "monthly") return { error: TARGET_NOT_CHANGEABLE };
  const max = HABIT_TIMES_LIMITS[schedule];
  const { times } = raw;
  if (typeof times !== "number" || !Number.isInteger(times) || times < 1 || times > max) return { error: timesRangeMessage(max) };
  return { times };
}

/** The target a step's stepper starts from, or null when this habit's target cannot be changed by a number (set weekdays, every other week, an unreadable schedule). A daily habit is one check a day. */
export function habitTargetOf(habit: { spec: ScheduleSpec | null; hours?: { targetMinutes: number; timeUnit?: TimeUnit } | null }): HabitTargetView | null {
  if (habit.hours) return { track: "hours", timeUnit: toTimeUnit(habit.hours.timeUnit), weeklyMinutes: habit.hours.targetMinutes };
  const spec = habit.spec;
  if (!spec) return null;
  if (spec.schedule === "daily") return { track: "checks", period: "day", times: 1 };
  if (spec.schedule === "weekly") return { track: "checks", period: "week", times: spec.times };
  if (spec.schedule === "monthly") return { track: "checks", period: "month", times: spec.times };
  return null;
}

/** The smallest and largest weekly goal in minutes, and its step, for a unit (the stepper's own limits). */
export function weeklyTargetRange(unit: TimeUnit): { min: number; max: number; step: number } {
  const { targetMin, targetMax, targetStep } = TIME_LIMITS[unit];
  return { min: targetMin, max: targetMax, step: targetStep };
}

/**
 * A weekly goal after the person flips "Count in" (mission 127), in minutes: the
 * same time where it fits. Hours to minutes keeps the minutes (over the
 * minutes ceiling it stops at 600); minutes to hours rounds to the nearest whole
 * hour, at least 1 and at most 80. The form's stepper reads the answer in its unit.
 */
export function switchTimeUnit(weeklyMinutes: number, to: TimeUnit): number {
  const { targetMin, targetMax, targetStep } = TIME_LIMITS[to];
  if (to === "minutes") {
    const snapped = Math.round(weeklyMinutes / targetStep) * targetStep;
    return Math.min(Math.max(snapped, targetMin), targetMax);
  }
  const hours = Math.round(weeklyMinutes / 60);
  return Math.min(Math.max(hours, targetMin / 60), targetMax / 60) * 60;
}

/**
 * Where a goal stepper starts, in minutes, for a stored goal: the unit's default when there is none, else the goal
 * itself (an hours habit's to the nearest whole hour, since its stepper shows whole hours; a minutes habit's exactly,
 * so 75 stays 75), kept inside the unit's range.
 */
export function startingTarget(stored: number | null | undefined, unit: TimeUnit): number {
  const { targetMin, targetMax, targetDefault } = TIME_LIMITS[unit];
  const minutes = !stored ? targetDefault : unit === "hours" ? Math.round(stored / 60) * 60 : stored;
  return Math.min(Math.max(minutes, targetMin), targetMax);
}

/** One tap on a goal stepper: the goal in minutes moved up (1) or down (-1) by the unit's step, kept inside the unit's range. */
export function stepTarget(weeklyMinutes: number, direction: 1 | -1, unit: TimeUnit): number {
  const { min, max, step } = weeklyTargetRange(unit);
  return Math.min(Math.max(weeklyMinutes + direction * step, min), max);
}

/** What a goal stepper shows for a goal in minutes: whole hours for an hours habit, the minutes themselves for a minutes habit. */
export function targetStepperValue(weeklyMinutes: number, unit: TimeUnit): number {
  return unit === "minutes" ? weeklyMinutes : weeklyMinutes / 60;
}

/**
 * The goal after "Count in" flips to `to`. A goal that is the person's own (a stored time habit's, or one they
 * have tapped) converts with `switchTimeUnit`; one nobody chose (a new habit still on the form's first default) starts
 * at the new unit's own default (60 minutes, 5 hours).
 */
export function targetAfterUnitSwitch(weeklyMinutes: number, to: TimeUnit, own: boolean): number {
  return own ? switchTimeUnit(weeklyMinutes, to) : TIME_LIMITS[to].targetDefault;
}
