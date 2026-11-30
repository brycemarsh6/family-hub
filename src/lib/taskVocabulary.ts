// The words a task's days wear, in one place so a wording change is one line
// (Quick Lists L2). Which day a task sits on is decided in taskDays.ts.

export const TASK_DO_IT_ON_LABEL = "Do it on";
export const TASK_DEADLINE_LABEL = "Deadline";
export const TASK_DUE_MARK = "Due";
export const TASK_ANYTIME_LABEL = "Anytime";

/** A deadline-only task's title as plain text (the morning briefing's form). */
export function taskDueTitle(title: string): string {
  return `${TASK_DUE_MARK}: ${title}`;
}
