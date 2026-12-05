"use server";

// Save a person's "Habits look" (mission 119). This is the first preference
// save that may write ANOTHER person's row: a parent, an admin or the Tablet
// sets a look for someone else (a young child cannot choose their own), so
// the row is keyed by the person's id the caller names, not the session's.
// That makes the permission check the whole point: canChangeHabitLook
// (src/lib/habits/habitLook.ts) is the one rule, and this is the one write.
// It saves the celebration size too (mission 122), through celebrationColumns,
// so Off stays the one old `celebrations = false` setting.

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getVerifiedUser } from "@/lib/dal";
import {
  CELEBRATION_SIZES,
  HABIT_LAYOUTS,
  HABIT_LOOK_WORDS,
  HABIT_PICTURE_SIZES,
  canChangeHabitLook,
  celebrationColumns,
} from "@/lib/habits/habitLook";
import { loadHouseholdPersonRole } from "@/lib/householdPeople";

export type HabitLookResult = { error: string } | { ok: true };

/**
 * Save all three parts of one person's look. Strict on purpose: a layout,
 * picture size or celebration size that isn't an exact member is an error and nothing is saved
 * (only reads repair). A missing, deactivated or device target is refused the
 * same way a forbidden one is, so the answer never says which.
 */
export async function saveHabitLook(
  personId: unknown,
  layout: unknown,
  pictureSize: unknown,
  celebration: unknown,
): Promise<HabitLookResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };
  if (typeof personId !== "string" || personId === "") return { error: HABIT_LOOK_WORDS.refused };
  const layoutChoice = HABIT_LAYOUTS.find((choice) => choice === layout);
  const sizeChoice = HABIT_PICTURE_SIZES.find((choice) => choice === pictureSize);
  const celebrationChoice = CELEBRATION_SIZES.find((choice) => choice === celebration);
  if (!layoutChoice || !sizeChoice || !celebrationChoice) return { error: "That isn't a valid choice." };

  try {
    const targetRole = await loadHouseholdPersonRole(personId);
    if (!targetRole || !canChangeHabitLook({ userId: user.userId, role: user.role }, { id: personId, role: targetRole })) {
      return { error: HABIT_LOOK_WORDS.refused };
    }
    await db.userPreferences.upsert({
      where: { userId: personId },
      create: { userId: personId, habitLayout: layoutChoice, habitPictureSize: sizeChoice, ...celebrationColumns(celebrationChoice) },
      update: { habitLayout: layoutChoice, habitPictureSize: sizeChoice, ...celebrationColumns(celebrationChoice) },
    });
  } catch (err) {
    console.error("saveHabitLook failed", err);
    return { error: HABIT_LOOK_WORDS.failed };
  }

  revalidatePath("/habits");
  revalidatePath("/settings/habits-look");
  revalidatePath("/", "layout");
  return { ok: true };
}
