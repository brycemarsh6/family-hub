import type { NextRequest } from "next/server";
import { API_UPDATED_EVENT_TYPE, buildApiAnnouncement, diffEndpoints, endpointList } from "@/lib/assistant/apiAnnounce";
import { FIRST_RUN_BASELINE } from "@/lib/assistant/apiAnnounceBaseline";
import { operations } from "@/lib/assistant/openapi";
import { claimAnnouncement, finishAnnouncement, loadLastAnnouncement, releaseAnnouncement } from "@/lib/apiAnnounceSent";
import { buildWinnieEvent } from "@/lib/winnieEvents";
import { sendWinnieEvent } from "@/lib/winnieNotify";
import { isAuthorized } from "@/lib/cronAuth";
import { isOwnerCopy } from "@/lib/copyConfig";

// Tells Winnie when the Assistant API gains or loses endpoints (mission 104).
// Vercel's cron calls this once a day (18:00 UTC, inside Winnie's 9 AM to 9 PM
// window). It compares today's endpoint list with the last one announced and
// sends one event only when they differ. Its own gate is the CRON_SECRET bearer
// check, run before anything else. The answer carries counts and reasons only:
// no endpoint text, URL, key or secret, here or in logs.

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!isOwnerCopy()) return Response.json({ sent: 0, skipped: "not-owner-copy" });

  const current = endpointList(operations);
  const last = await loadLastAnnouncement();
  // Until the first announcement exists, "last announced" is the frozen list from before Rewards.
  const diff = diffEndpoints(last?.endpoints ?? FIRST_RUN_BASELINE, current);
  const message = buildApiAnnouncement(diff);
  if (!message) return Response.json({ sent: 0, skipped: "no-change" });

  const eventId = crypto.randomUUID();
  // The unique claim comes before the send: a second run at the same time stops here.
  const claimId = await claimAnnouncement(last?.id ?? "first-run", current, eventId);
  if (!claimId) return Response.json({ sent: 0, skipped: "already-claimed" });

  let failed = "unreachable";
  try {
    const event = buildWinnieEvent(
      { type: API_UPDATED_EVENT_TYPE, title: message.title, body: message.body },
      new Date(),
      eventId,
    );
    const result = await sendWinnieEvent(event);
    if (result.ok) {
      try {
        await finishAnnouncement(claimId);
      } catch {
        // The row stays "sending" and counts as sent. Only the eventId is logged.
        console.info(`api-announce outcome not recorded eventId=${eventId}`);
      }
      console.info(`api-announce sent added=${diff.added.length} removed=${diff.removed.length} eventId=${eventId}`);
      return Response.json({ sent: 1, added: diff.added.length, removed: diff.removed.length });
    }
    failed = result.reason;
  } catch {
    // Deliberately drops the error text; only the eventId is logged.
  }

  // Not accepted: delete the claim so tomorrow's run tries again with the same list.
  try {
    await releaseAnnouncement(claimId);
  } catch {
    console.info(`api-announce claim not released eventId=${eventId}`);
  }
  console.info(`api-announce failed reason=${failed} eventId=${eventId}`);
  return Response.json({ sent: 0, failed });
}
