"use server";

// Save a person's "Habits look" (mission 119). This is the first preference
// save that may write ANOTHER person's row: a parent, an admin or the Tablet
// sets a look for someone else (a young child cannot choose their own), so
// the row is keyed by the person's id the caller names, not the session's.
// That makes the permission check the whole point: canChangeHabitLook
// (src/lib/habits/habitLook.ts) is the one rule, and this is the one write.

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getVerifiedUser } from "@/lib/dal";
import { toRole } from "@/lib/constants";
import {
  HABIT_LAYOUTS,
  HABIT_LOOK_WORDS,
  HABIT_PICTURE_SIZES,
  canChangeHabitLook,
} from "@/lib/habits/habitLook";

export type HabitLookResult = { error: string } | { ok: true };

/**
 * Save both halves of one person's look. Strict on purpose: a layout or
 * picture size that isn't an exact member is an error and nothing is saved
 * (only reads repair). A missing, deactivated or device target is refused the
 * same way a forbidden one is, so the answer never says which.
 */
export async function saveHabitLook(personId: unknown, layout: unknown, pictureSize: unknown): Promise<HabitLookResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };
  if (typeof personId !== "string" || personId === "") return { error: HABIT_LOOK_WORDS.refused };
  const layoutChoice = HABIT_LAYOUTS.find((choice) => choice === layout);
  const sizeChoice = HABIT_PICTURE_SIZES.find((choice) => choice === pictureSize);
  if (!layoutChoice || !sizeChoice) return { error: "That isn't a valid choice." };

  try {
    const target = await db.user.findUnique({ where: { id: personId }, select: { id: true, role: true, deactivatedAt: true } });
    if (!target || target.deactivatedAt || target.role === "device") return { error: HABIT_LOOK_WORDS.refused };
    if (!canChangeHabitLook({ userId: user.userId, role: user.role }, { id: target.id, role: toRole(target.role) })) {
      return { error: HABIT_LOOK_WORDS.refused };
    }
    await db.userPreferences.upsert({
      where: { userId: target.id },
      create: { userId: target.id, habitLayout: layoutChoice, habitPictureSize: sizeChoice },
      update: { habitLayout: layoutChoice, habitPictureSize: sizeChoice },
    });
  } catch (err) {
    console.error("saveHabitLook failed", err);
    return { error: HABIT_LOOK_WORDS.failed };
  }

  revalidatePath("/habits");
  revalidatePath("/settings/habits-look");
  return { ok: true };
}
