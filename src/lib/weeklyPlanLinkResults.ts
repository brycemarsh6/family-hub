import { buildPlanItemView, type PlanHabit, type PlanItemRow, type PlanItemView } from "./goalsProgress";
import { compareDays, periodWindow } from "./habits/schedule";
import { type CalendarDate } from "./householdDate";
import {
  checksResultText,
  habitTargetText,
  hoursResultText,
  lastWeekLine,
  thisMonthLine,
  thisWeekText,
} from "./weeklyPlanLinkVocabulary";
import { previousWeek } from "./weeklyPlanWeek";

// What a linked habit shows on a Weekly Planning step (mission 97): its target,
// last week's result, and this week's (or this month's) progress. Pure: no db,
// no React, callers pass `week` (the planning Monday) and `today`. This is the
// only place those numbers are worked out, and it only asks the engine
// (`buildPlanItemView`, which reads `windowProgress` and `planHoursView`) and
// `periodWindow`: nothing here counts a log or a minute itself, so the numbers
// can never drift from Plans & Goals and Habits & Chores.

/** One result: the words, how full the bar is (0 to 1) and whether the target is met. */
export type ResultLine = { line: string; fraction: number; met: boolean };

export type PlanResult = {
  /** "10 hours a week", "3 times a week", "Every day"; "" when nothing is known of the schedule. */
  targetText: string;
  /** "Last week (Nov 22 to 28): 6½ of 10 hours"; null for a monthly habit, a habit not yet made then, an off week or nobody to read. */
  lastWeek: ResultLine | null;
  /** "2 of 4 this month", at `today`; monthly habits only. */
  thisMonth: ResultLine | null;
  /** "2 of 10 hours this week", at `today`; null for monthly habits and when nobody's week is read. */
  thisWeek: ResultLine | null;
};

/**
 * A plan item for a habit linked straight to a topic (no goal behind it), so
 * it takes the same `buildPlanItemView` path as a goal's habit item. The
 * engine re-derives the shape from the habit's schedule, so the item's own
 * `timesPerPeriod` and `period` stay null.
 */
export function habitPlanItem(habit: { id: string; title: string }): PlanItemRow {
  return {
    id: `habit:${habit.id}`,
    goalId: "",
    title: habit.title,
    kind: "habit",
    timesPerPeriod: null,
    period: null,
    habitId: habit.id,
    doneAt: null,
    sortOrder: 0,
    createdAt: new Date(0),
  };
}

function fractionOf(count: number, target: number): number {
  return target > 0 ? Math.min(1, count / target) : 0;
}

/** The numbers a view holds, as words for the week: an hours habit's minutes, or a checks habit's days. Null when nobody's week is read or the period has no target. */
function weekResult(view: PlanItemView): { text: string; fraction: number; met: boolean } | null {
  if (view.hours) {
    if (view.hours.forUserId === null) return null;
    return { text: hoursResultText(view.hours.done, view.hours.target), fraction: view.hours.fraction, met: view.hours.met };
  }
  if (view.windowLabel === null || view.target === 0) return null;
  return { text: checksResultText(view.count, view.target), fraction: fractionOf(view.count, view.target), met: view.done };
}

/**
 * A habit's target, last week's result and the live progress. Last week is the
 * habit's own Habits & Chores week (Sunday to Saturday) holding the Monday a
 * week before the planning week. `habit` null (or one that cannot be scheduled)
 * gives the target from the item's own columns and no results.
 */
export function planResult(item: PlanItemRow, habit: PlanHabit | null, week: CalendarDate, today: CalendarDate): PlanResult {
  const now = buildPlanItemView(item, habit, today);
  const targetText =
    now.period === null
      ? ""
      : habitTargetText({ weeklyMinutes: habit?.hours?.targetMinutes ?? null, timesPerPeriod: now.timesPerPeriod ?? 1, period: now.period });
  if (!habit || !habit.spec) return { targetText, lastWeek: null, thisMonth: null, thisWeek: null };

  if (now.windowLabel === "this month") {
    return {
      targetText,
      lastWeek: null,
      thisMonth: now.target === 0 ? null : { line: thisMonthLine(now.count, now.target), fraction: fractionOf(now.count, now.target), met: now.done },
      thisWeek: null,
    };
  }

  const current = weekResult(now);
  const thisWeek = current && { line: thisWeekText(current.text), fraction: current.fraction, met: current.met };

  const lastDay = previousWeek(week);
  const window = periodWindow(habit.spec, lastDay);
  // A habit made after that week ended has no last week to show.
  const existed = !habit.startDay || compareDays(habit.startDay, window.end) <= 0;
  const before = existed ? weekResult(buildPlanItemView(item, habit, lastDay)) : null;
  const lastWeek = before && { line: lastWeekLine(window.start, today.year, before.text), fraction: before.fraction, met: before.met };

  return { targetText, lastWeek, thisMonth: null, thisWeek };
}
