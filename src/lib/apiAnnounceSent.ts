import "server-only";

import { db } from "@/lib/db";
import { isUniqueViolationError } from "@/lib/prismaErrors";

// The never-twice guard for Winnie's "new API endpoints" announcement (mission
// 104). The cron route claims BEFORE it sends: each row follows the one before
// it (unique followsId), so a second run at the same time fails to claim and
// sends nothing. A failed send releases the claim so tomorrow tries again. A
// row stuck at "sending" counts as sent. No auth: only the CRON_SECRET-protected
// route calls this. The endpoint list is stored as "METHOD /path" lines.

/** How an announcement stands. "sending" is the claim itself. */
export type ApiAnnouncementStatus = "sending" | "accepted";

/** The newest announcement and the endpoint list it carried, or null when none was ever claimed. */
export async function loadLastAnnouncement(): Promise<{ id: string; endpoints: string[] } | null> {
  const row = await db.winnieApiAnnouncement.findFirst({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, endpoints: true },
  });
  if (!row) return null;
  return { id: row.id, endpoints: row.endpoints.split("\n").filter((line) => line !== "") };
}

/** Claims the announcement that follows `followsId`. Returns the new row's id, or null when it was already claimed (a unique clash). */
export async function claimAnnouncement(followsId: string, endpoints: readonly string[], eventId: string): Promise<string | null> {
  try {
    const row = await db.winnieApiAnnouncement.create({
      data: { followsId, endpoints: endpoints.join("\n"), eventId, status: "sending" satisfies ApiAnnouncementStatus },
      select: { id: true },
    });
    return row.id;
  } catch (error) {
    if (isUniqueViolationError(error)) return null;
    throw error;
  }
}

/** Records that Winnie accepted it. */
export async function finishAnnouncement(id: string): Promise<void> {
  await db.winnieApiAnnouncement.update({
    where: { id },
    data: { status: "accepted" satisfies ApiAnnouncementStatus },
  });
}

/** Deletes the claim, so the next daily run tries again with the same list (used when the send failed). */
export async function releaseAnnouncement(id: string): Promise<void> {
  await db.winnieApiAnnouncement.deleteMany({ where: { id } });
}
