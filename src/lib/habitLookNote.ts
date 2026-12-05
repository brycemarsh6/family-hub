// The one short note under a name in the Big list and Tiles looks. Pure: no
// React or Prisma, so it is unit-tested without either.

import { CARRIED_OVER_LABEL, ON_VACATION_LABEL, SKIPPED_TODAY_LABEL } from "./habitVocabulary";
import type { HabitRowView } from "./habitsToday";

/** The fields of a habit row that decide its one short note. */
export type HabitLookNoteRow = Pick<
  HabitRowView,
  "doneToday" | "skippedToday" | "onVacation" | "weekTag" | "carriedFrom" | "dueState" | "progress" | "hours"
>;

/**
 * The one short note under a name in the Big list and Tiles looks (Bryce,
 * mission 119 point 3), or null. The same order as `FamilyHabitRow`'s line,
 * plus an hours habit's week: skipped today, on vacation (not done), the week
 * tag, carried over (not done), the hours so far, then "2 of 4 this week".
 */
export function habitLookNote(row: HabitLookNoteRow): string | null {
  if (row.skippedToday) return SKIPPED_TODAY_LABEL;
  if (row.onVacation && !row.doneToday) return ON_VACATION_LABEL;
  if (row.weekTag) return row.weekTag;
  if (row.carriedFrom && !row.doneToday) return CARRIED_OVER_LABEL;
  if (row.hours) return row.hours.doneText;
  if (row.dueState === "open" && row.progress && row.progress.target > 1 && !row.doneToday) {
    return `${row.progress.count} of ${row.progress.target} ${row.progress.label}`;
  }
  return null;
}
