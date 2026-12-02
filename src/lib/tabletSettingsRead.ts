import "server-only";

import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

// The only place the TabletSettings table is read (mission 113). No login
// check: callers check who is asking. A missing row reads as the defaults.

/** What the wall tablet's permissions are. A missing row is "no PIN asked for Customize". */
export async function loadTabletPermissions(client: Prisma.TransactionClient = db): Promise<{ customizeNeedsPin: boolean }> {
  const row = await client.tabletSettings.findUnique({ where: { id: "household" }, select: { customizeNeedsPin: true } });
  return { customizeNeedsPin: row?.customizeNeedsPin ?? false };
}

/** The people who get no face on the tablet (mission 114). A missing row is nobody hidden, so new people start with a face. */
export async function loadTabletFaces(client: Prisma.TransactionClient = db): Promise<{ hiddenFaceIds: string[] }> {
  const row = await client.tabletSettings.findUnique({ where: { id: "household" }, select: { hiddenFaceIds: true } });
  return { hiddenFaceIds: row?.hiddenFaceIds ?? [] };
}
