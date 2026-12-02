import "server-only";

import { db } from "@/lib/db";
import type { VerifiedUser } from "@/lib/dal";
import { tabletViewKey } from "@/lib/dashboardPicks";
import type { LensPerson } from "@/lib/tabletLens";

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
