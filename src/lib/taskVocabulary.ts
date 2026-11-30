// The words a task's days wear, in one place so a wording change is one line
// (Quick Lists L2). Which day a task sits on is decided in taskDays.ts.

export const TASK_DO_IT_ON_LABEL = "Do it on";
export const TASK_DEADLINE_LABEL = "Hard deadline";
export const TASK_DUE_MARK = "Due";
export const TASK_ANYTIME_LABEL = "Anytime";

/** A deadline-only task's title as plain text (the morning briefing's form). */
export function taskDueTitle(title: string): string {
  return `${TASK_DUE_MARK}: ${title}`;
}

/** The task sheet's "Do it on" line: "Do it on Wed, Dec 2". */
export function taskDoItOnLine(dayLabel: string): string {
  return `${TASK_DO_IT_ON_LABEL} ${dayLabel}`;
}

/** The task sheet's deadline line: "Hard deadline Fri, Dec 4". */
export function taskDeadlineLine(dayLabel: string): string {
  return `${TASK_DEADLINE_LABEL} ${dayLabel}`;
}
