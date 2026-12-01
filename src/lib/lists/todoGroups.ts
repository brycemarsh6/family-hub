// The To-do list's rules (Quick Lists L3), pure: which group a task sits in,
// the two card counts, the "done in the last 7 days" filter and the words on a
// row. "Overdue" is decided only by taskOverdueDay (taskDays.ts). Today and
// the current instant are passed in, so nothing here reads the clock and the
// answers are the same in any time zone.

import { taskOverdueDay } from "../taskDays";
import {
  calendarDateFromUtcMidnight,
  calendarDaysBetween,
  dayOfWeek,
  formatWeekdayShortDate,
  type CalendarDate,
} from "../householdDate";
import { TODO_DAY_WORDS, TODO_GROUP_ORDER, type TodoGroupKey } from "../listVocabulary";
import { SHORT_DAY_NAMES } from "../mealPlanDates";
import { TASK_DUE_MARK } from "../taskVocabulary";

// The group names and their order live in listVocabulary.ts; re-exported so importers stay put.
export { TODO_GROUP_ORDER, type TodoGroupKey };

/** A finished task stays in the "Show" list for this many days. */
export const TODO_DONE_WINDOW_DAYS = 7;

// "This week" is the next six days after today; seven or more is Later.
const TODO_WEEK_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The earliest instant a finished task still shows: 7 x 24 hours before `now`. */
export function todoDoneSince(now: Date): Date {
  return new Date(now.getTime() - TODO_DONE_WINDOW_DAYS * MS_PER_DAY);
}

type TodoDays = { dueDate: Date | null; deadline: Date | null };

/** Whole days from `today` to a stored UTC-midnight day (negative when it has passed). */
function daysFromToday(day: Date, today: CalendarDate): number {
  return calendarDaysBetween(today, calendarDateFromUtcMidnight(day));
}

/** True when the task's overdue day (taskOverdueDay) is before today. The one overdue check in this file. */
function isOverdue(task: TodoDays, today: CalendarDate): boolean {
  const overdueDay = taskOverdueDay(task);
  return overdueDay !== null && daysFromToday(overdueDay, today) < 0;
}

/**
 * The day that files a task: the overdue day when it has passed, otherwise
 * the soonest of "Do it on" and the deadline that has not passed. Null when
 * the task has no day.
 */
function placingDay(task: TodoDays, today: CalendarDate): Date | null {
  const overdueDay = taskOverdueDay(task);
  if (!overdueDay) return null;
  if (isOverdue(task, today)) return overdueDay;
  let soonest: Date | null = null;
  for (const day of [task.dueDate, task.deadline]) {
    if (!day || daysFromToday(day, today) < 0) continue;
    if (!soonest || day.getTime() < soonest.getTime()) soonest = day;
  }
  return soonest;
}

/** Which To-do group a task sits in. */
export function todoGroupOf(task: TodoDays, today: CalendarDate): TodoGroupKey {
  if (!taskOverdueDay(task)) return "anytime";
  if (isOverdue(task, today)) return "overdue";
  const day = placingDay(task, today);
  if (!day) return "anytime";
  const ahead = daysFromToday(day, today);
  if (ahead === 0) return "today";
  if (ahead < TODO_WEEK_DAYS) return "week";
  return "later";
}

/** Open tasks filed into the five groups, in order, empty groups left out. */
export function groupTodos<T extends TodoDays & { completedAt: Date | null }>(
  tasks: T[],
  today: CalendarDate,
): { key: TodoGroupKey; tasks: T[] }[] {
  const buckets = new Map<TodoGroupKey, { task: T; day: number | null; index: number }[]>();
  tasks.forEach((task, index) => {
    if (task.completedAt !== null) return;
    const key = todoGroupOf(task, today);
    const day = placingDay(task, today);
    const list = buckets.get(key) ?? [];
    list.push({ task, day: day ? day.getTime() : null, index });
    buckets.set(key, list);
  });
  const groups: { key: TodoGroupKey; tasks: T[] }[] = [];
  for (const key of TODO_GROUP_ORDER) {
    const list = buckets.get(key);
    if (!list || list.length === 0) continue;
    if (key !== "anytime") {
      list.sort((a, b) => (a.day ?? 0) - (b.day ?? 0) || a.index - b.index);
    }
    groups.push({ key, tasks: list.map((entry) => entry.task) });
  }
  return groups;
}

/** The numbers on the two cards: every open task, and the open ones that are overdue or due today. */
export function todoCounts(
  tasks: (TodoDays & { completedAt: Date | null })[],
  today: CalendarDate,
): { open: number; todayAndOverdue: number } {
  let open = 0;
  let todayAndOverdue = 0;
  for (const task of tasks) {
    if (task.completedAt !== null) continue;
    open += 1;
    const key = todoGroupOf(task, today);
    if (key === "overdue" || key === "today") todayAndOverdue += 1;
  }
  return { open, todayAndOverdue };
}

/** Tasks finished within the last 7 days of `now`, newest first. */
export function recentlyDone<T extends { completedAt: Date | null }>(tasks: T[], now: Date): T[] {
  const since = todoDoneSince(now).getTime();
  return tasks
    .filter((task) => task.completedAt !== null && task.completedAt.getTime() >= since)
    .sort((a, b) => (b.completedAt as Date).getTime() - (a.completedAt as Date).getTime());
}

/** "Today", "Tomorrow", "Wed" (2 to 6 days ahead), else "Sat, Nov 28" (", 2027" in another year). */
export function todoDayLabel(day: Date, today: CalendarDate): string {
  const date = calendarDateFromUtcMidnight(day);
  const ahead = calendarDaysBetween(today, date);
  if (ahead === 0) return TODO_DAY_WORDS.today;
  if (ahead === 1) return TODO_DAY_WORDS.tomorrow;
  if (ahead >= 2 && ahead <= 6) return SHORT_DAY_NAMES[dayOfWeek(date)];
  const full = formatWeekdayShortDate(date);
  return date.year === today.year ? full : `${full}, ${date.year}`;
}

/** "Due today", "Due tomorrow", "Due Fri", "Due Sat, Nov 28". */
export function todoDueTag(day: Date, today: CalendarDate): string {
  const ahead = daysFromToday(day, today);
  if (ahead === 0) return TODO_DAY_WORDS.dueToday;
  if (ahead === 1) return TODO_DAY_WORDS.dueTomorrow;
  return `${TASK_DUE_MARK} ${todoDayLabel(day, today)}`;
}

/**
 * The pieces of a row's second line. `doItOnLate`: the Do it on day has passed
 * and the task is overdue. `dueLate`: the deadline has passed. A passed Do it
 * on day on a task that is not overdue is left out (the Due tag says enough).
 */
export function todoRowParts(
  task: TodoDays & { people: { displayName: string }[] },
  today: CalendarDate,
): { names: string; doItOn: string | null; due: string | null; doItOnLate: boolean; dueLate: boolean } {
  const doItOnAhead = task.dueDate !== null && daysFromToday(task.dueDate, today) > 0;
  const doItOnPassed = task.dueDate !== null && daysFromToday(task.dueDate, today) < 0;
  const showDoItOn = doItOnAhead || (doItOnPassed && isOverdue(task, today));
  return {
    names: task.people.map((person) => person.displayName).join(", "),
    doItOn: task.dueDate && showDoItOn ? todoDayLabel(task.dueDate, today) : null,
    due: task.deadline ? todoDueTag(task.deadline, today) : null,
    doItOnLate: task.dueDate !== null && daysFromToday(task.dueDate, today) < 0 && isOverdue(task, today),
    dueLate: task.deadline !== null && daysFromToday(task.deadline, today) < 0,
  };
}
