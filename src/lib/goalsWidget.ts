import { keepOwnPicks } from "./dashboardPicks";
import { inPickedOrder } from "./habitsDashboard";
import { goalOwnership } from "./goals";
import { formatMeasure, weekSummary, type PlanItemView } from "./goalsProgress";
import { GOALS_WIDGET_WORDS as WORDS } from "./goalVocabulary";
import type { PaceStatus } from "./goalsProgress";

// The pure view behind the Small and Large Goals widgets (mission 126,
// decisions 303 to 305): which goals a widget shows, and for each one the
// fill, the label and the words. No db, no React.

/** The part of a `GoalView` the widgets read. */
export type GoalWidgetInput = {
  id: string;
  title: string;
  ownerId: string | null;
  measureUnit: string | null;
  targetValue: number | null;
  currentValue: number | null;
  progress: number;
  pace: PaceStatus;
  items: PlanItemView[];
};

export type GoalWidgetView = {
  id: string;
  title: string;
  /** No owner: the goal belongs to everyone (`goalOwnership` in goals.ts). */
  together: boolean;
  /** 0..1: the number's progress, else this week's check-offs, else 0. */
  fraction: number;
  kind: "number" | "week" | "none";
  /** In the middle of the ring: "62%" for a number, "3 of 5" for a week, "" for none. */
  percentLabel: string;
  /** A week goal's check-offs done and planned, so the ring can draw them on two lines; 0 and 0 for the other kinds. */
  done: number;
  total: number;
  /** Under the ring: "62 lb of 165 lb", "this week" or "No habits this week". */
  detail: string;
  /** A Large row's right-hand label: "62%", "3 of 5 this wk" or "No habits". */
  rowLabel: string;
  behind: boolean;
};

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** One goal as the widgets draw it. */
export function goalWidgetView(goal: GoalWidgetInput): GoalWidgetView {
  const base = { id: goal.id, title: goal.title, together: goalOwnership(goal) === "together", behind: goal.pace === "behind" };
  const { measureUnit: unit, targetValue: target, currentValue: current } = goal;
  // A goal's number is all or nothing: unit, target and current are set together.
  if (unit !== null && target !== null && current !== null) {
    const percentLabel = `${Math.round(clamp01(goal.progress) * 100)}%`;
    return {
      ...base,
      fraction: clamp01(goal.progress),
      kind: "number",
      percentLabel,
      done: 0,
      total: 0,
      detail: WORDS.measure(formatMeasure(current, unit), formatMeasure(target, unit)),
      rowLabel: percentLabel,
    };
  }
  const { done, total } = weekSummary([goal]);
  if (total > 0) {
    const percentLabel = WORDS.count(done, total);
    return { ...base, fraction: clamp01(done / total), kind: "week", percentLabel, done, total, detail: WORDS.thisWeek, rowLabel: `${percentLabel} ${WORDS.weekShort}` };
  }
  return { ...base, fraction: 0, kind: "none", percentLabel: "", done: 0, total: 0, detail: WORDS.noHabits, rowLabel: WORDS.noHabitsShort };
}

/**
 * The goals one widget draws: its picks that are still in scope, in picked
 * order, else every in-scope goal as given (soonest target date first); at
 * most `limit`, and how many more there were.
 */
export function goalsWidgetFor<T extends GoalWidgetInput>(
  inScope: T[],
  picks: string[],
  limit: number,
): { goals: GoalWidgetView[]; more: number } {
  const own = keepOwnPicks(picks, inScope.map((goal) => goal.id));
  const ordered = own.length > 0 ? inPickedOrder(inScope, own) : inScope;
  return { goals: ordered.slice(0, limit).map(goalWidgetView), more: Math.max(0, ordered.length - limit) };
}
