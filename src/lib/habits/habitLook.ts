// The "Habits look" setting's one vocabulary and its rules: which layouts and
// picture sizes exist, what they are called, each role's starting look, and who
// may change whose look. No React or Prisma imports on purpose, so this file is
// importable from a Server Action and from a client component alike. A look
// belongs to the person whose habits are shown, never to the device holding the
// screen.

import type { Role } from "../constants";
import type { HabitRowView } from "../habitsRead";
import { ON_VACATION_LABEL, SKIPPED_TODAY_LABEL } from "../habitVocabulary";

export const HABIT_LAYOUTS = ["list", "bigList", "tiles"] as const;

export type HabitLayout = (typeof HABIT_LAYOUTS)[number];

export const HABIT_LAYOUT_LABELS: Record<HabitLayout, string> = {
  list: "List",
  bigList: "Big list",
  tiles: "Tiles",
};

export const HABIT_PICTURE_SIZES = ["small", "medium", "large"] as const;

export type HabitPictureSize = (typeof HABIT_PICTURE_SIZES)[number];

export const HABIT_PICTURE_SIZE_LABELS: Record<HabitPictureSize, string> = {
  small: "Small",
  medium: "Medium",
  large: "Large",
};

/** The picture's square side in rem (56, 84 and 112 px at the normal text size), so Text size grows it. */
export const PICTURE_SIDE_REM: Record<HabitPictureSize, number> = {
  small: 3.5,
  medium: 5.25,
  large: 7,
};

export type HabitLook = { layout: HabitLayout; pictureSize: HabitPictureSize };

/** The look a person has until they pick one: kids Big list + Large, everyone else List + Small. */
export function startingHabitLook(role: Role): HabitLook {
  return role === "kid" ? { layout: "bigList", pictureSize: "large" } : { layout: "list", pictureSize: "small" };
}

/** Narrows a stored look to a real one. Each half is repaired on its own to the role's starting value. Never throws. */
export function toHabitLook(
  stored: { habitLayout?: string | null; habitPictureSize?: string | null } | null | undefined,
  role: Role,
): HabitLook {
  const start = startingHabitLook(role);
  return {
    layout: HABIT_LAYOUTS.find((layout) => layout === stored?.habitLayout) ?? start.layout,
    pictureSize: HABIT_PICTURE_SIZES.find((size) => size === stored?.habitPictureSize) ?? start.pictureSize,
  };
}

/**
 * Who may change a person's look: an admin, a parent or the Tablet may change
 * anyone's; an adult may change their own; a kid may not change even their own.
 * A shared device has no look to change. This is the one place to tighten later
 * (Bryce, plan question 3: "easy to tighten later").
 */
export function canChangeHabitLook(actor: { userId: string; role: Role }, target: { id: string; role: Role }): boolean {
  if (target.role === "device") return false;
  if (actor.role === "admin" || actor.role === "parent" || actor.role === "device") return true;
  return actor.userId === target.id && actor.role !== "kid";
}

export const HABIT_LOOK_WORDS = {
  title: "Habits look",
  help: "Each person picks their own look. It shows on their own page and in their column on Whole family.",
  person: "Person",
  layout: "Layout",
  pictureSize: "Picture size",
  preview: "Preview",
  rowHelp: "Layout and picture size for each person",
  refused: "You can't change this person's look.",
  failed: "Couldn't save. Try again.",
} as const;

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
  if (row.carriedFrom && !row.doneToday) return "Carried over";
  if (row.hours) return row.hours.doneText;
  if (row.dueState === "open" && row.progress && row.progress.target > 1 && !row.doneToday) {
    return `${row.progress.count} of ${row.progress.target} ${row.progress.label}`;
  }
  return null;
}
