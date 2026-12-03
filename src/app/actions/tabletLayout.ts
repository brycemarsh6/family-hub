"use server";

// The wall tablet's dashboard layout save (mission 112, moved out of
// preferences.ts in mission 114). Only the device may; it goes to the tablet's
// own table, never to a person's UserPreferences. Which row is written is
// decided here, on the server, from the tablet lens cookie: the client never
// says whose row to write. The client does say which view it was editing, and
// the save is refused when that is not the view the server holds now.

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getVerifiedUser } from "@/lib/dal";
import { parseDashboardLayout, serializeDashboardLayout } from "@/lib/dashboardLayout";
import { layoutForViewer, tabletViewKey } from "@/lib/dashboardPicks";
import { passPinGate, type PinRefusal } from "@/lib/parentPinGate";
import { loadPinStatus } from "@/lib/rewardSettingsRead";
import { TABLET_FACES_WORDS } from "@/lib/tabletFaces";
import { tabletCustomizeGate } from "@/lib/tabletGates";
import { readTabletLens } from "@/lib/tabletLensRead";
import { tabletMayCustomizeDashboard } from "@/lib/tabletRules";
import { loadTabletPermissions } from "@/lib/tabletSettingsRead";

export type TabletLayoutResult = { error?: string; staleView?: true };

/**
 * Save the wall tablet's dashboard layout. The input is a claim from a public
 * POST endpoint, so it is parsed, cut down for the view (Everyone drops Habits
 * and Chores, a face keeps them) and the cleaned layout is what gets stored.
 * Order: the tablet rule, then tabletCustomizeGate and passPinGate (mission
 * 113), and only then the lens read, the view check, the parse and the write.
 * `viewId` is the lens id the page rendered (null for Everyone); a layout
 * edited under one view must never land in another view's row.
 */
export async function saveTabletLayout(
  input: unknown,
  pin?: unknown,
  viewId?: unknown,
): Promise<TabletLayoutResult | PinRefusal> {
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

  // Whose row: the lens the server reads (null is Everyone), never the input.
  const lens = await readTabletLens(user);
  if ((viewId ?? null) !== (lens?.id ?? null)) {
    return { error: TABLET_FACES_WORDS.staleViewSave, staleView: true };
  }
  const key = tabletViewKey(lens?.id ?? null);
  const layout = serializeDashboardLayout(
    layoutForViewer(parseDashboardLayout(input), lens ? "person" : "everyone"),
  );

  try {
    await db.tabletDashboardLayout.upsert({
      where: { viewKey: key.viewKey },
      create: { ...key, layout },
      update: { layout },
    });
  } catch (err) {
    console.error("saveTabletLayout failed", err);
    return { error: "Couldn't save the tablet's dashboard. Try again." };
  }

  revalidatePath("/");
  return {};
}
