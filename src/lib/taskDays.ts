// Which calendar day a task sits on, and whether it sits there as "Due".
// This file is the only place that decides it (Quick Lists plan, "Where a
// task shows"): a task with a "Do it on" day (dueDate) shows on the calendar
// that day; a task with only a Deadline shows on the deadline day, marked
// Due; a task with neither is not on the calendar at all. Every reader of a
// task's day (month dots, schedule, all-day strip, widget, search, briefing,
// Weekly Planning) asks here, so no screen can disagree with another.
//
// The values are the stored UTC-midnight instants, untouched. Callers keep
// converting with allDayInstantToLocalDay / calendarDateFromUtcMidnight.
// Pure, no imports.

type TaskDays = { dueDate: Date | null; deadline: Date | null };

/** The day a task sits on and whether it carries the "Due" mark, or null when it is not on the calendar. */
export function taskCalendarDay(task: TaskDays): { day: Date; isDue: boolean } | null {
  if (task.dueDate) return { day: task.dueDate, isDue: false };
  if (task.deadline) return { day: task.deadline, isDue: true };
  return null;
}

/** The day a task counts as late from (the plan's "Overdue rule"): the deadline if there is one, else the "Do it on" day, else none. */
export function taskOverdueDay(task: TaskDays): Date | null {
  return task.deadline ?? task.dueDate ?? null;
}
