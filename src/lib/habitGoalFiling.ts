// Filing a habit that already exists under a goal (Weekly Planning, mission
// 103 C2b): the pure rules and words. No db, no React, so a test and a client
// component can both import it. The write itself is `habitGoalWrites.ts`.

export const HABIT_GOAL_WORDS = {
  /** The chip row's label in the habit form, with `optional` beside it. */
  goalLabel: "Goal",
  optional: "optional",
  none: "None",
  /** The sheet title when a Weekly Planning step makes a habit or chore. */
  newHabitOrChoreTitle: "New habit or chore",
} as const;

export const HABIT_GOAL_HABIT_GONE = "That habit isn't available.";
export const HABIT_ALREADY_UNDER_GOAL = "That habit is already under this goal.";

/** What the write found, as plain facts; `habitFound` false means the habit is gone. */
export type HabitFilingFacts = { habitFound: boolean; habitEditable: boolean; alreadyUnderGoal: boolean };

/** The refusal for these facts, or null when the habit may be filed. (The goal's own checks come first, in the write.) */
export function habitFilingRefusal(facts: HabitFilingFacts): string | null {
  if (!facts.habitFound || !facts.habitEditable) return HABIT_GOAL_HABIT_GONE;
  if (facts.alreadyUnderGoal) return HABIT_ALREADY_UNDER_GOAL;
  return null;
}

/** A plan item's repeat for an existing habit, the inverse of `habitInputFromPlan`: daily is "day", monthly "month", anything else "week"; no count is 1. */
export function planRepeatForHabit(schedule: string, times: number | null): { timesPerPeriod: number; period: "day" | "week" | "month" } {
  const period = schedule === "daily" ? "day" : schedule === "monthly" ? "month" : "week";
  return { timesPerPeriod: period === "day" ? 1 : (times ?? 1), period };
}
