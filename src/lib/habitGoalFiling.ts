// Filing a habit that already exists under a goal (Weekly Planning, mission
// 103 C2b): the pure rules and words. No db, no React, so a test and a client
// component can both import it. The write itself is `attachHabitToGoal` in
// `planItemWrites.ts`.

export const HABIT_GOAL_WORDS = {
  /** The chip row's label in the habit form, with `optional` beside it. */
  goalLabel: "Goal",
  optional: "optional",
  none: "None",
  /** The small line under the chips. */
  helper: "Picked for you when this step has a goal. Tap None to leave it off.",
  /** The habit saved but filing it under the goal failed; the refusal's own words follow. */
  notFiled: "Saved, but not added to the goal.",
} as const;

export const HABIT_GOAL_HABIT_GONE = "That habit isn't available.";
export const HABIT_ALREADY_UNDER_GOAL = "That habit is already under this goal.";
export const HABIT_PRIVATE_GOAL_SHARED = "A private habit can only go under a private goal.";
/** The other direction (mission 104): a habit under a goal others can see is not turned private. */
export const HABIT_SHARED_GOAL_PRIVATE = "This habit is under a goal others can see, so it can't be private.";

/** What the write found, as plain facts; `habitFound` false means the habit is gone. */
export type HabitFilingFacts = {
  habitFound: boolean;
  habitEditable: boolean;
  alreadyUnderGoal: boolean;
  /** `fitsPrivacyOf(habit, goal is private)`, from `habits/access.ts`. */
  privacyFits: boolean;
};

/** The refusal for these facts, or null when the habit may be filed. (The goal's own checks come first, in the write.) A private habit never goes under a goal others can see: the plan item carries the habit's title. */
export function habitFilingRefusal(facts: HabitFilingFacts): string | null {
  if (!facts.habitFound || !facts.habitEditable) return HABIT_GOAL_HABIT_GONE;
  if (facts.alreadyUnderGoal) return HABIT_ALREADY_UNDER_GOAL;
  if (!facts.privacyFits) return HABIT_PRIVATE_GOAL_SHARED;
  return null;
}
