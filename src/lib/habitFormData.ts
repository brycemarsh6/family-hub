import "server-only";

import { householdToday } from "./assistant/today";
import { hoursInitialOf } from "./habitHoursVocabulary";
import { privateBlockedByGoals } from "./habits/access";
import { loadHabitForEdit, loadHabitGoalPrivacy, loadHabitRoster, type HabitManagerItem } from "./habitsRead";
import { addCalendarDays, formatCalendarDate, startOfTrackingWeek } from "./householdDate";
import { canSetStars } from "./rewards/access";

/** The habit being edited as the form takes it (structurally the component's `HabitFormInitial`; lib never imports a component). */
export type HabitFormInitialData = HabitManagerItem & ReturnType<typeof hoursInitialOf>;

/** What `HabitForm` is given besides its page's own props (returnHref, forPersonId). */
export type HabitFormData = {
  people: Awaited<ReturnType<typeof loadHabitRoster>>;
  viewerId: string;
  canSetStars: boolean;
  thisWeekStart: string;
  nextWeekStart: string;
  initial?: HabitFormInitialData;
  /** The habit sits under a goal that is not private and is not private itself, so the form hides Private (mission 104). */
  privateHidden: boolean;
};

/**
 * The habit form's data, built once for the new page, the edit page and the
 * Weekly Planning sheet's `loadHabitFormData`: the roster, who is looking, the
 * two Mondays and, for an id, the habit as the edit form opens it. No session
 * check here (the caller guards); a habit that is missing or that this person
 * may not edit answers null, the same for both.
 */
export async function buildHabitFormData(user: { userId: string; role: Parameters<typeof loadHabitForEdit>[0]["role"] }, habitId?: string): Promise<HabitFormData | null> {
  const habit = habitId === undefined ? null : await loadHabitForEdit({ userId: user.userId, role: user.role }, habitId);
  if (habitId !== undefined && !habit) return null;
  const thisWeekStart = startOfTrackingWeek(householdToday(new Date())!);
  return {
    people: await loadHabitRoster(),
    viewerId: user.userId,
    canSetStars: canSetStars(user.role),
    thisWeekStart: formatCalendarDate(thisWeekStart),
    nextWeekStart: formatCalendarDate(addCalendarDays(thisWeekStart, 7)),
    privateHidden: habit ? privateBlockedByGoals(habit.isPrivate, await loadHabitGoalPrivacy(habit.id)) : false,
    initial: habit ? { ...habit, ...hoursInitialOf(habit.hours) } : undefined,
  };
}
