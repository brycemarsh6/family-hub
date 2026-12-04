// To-do's People filter rule (mission 117). Pure: the page, the cards and the
// tests share it. It is built on calendarFilter.ts, so the "nobody on it shows
// everywhere" and "shows if any one person is shown" rules have one copy.

import {
  type CalendarFilter,
  isPersonShown,
  liveFilter,
  startingCalendarFilter,
  taskPasses,
  toggleHiddenPerson,
} from "../calendarFilter";
import type { CalendarTaskView } from "../types";
import { todoCounts } from "./todoGroups";

/** The hidden people as a Calendar filter (To-do has no calendars to hide). */
function asFilter(hidden: readonly string[]): CalendarFilter {
  return { hiddenPeople: [...hidden], hiddenCalendars: [] };
}

type WithPeople = { people: { userId: string }[] };

export type TodoCountTask = {
  dueDate: Date | null;
  deadline: Date | null;
  completedAt: Date | null;
  people: { userId: string }[];
};

/**
 * Who is hidden: what is saved (or the face's starting rule when nothing is
 * saved), minus any id that is not a household person today.
 */
export function todoHiddenPeople(
  saved: readonly string[] | null,
  viewingId: string | null,
  personIds: readonly string[],
): string[] {
  const filter =
    saved === null
      ? startingCalendarFilter(personIds, viewingId)
      : asFilter(saved);
  return liveFilter(filter, [...personIds], []).hiddenPeople;
}

/** A task with nobody on it always shows; one with several shows if any is shown. */
export function todoTaskShown(task: WithPeople, hidden: readonly string[]): boolean {
  // taskPasses only reads each person's userId, so the narrower shape is safe.
  return taskPasses(task as Pick<CalendarTaskView, "people">, asFilter(hidden));
}

/** The groups with hidden tasks removed and emptied groups dropped; the same array when nothing is hidden. */
export function filterTodoGroups<T extends WithPeople, K>(
  groups: { key: K; tasks: T[] }[],
  hidden: readonly string[],
): { key: K; tasks: T[] }[] {
  if (hidden.length === 0) return groups;
  return groups
    .map((group) => ({ ...group, tasks: group.tasks.filter((task) => todoTaskShown(task, hidden)) }))
    .filter((group) => group.tasks.length > 0);
}

/** The same for a flat list (the done list). */
export function filterTodoTasks<T extends WithPeople>(tasks: T[], hidden: readonly string[]): T[] {
  if (hidden.length === 0) return tasks;
  return tasks.filter((task) => todoTaskShown(task, hidden));
}

/** The number on the Filter button: 1 when anyone is hidden (as Habits counts its People group). */
export function todoFilterCount(hidden: readonly string[]): 0 | 1 {
  return hidden.length > 0 ? 1 : 0;
}

/** The people who are shown, in the order given. */
export function todoShownPeople<P extends { id: string }>(people: readonly P[], hidden: readonly string[]): P[] {
  return people.filter((person) => isPersonShown(asFilter(hidden), person.id));
}

/** Tap a chip: hide the person if shown, show them if hidden. */
export function todoToggleHidden(current: readonly string[], id: string): string[] {
  return toggleHiddenPerson(asFilter(current), id).hiddenPeople;
}

/**
 * Tap a chip when `saved` may be empty: with nothing saved the toggle starts
 * from the list in force (the face's starting rule), as Build 5 does.
 */
export function todoToggleFrom(
  saved: readonly string[] | null,
  viewingId: string | null,
  personIds: readonly string[],
  id: string,
): string[] {
  return todoToggleHidden(saved ?? startingCalendarFilter(personIds, viewingId).hiddenPeople, id);
}

/** The two card numbers, counted over only the tasks the filter shows. */
export function filteredTodoCounts(
  tasks: TodoCountTask[],
  today: Parameters<typeof todoCounts>[1],
  hidden: readonly string[],
): { open: number; todayAndOverdue: number } {
  return todoCounts(filterTodoTasks(tasks, hidden), today);
}
