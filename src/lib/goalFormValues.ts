import { goalOwnership, isOngoingGoal, type GoalView } from "./goals";
import type { GoalOwnership, GoalVisibility, LifeArea } from "./goalVocabulary";
import { calendarDateFromUtcMidnight, formatCalendarDate } from "./householdDate";

/** The goal form's fields as the inputs hold them: text, not numbers, until submit. */
export type GoalFormValues = {
  title: string;
  area: LifeArea | null;
  ownership: GoalOwnership;
  visibility: GoalVisibility;
  why: string;
  /** "YYYY-MM-DD", or "" when none is picked. */
  targetDate: string;
  /** True when the goal has no end date; the date is then ignored. */
  ongoing: boolean;
  measure: { unit: string; start: string; target: string } | null;
};

/**
 * A saved goal as the edit form opens it. The one place this mapping lives:
 * the edit page and the Weekly Planning sheet's `loadGoalFormValues` both call it.
 */
export function goalFormValuesOf(goal: GoalView): GoalFormValues {
  const { measureUnit: unit, startValue: start, targetValue: target } = goal;
  return {
    title: goal.title,
    area: goal.area,
    ownership: goalOwnership(goal),
    visibility: goal.visibility,
    why: goal.why ?? "",
    targetDate: goal.targetDate ? formatCalendarDate(calendarDateFromUtcMidnight(goal.targetDate)) : "",
    ongoing: isOngoingGoal(goal),
    measure: unit !== null && start !== null && target !== null ? { unit, start: String(start), target: String(target) } : null,
  };
}
