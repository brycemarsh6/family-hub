import "server-only";

import { db } from "@/lib/db";
import type { VerifiedUser } from "@/lib/dal";
import { tabletViewKey } from "@/lib/dashboardPicks";
import type { LensPerson } from "@/lib/tabletLens";
import type { Gate } from "@/lib/rewardGates";
import { loadPinStatus } from "@/lib/rewardSettingsRead";
import { tabletCustomizeGate } from "@/lib/tabletGates";
import { loadTabletPermissions } from "@/lib/tabletSettingsRead";

// The one read of the stored dashboard layout text (split out of the dashboard
// page, mission 114). Whatever comes back is a claim: the page parses it.

/**
 * The layout text this view shows, or null when none is stored.
 * - A person on a phone: their own `UserPreferences.dashboardLayout`.
 * - The Tablet with no face: the shared Everyone row.
 * - The Tablet under a face: that person's own tablet row; until they have
 *   saved one, a read-only copy of their phone layout (never written back).
 * Which row to read is a data choice by identity (the login is the Tablet, or a
 * face is chosen), not a permission test: the Tablet may not write a phone layout.
 */
export async function loadDashboardLayoutText(user: VerifiedUser, lens: LensPerson | null): Promise<string | null | undefined> {
  if (lens) {
    const own = await db.tabletDashboardLayout.findUnique({
      where: { viewKey: tabletViewKey(lens.id).viewKey },
      select: { layout: true },
    });
    if (own) return own.layout;
    return (await db.userPreferences.findUnique({ where: { userId: lens.id }, select: { dashboardLayout: true } }))?.dashboardLayout;
  }
  if (user.isDevice) {
    return (await db.tabletDashboardLayout.findUnique({ where: { viewKey: tabletViewKey(null).viewKey }, select: { layout: true } }))?.layout;
  }
  return (await db.userPreferences.findUnique({ where: { userId: user.userId }, select: { dashboardLayout: true } }))?.dashboardLayout;
}

/**
 * Whether Customize asks for the parent PIN first (mission 113): only the
 * Tablet ever does, so every other login reads nothing and gets undefined
 * (the list's "open"). This picks what to load, not who may do what: that is
 * `tabletCustomizeGate`, and the save checks again on the server.
 */
export async function loadCustomizeGate(user: VerifiedUser): Promise<Gate | undefined> {
  if (!user.isDevice) return undefined;
  const [permissions, pinStatus] = await Promise.all([loadTabletPermissions(), loadPinStatus()]);
  return tabletCustomizeGate(user.role, { customizeNeedsPin: permissions.customizeNeedsPin, pinSet: pinStatus.pinSet });
}
