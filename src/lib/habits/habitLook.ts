// The "Habits look" setting's one vocabulary and its rules: which layouts and
// picture sizes exist, what they are called, each role's starting look, and who
// may change whose look. No React or Prisma imports on purpose, so this file is
// importable from a Server Action and from a client component alike. A look
// belongs to the person whose habits are shown, never to the device holding the
// screen.

import { MANAGER_ROLES, type Role } from "../constants";
import { tabletMayChangeHabitLooks } from "../tabletRules";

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

export const CELEBRATION_SIZES = ["big", "small", "off"] as const;

export type CelebrationSize = (typeof CELEBRATION_SIZES)[number];

export const CELEBRATION_SIZE_LABELS: Record<CelebrationSize, string> = {
  big: "Big",
  small: "Small",
  off: "Off",
};

export type HabitLook = { layout: HabitLayout; pictureSize: HabitPictureSize; celebration: CelebrationSize };

/** The look a person has until they pick one: kids Big list + Large + Big celebration, everyone else List + Small + Small. */
export function startingHabitLook(role: Role): HabitLook {
  return role === "kid"
    ? { layout: "bigList", pictureSize: "large", celebration: "big" }
    : { layout: "list", pictureSize: "small", celebration: "small" };
}

/** The picture size a dashboard list tile draws: the tile's rows are tight, so Large is drawn as Medium (mission 123). */
export function tilePictureSize(size: HabitPictureSize): HabitPictureSize {
  return size === "large" ? "medium" : size;
}

/** Narrows a stored look to a real one. Each half is repaired on its own to the role's starting value. Never throws. */
export function toHabitLook(
  stored:
    | { habitLayout?: string | null; habitPictureSize?: string | null; celebrations?: boolean | null; celebrationSize?: string | null }
    | null
    | undefined,
  role: Role,
): HabitLook {
  const start = startingHabitLook(role);
  return {
    layout: HABIT_LAYOUTS.find((layout) => layout === stored?.habitLayout) ?? start.layout,
    pictureSize: HABIT_PICTURE_SIZES.find((size) => size === stored?.habitPictureSize) ?? start.pictureSize,
    celebration:
      stored?.celebrations === false
        ? "off"
        : (["big", "small"] as const).find((size) => size === stored?.celebrationSize) ?? start.celebration,
  };
}

/** The two preference columns a celebration choice writes. Off leaves the old size alone so turning it back on restores it. */
export function celebrationColumns(size: CelebrationSize): { celebrations: boolean; celebrationSize?: "big" | "small" } {
  return size === "off" ? { celebrations: false } : { celebrations: true, celebrationSize: size };
}

/** When several people's celebrations land on one spot, the biggest plays: big over small over off. */
export function biggestCelebration(sizes: readonly CelebrationSize[]): CelebrationSize {
  if (sizes.includes("big")) return "big";
  return sizes.includes("small") ? "small" : "off";
}

/** "Great job, Ledger!", "Great job, Ledger and Emily!", "Great job, Ledger, Emily and Bryce!". */
export function greatJobLine(names: readonly string[]): string {
  if (names.length === 0) return "Great job!";
  if (names.length === 1) return `Great job, ${names[0]}!`;
  return `Great job, ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}!`;
}

/**
 * Who may change a person's look: an admin, a parent or the Tablet may change
 * anyone's; an adult may change their own; a kid may not change even their own.
 * A shared device has no look to change. This is the one place to tighten later
 * (Bryce, plan question 3: "easy to tighten later").
 */
export function canChangeHabitLook(actor: { userId: string; role: Role }, target: { id: string; role: Role }): boolean {
  if (target.role === "device") return false;
  if (MANAGER_ROLES.includes(actor.role) || tabletMayChangeHabitLooks(actor.role)) return true;
  return actor.userId === target.id && actor.role !== "kid";
}

export const HABIT_LOOK_WORDS = {
  title: "Habits look",
  help: "Each person picks their own look. It shows on their own page and in their column on Whole family.",
  person: "Person",
  layout: "Layout",
  pictureSize: "Picture size",
  celebration: "Celebration when done",
  preview: "Preview",
  rowHelp: "Layout, picture size and celebration for each person",
  refused: "You can't change this person's look.",
  failed: "Couldn't save. Try again.",
} as const;

export const CELEBRATION_HELP: Record<CelebrationSize, string> = {
  big: "Confetti, a big star and the stars earned, then the stars fly to the star bank.",
  small: "The stars fly to the star bank.",
  off: "Just the green check.",
};
