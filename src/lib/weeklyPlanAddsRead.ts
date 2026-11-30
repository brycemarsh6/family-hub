import "server-only";

import { db } from "@/lib/db";
import { calendarDateFromUtcMidnight, formatCalendarDate, formatWeekdayShortDate, type CalendarDate } from "./householdDate";
import { feedbackTimeLabel } from "./feedbackTime";
import { toWeeklyPlanSharing } from "./weeklyPlanVocabulary";
import { canReadAdd } from "./weeklyPlanAccess";
import { isPrepAdd } from "./weeklyPlanSchedule";
import { taskDueLabel } from "./weeklyPlanSessionVocabulary";
import { weekStartInstant } from "./weeklyPlanWeek";

// The one reader of what people scheduled from a step (mission 101): events,
// tasks and preps, for the step and the week's plan. Plain data only: no `Date`
// crosses. Every row has passed `canReadAdd`; a row whose event or task is gone
// is left out (`refId` has no foreign key).

export type WeeklyPlanScheduledItem = {
  addId: string;
  kind: "event" | "task";
  refId: string;
  title: string;
  whenLabel: string;
  done: boolean;
  prep: boolean;
  /** The author's name when it is not the viewer (a Together topic), else null. */
  byName: string | null;
  openHref: string;
};

/** "Mon, Nov 30, 2:00 PM", or just "Mon, Nov 30" for an all-day event, in the household zone. */
export function eventWhenLabel(event: { startAt: Date; allDay: boolean }): string {
  if (event.allDay) return formatWeekdayShortDate(calendarDateFromUtcMidnight(event.startAt));
  return feedbackTimeLabel(event.startAt);
}

/** Each topic's scheduled items for the week, oldest first; every topic id is present (empty when none). */
export async function loadWeeklyPlanScheduled(viewerId: string, topicIds: string[], monday: CalendarDate): Promise<Record<string, WeeklyPlanScheduledItem[]>> {
  const result: Record<string, WeeklyPlanScheduledItem[]> = {};
  for (const id of topicIds) result[id] = [];
  if (topicIds.length === 0) return result;

  const [adds, topics] = await Promise.all([
    db.weeklyPlanAdd.findMany({
      where: { topicId: { in: topicIds }, weekStart: weekStartInstant(monday) },
      orderBy: { createdAt: "asc" },
    }),
    db.weeklyPlanTopic.findMany({
      where: { id: { in: topicIds } },
      select: { id: true, sharing: true, people: { select: { userId: true } } },
    }),
  ]);
  const topicById = new Map(topics.map((topic) => [topic.id, { sharing: toWeeklyPlanSharing(topic.sharing), personIds: topic.people.map((person) => person.userId) }]));
  const readable = adds.filter((add) => {
    const topic = topicById.get(add.topicId);
    return topic !== undefined && canReadAdd(topic, add.userId, viewerId);
  });
  if (readable.length === 0) return result;

  const authorIds = [...new Set(readable.map((add) => add.userId).filter((id) => id !== viewerId))];
  const eventIds = readable.filter((add) => add.kind === "event").map((add) => add.refId);
  const taskIds = readable.filter((add) => add.kind === "task").map((add) => add.refId);
  const [authors, events, tasks] = await Promise.all([
    db.user.findMany({ where: { id: { in: authorIds } }, select: { id: true, displayName: true } }),
    db.calendarEvent.findMany({ where: { id: { in: eventIds } }, select: { id: true, title: true, startAt: true, allDay: true } }),
    db.task.findMany({ where: { id: { in: taskIds } }, select: { id: true, title: true, dueDate: true, completedAt: true } }),
  ]);

  for (const add of readable) {
    const byName = add.userId === viewerId ? null : (authors.find((author) => author.id === add.userId)?.displayName ?? null);
    const prep = isPrepAdd(add);
    if (add.kind === "event") {
      const event = events.find((candidate) => candidate.id === add.refId);
      if (!event) continue;
      result[add.topicId].push({ addId: add.id, kind: "event", refId: event.id, title: event.title, whenLabel: eventWhenLabel(event), done: false, prep, byName, openHref: `/calendar/${event.id}/edit` });
    } else if (add.kind === "task") {
      const task = tasks.find((candidate) => candidate.id === add.refId);
      if (!task) continue;
      const due = calendarDateFromUtcMidnight(task.dueDate);
      result[add.topicId].push({ addId: add.id, kind: "task", refId: task.id, title: task.title, whenLabel: taskDueLabel(formatWeekdayShortDate(due)), done: task.completedAt !== null, prep, byName, openHref: `/calendar?date=${formatCalendarDate(due)}` });
    }
  }
  return result;
}
