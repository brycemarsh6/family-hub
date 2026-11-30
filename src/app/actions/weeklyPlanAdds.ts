"use server";

// The Server Action behind "Add to this week" (mission 101). The event or task
// itself is made by `createCalendarEvent` / `createTask` (so a ticked Google
// calendar gets its copy); this records that it belongs to this topic and week,
// so the step and the week's plan can list it. No `revalidatePath`: the pages
// are `force-dynamic` and the sheet refreshes the router itself.

import { db } from "@/lib/db";
import { householdToday } from "@/lib/assistant/today";
import { canRecordAdd, TOPIC_INVALID } from "@/lib/weeklyPlanAccess";
import { weeklyPlanGuard } from "@/lib/weeklyPlanGuard";
import { loadWeeklyPlanTopicAccess } from "@/lib/weeklyPlanRead";
import { parseAddKind } from "@/lib/weeklyPlanSchedule";
import { parseSessionWeek, weekStartInstant } from "@/lib/weeklyPlanWeek";
import { TOPIC_GONE, recordWeeklyPlanAdd } from "@/lib/weeklyPlanWrites";

const WEEK_REFUSED = "That week can't be changed here.";
const ADD_NOT_ALLOWED = "You can't add to that topic.";
const ADD_ITEM_INVALID = "That item couldn't be found. Try again.";

function field(raw: unknown, name: string): unknown {
  return typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>)[name] : undefined;
}

/** Remember an event or task the viewer just made from a step, on this topic and week. */
export async function recordWeeklyPlanScheduled(raw: { topicId: string; week: string; kind: string; refId: string }): Promise<{ error?: string }> {
  const allowed = await weeklyPlanGuard();
  if ("error" in allowed) return { error: allowed.error };

  const week = parseSessionWeek(field(raw, "week"), householdToday(new Date())!);
  if (!week) return { error: WEEK_REFUSED };
  const kind = parseAddKind(field(raw, "kind"));
  const topicId = field(raw, "topicId");
  const refId = field(raw, "refId");
  if (!kind || typeof topicId !== "string" || typeof refId !== "string") return { error: TOPIC_INVALID };

  const topic = await loadWeeklyPlanTopicAccess(topicId);
  if (!topic) return { error: TOPIC_GONE };
  const userId = allowed.user.userId;
  if (!canRecordAdd(topic, userId)) return { error: ADD_NOT_ALLOWED };

  const made =
    kind === "event"
      ? await db.calendarEvent.findUnique({ where: { id: refId }, select: { createdById: true } })
      : await db.task.findUnique({ where: { id: refId }, select: { createdById: true } });
  if (!made || made.createdById !== userId) return { error: ADD_ITEM_INVALID };

  const result = await recordWeeklyPlanAdd({ topicId, weekStart: weekStartInstant(week), userId, kind, refId });
  if ("error" in result) return { error: result.error };
  return {};
}
