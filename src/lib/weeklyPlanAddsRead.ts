import "server-only";

import { db } from "@/lib/db";
import { calendarDateFromUtcMidnight, formatCalendarDate, formatWeekdayShortDate, type CalendarDate } from "./householdDate";
import { canReadAdd } from "./weeklyPlanAccess";
import { loadWeeklyPlanTopicSharing } from "./weeklyPlanRead";
import { eventWhenLabel, isPrepAdd } from "./weeklyPlanSchedule";
import { taskCalendarDay } from "./taskDays";
import { TASK_ANYTIME_LABEL } from "./taskVocabulary";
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

/** Each topic's scheduled items for the week, oldest first; every topic id is present (empty when none). */
export async function loadWeeklyPlanScheduled(viewerId: string, topicIds: string[], monday: CalendarDate): Promise<Record<string, WeeklyPlanScheduledItem[]>> {
  const result: Record<string, WeeklyPlanScheduledItem[]> = {};
  for (const id of topicIds) result[id] = [];
  if (topicIds.length === 0) return result;

  const [adds, topicById] = await Promise.all([
    db.weeklyPlanAdd.findMany({
      where: { topicId: { in: topicIds }, weekStart: weekStartInstant(monday) },
      orderBy: { createdAt: "asc" },
    }),
    loadWeeklyPlanTopicSharing(topicIds),
  ]);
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
    db.task.findMany({ where: { id: { in: taskIds } }, select: { id: true, title: true, dueDate: true, deadline: true, completedAt: true } }),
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
      // Quick Lists L2: a deadline-only task reads "Due {day}" and opens on that day; a no-day task reads "Anytime" and opens Calendar search.
      const placed = taskCalendarDay(task);
      const due = placed ? calendarDateFromUtcMidnight(placed.day) : null;
      const whenLabel = due ? taskDueLabel(formatWeekdayShortDate(due)) : TASK_ANYTIME_LABEL;
      const openHref = due ? `/calendar?date=${formatCalendarDate(due)}` : "/calendar/search";
      result[add.topicId].push({ addId: add.id, kind: "task", refId: task.id, title: task.title, whenLabel, done: task.completedAt !== null, prep, byName, openHref });
    }
  }
  return result;
}
