"use server";

// The wall tablet's permissions (mission 113): the switch that asks for the
// parent PIN before Customize opens, and the PIN check the pad uses before a
// screen opens. Each action checks the login itself (a Server Action is a
// public POST) and never throws. Who may do what, and whether the PIN is
// asked, is answered only by src/lib/tabletGates.ts; the PIN is checked by
// src/lib/parentPinGate.ts (the same PIN and wrong-try count as Rewards). The
// one read is src/lib/tabletSettingsRead.ts and the write is
// src/lib/tabletSettingsWrites.ts. The PIN is never logged or sent back.

import { revalidatePath } from "next/cache";

import { getVerifiedUser } from "@/lib/dal";
import { passPinGate, type PinRefusal } from "@/lib/parentPinGate";
import { loadPinStatus } from "@/lib/rewardSettingsRead";
import { tabletCustomizeGate, tabletPermissionsGate } from "@/lib/tabletGates";
import { TABLET_PERMISSIONS_WORDS } from "@/lib/tabletPermissions";
import { loadTabletPermissions } from "@/lib/tabletSettingsRead";
import { writeCustomizeNeedsPin } from "@/lib/tabletSettingsWrites";

/** The "Ask for a parent PIN to customize" switch. The tablet sends the PIN; a parent or admin does not need to. */
export async function saveTabletCustomizeNeedsPin(on: unknown, pin?: unknown): Promise<{ error?: string } | PinRefusal> {
  const user = await getVerifiedUser();
  if (!user) return { error: TABLET_PERMISSIONS_WORDS.notAllowed };
  if (typeof on !== "boolean") return { error: TABLET_PERMISSIONS_WORDS.switchRefusal };

  try {
    const { pinSet } = await loadPinStatus();
    const gate = tabletPermissionsGate(user.role, pinSet);
    if (gate === "no") return { error: TABLET_PERMISSIONS_WORDS.notAllowed };
    const refusal = await passPinGate(gate, pin, TABLET_PERMISSIONS_WORDS.notAllowed);
    if (refusal) return refusal;
    if (on && !pinSet) return { error: TABLET_PERMISSIONS_WORDS.needsPinFirst };

    await writeCustomizeNeedsPin(on, user.userId);
  } catch {
    // Not logged with the error: nothing here may carry the PIN.
    console.error("Tablet permission save failed");
    return { error: TABLET_PERMISSIONS_WORDS.saveError };
  }
  revalidatePath("/settings/wall-tablet");
  revalidatePath("/");
  return {};
}

/** Lets the PIN pad check a PIN before a screen opens. Writes nothing itself (the PIN check counts wrong tries). */
export async function checkTabletPin(purpose: unknown, pin: unknown): Promise<{ error?: string } | PinRefusal> {
  if (purpose !== "customize" && purpose !== "permissions") return { error: TABLET_PERMISSIONS_WORDS.notAllowed };
  const user = await getVerifiedUser();
  if (!user) return { error: TABLET_PERMISSIONS_WORDS.notAllowed };

  try {
    const { pinSet } = await loadPinStatus();
    const gate =
      purpose === "customize"
        ? tabletCustomizeGate(user.role, { customizeNeedsPin: (await loadTabletPermissions()).customizeNeedsPin, pinSet })
        : tabletPermissionsGate(user.role, pinSet);
    if (gate === "no") return { error: TABLET_PERMISSIONS_WORDS.notAllowed };
    const refusal = await passPinGate(gate, pin, TABLET_PERMISSIONS_WORDS.notAllowed);
    if (refusal) return refusal;
  } catch {
    console.error("Tablet PIN check failed");
    return { error: TABLET_PERMISSIONS_WORDS.saveError };
  }
  return {};
}
