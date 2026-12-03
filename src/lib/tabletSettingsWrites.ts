import "server-only";

import { db } from "@/lib/db";

// The one write to the TabletSettings table (mission 113), with NO auth check
// of its own: the action in actions/tabletSettings.ts carries the login, the
// role and the PIN. The first save creates the "household" row.

export async function writeCustomizeNeedsPin(on: boolean, userId: string): Promise<void> {
  await db.tabletSettings.upsert({
    where: { id: "household" },
    create: { id: "household", customizeNeedsPin: on, updatedById: userId },
    update: { customizeNeedsPin: on, updatedById: userId },
  });
}

/** Which people get no face on the tablet (mission 114). Same row, same upsert. */
export async function writeHiddenFaces(ids: string[], userId: string): Promise<void> {
  await db.tabletSettings.upsert({
    where: { id: "household" },
    create: { id: "household", hiddenFaceIds: ids, updatedById: userId },
    update: { hiddenFaceIds: ids, updatedById: userId },
  });
}
