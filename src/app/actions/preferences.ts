"use server";

// Per-login settings: the dashboard widget layout, the menu style, the start
// page, the text size, the "Show streaks" switch and the "Celebrations" switch,
// plus three wall-tablet ones (its start page, its Celebrations switch and its
// dashboard layout). Any signed-in
// ACCOUNT may save its own dashboard layout; a device-mode session (the wall
// tablet) is refused there. The wall tablet saves its own layout instead, with
// saveTabletLayout, to its own table (one shared row for everyone), never to a
// person's phone layout. The menu style and the text size are different: devices
// may save them too, since the wall tablet has its own Settings rows. Every row is keyed by the session's
// userId or a fixed key (the tablet layout's Everyone row), never by anything
// the caller sends. The tablet's layout save can also ask for the parent PIN
// (mission 113), checked by passPinGate before anything is written.

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getVerifiedUser } from "@/lib/dal";
import {
  parseDashboardLayout,
  serializeDashboardLayout,
} from "@/lib/dashboardLayout";
import { layoutForViewer, TABLET_EVERYONE_LAYOUT_KEY } from "@/lib/dashboardPicks";
import { MANAGER_ROLES } from "@/lib/constants";
import { passPinGate, type PinRefusal } from "@/lib/parentPinGate";
import { loadPinStatus } from "@/lib/rewardSettingsRead";
import { CELEBRATIONS_WORDS } from "@/lib/rewardVocabulary";
import { NAV_MODES } from "@/lib/navMode";
import { isStartPage, START_PAGE_WORDS } from "@/lib/startPage";
import { tabletCustomizeGate } from "@/lib/tabletGates";
import { tabletMayChangeWallTablet, tabletMayCustomizeDashboard } from "@/lib/tabletRules";
import { loadTabletPermissions } from "@/lib/tabletSettingsRead";
import { TEXT_SIZES } from "@/lib/textSize";

export type PreferencesResult = { error?: string };

/**
 * Save the signed-in person's dashboard layout. The input is a claim from a
 * public POST endpoint, so it is run through parseDashboardLayout (which never
 * throws and repairs anything odd) and the cleaned layout is what gets stored.
 */
export async function saveDashboardLayout(
  input: unknown,
): Promise<PreferencesResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };
  if (user.isDevice) {
    return { error: "A shared device can't customize the dashboard." };
  }

  const dashboardLayout = serializeDashboardLayout(parseDashboardLayout(input));

  try {
    await db.userPreferences.upsert({
      where: { userId: user.userId },
      create: { userId: user.userId, dashboardLayout },
      update: { dashboardLayout },
    });
  } catch (err) {
    console.error("saveDashboardLayout failed", err);
    return { error: "Couldn't save your dashboard. Try again." };
  }

  revalidatePath("/");
  return {};
}

/**
 * Save the wall tablet's dashboard layout (mission 112). Only the device may;
 * it goes to the tablet's own table, never to a person's UserPreferences. The
 * input is a claim from a public POST endpoint, so it is parsed, then
 * Habits and Chores are dropped (the tablet has no habits of its own), and
 * the cleaned layout is what gets stored. Mission 113 adds a PIN step: the
 * tablet rule first, then tabletCustomizeGate and passPinGate, and only then
 * the parse and the write.
 */
export async function saveTabletLayout(
  input: unknown,
  pin?: unknown,
): Promise<PreferencesResult | PinRefusal> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };
  if (!tabletMayCustomizeDashboard(user.role)) {
    return { error: "Only the wall tablet can change its dashboard." };
  }

  // The optional parent PIN (mission 113): when the tablet's switch is on, the
  // tablet sends the PIN with every save and it is checked here.
  try {
    const gate = tabletCustomizeGate(user.role, {
      ...(await loadTabletPermissions()),
      pinSet: (await loadPinStatus()).pinSet,
    });
    const refusal = await passPinGate(gate, pin, "Only the wall tablet can change its dashboard.");
    if (refusal) return refusal;
  } catch {
    console.error("saveTabletLayout PIN step failed");
    return { error: "Couldn't save the tablet's dashboard. Try again." };
  }

  const layout = serializeDashboardLayout(
    layoutForViewer(parseDashboardLayout(input), true),
  );

  try {
    await db.tabletDashboardLayout.upsert({
      where: { viewKey: TABLET_EVERYONE_LAYOUT_KEY },
      create: { viewKey: TABLET_EVERYONE_LAYOUT_KEY, layout },
      update: { layout },
    });
  } catch (err) {
    console.error("saveTabletLayout failed", err);
    return { error: "Couldn't save the tablet's dashboard. Try again." };
  }

  revalidatePath("/");
  return {};
}

/**
 * Save the signed-in login's "Menu style". Devices may save their own (the
 * wall tablet picks its own). The value must be exactly one of NAV_MODES: an
 * unknown value is an error, not a silent default.
 */
export async function saveNavMode(input: unknown): Promise<PreferencesResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };

  const navMode = NAV_MODES.find((mode) => mode === input);
  if (!navMode) return { error: "That isn't a menu style." };

  try {
    await db.userPreferences.upsert({
      where: { userId: user.userId },
      create: { userId: user.userId, navMode },
      update: { navMode },
    });
  } catch (err) {
    console.error("saveNavMode failed", err);
    return { error: "Couldn't save your menu style. Try again." };
  }

  revalidatePath("/", "layout");
  return {};
}

/**
 * Save the signed-in login's "Open Marshee on". Devices may save their own.
 * The value must be exactly one of START_PAGE_OPTIONS' hrefs: an unknown value
 * is an error, not a silent default.
 */
export async function saveStartPage(input: unknown): Promise<PreferencesResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };

  if (!isStartPage(input)) return { error: START_PAGE_WORDS.notAPage };
  const startPage = input;

  try {
    await db.userPreferences.upsert({
      where: { userId: user.userId },
      create: { userId: user.userId, startPage },
      update: { startPage },
    });
  } catch (err) {
    console.error("saveStartPage failed", err);
    return { error: START_PAGE_WORDS.saveError };
  }

  revalidatePath("/", "layout");
  return {};
}

/**
 * Save the wall tablet's start page: written on every active device login.
 * Allowed for a device login (the tablet itself) or a parent or admin. The
 * value must be exactly one of START_PAGE_OPTIONS' hrefs.
 */
export async function saveTabletStartPage(input: unknown): Promise<PreferencesResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };
  if (!MANAGER_ROLES.includes(user.role) && !tabletMayChangeWallTablet(user.role)) {
    return { error: START_PAGE_WORDS.notAllowed };
  }

  if (!isStartPage(input)) return { error: START_PAGE_WORDS.notAPage };
  const startPage = input;

  try {
    const devices = await db.user.findMany({
      where: { role: "device", deactivatedAt: null },
      select: { id: true },
    });
    await db.$transaction(
      devices.map((device) =>
        db.userPreferences.upsert({
          where: { userId: device.id },
          create: { userId: device.id, startPage },
          update: { startPage },
        }),
      ),
    );
  } catch (err) {
    console.error("saveTabletStartPage failed", err);
    return { error: START_PAGE_WORDS.saveError };
  }

  revalidatePath("/", "layout");
  return {};
}

/**
 * Save the signed-in login's "Text size". Devices may save their own (the wall
 * tablet is the reason this setting exists). The value must be exactly one of
 * TEXT_SIZES: an unknown value is an error, not a silent default.
 */
export async function saveTextSize(input: unknown): Promise<PreferencesResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };

  const textSize = TEXT_SIZES.find((size) => size === input);
  if (!textSize) return { error: "That isn't a text size." };

  try {
    await db.userPreferences.upsert({
      where: { userId: user.userId },
      create: { userId: user.userId, textSize },
      update: { textSize },
    });
  } catch (err) {
    console.error("saveTextSize failed", err);
    return { error: "Couldn't save your text size. Try again." };
  }

  revalidatePath("/", "layout");
  return {};
}

/**
 * Save the signed-in person's "Show streaks" switch. Like the dashboard
 * layout, a device-mode session is refused: the wall tablet is not a person
 * and its Settings page doesn't show the switch. Anything but a real boolean
 * is an error, not a silent default.
 */
export async function saveShowStreaks(input: unknown): Promise<PreferencesResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };
  if (user.isDevice) {
    return { error: "A shared device can't change streak settings." };
  }
  if (typeof input !== "boolean") return { error: "That isn't a valid choice." };

  try {
    await db.userPreferences.upsert({
      where: { userId: user.userId },
      create: { userId: user.userId, showStreaks: input },
      update: { showStreaks: input },
    });
  } catch (err) {
    console.error("saveShowStreaks failed", err);
    return { error: "Couldn't save your streak setting. Try again." };
  }

  revalidatePath("/", "layout");
  return {};
}

/**
 * Save the signed-in person's "Celebrations" switch (flying stars and the
 * all-done confetti). A device-mode session is refused here: the wall tablet
 * has its own switch (saveTabletCelebrations). Anything but a real boolean
 * is an error, not a silent default.
 */
export async function saveCelebrations(input: unknown): Promise<PreferencesResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };
  if (user.isDevice) {
    return { error: CELEBRATIONS_WORDS.deviceRefused };
  }
  if (typeof input !== "boolean") return { error: "That isn't a valid choice." };

  try {
    await db.userPreferences.upsert({
      where: { userId: user.userId },
      create: { userId: user.userId, celebrations: input },
      update: { celebrations: input },
    });
  } catch (err) {
    console.error("saveCelebrations failed", err);
    return { error: CELEBRATIONS_WORDS.saveError };
  }

  revalidatePath("/", "layout");
  return {};
}

/**
 * Save the wall tablet's "Celebrations" switch: written on every active
 * device login. Allowed for a device login (the tablet itself) or a parent or
 * admin, the same gate as saveTabletStartPage. Only a real boolean is saved.
 */
export async function saveTabletCelebrations(input: unknown): Promise<PreferencesResult> {
  const user = await getVerifiedUser();
  if (!user) return { error: "Not signed in." };
  if (!MANAGER_ROLES.includes(user.role) && !tabletMayChangeWallTablet(user.role)) {
    return { error: CELEBRATIONS_WORDS.notAllowed };
  }
  if (typeof input !== "boolean") return { error: "That isn't a valid choice." };
  const celebrations = input;

  try {
    const devices = await db.user.findMany({
      where: { role: "device", deactivatedAt: null },
      select: { id: true },
    });
    await db.$transaction(
      devices.map((device) =>
        db.userPreferences.upsert({
          where: { userId: device.id },
          create: { userId: device.id, celebrations },
          update: { celebrations },
        }),
      ),
    );
  } catch (err) {
    console.error("saveTabletCelebrations failed", err);
    return { error: CELEBRATIONS_WORDS.saveError };
  }

  revalidatePath("/", "layout");
  return {};
}
