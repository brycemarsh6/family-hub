// The To-do list's reads (Quick Lists L3): the screen's tasks and roster, and
// the two card counts. Every login sees every task (the Calendar has no
// per-task privacy), so nothing here filters by who is asking beyond `isMine`.
// The grouping rules are src/lib/lists/todoGroups.ts's; this file only fetches.
import "server-only";
import { db } from "./db";
import { getTodoTasks } from "./calendarTaskQuery";
import { HOUSEHOLD_TIME_ZONE } from "./constants";
import { calendarDateInZone, type CalendarDate } from "./householdDate";
import { TODO_DONE_WINDOW_DAYS, groupTodos, recentlyDone, todoCounts } from "./lists/todoGroups";
import type { CalendarPersonView, CalendarTaskView } from "./types";
import type { TodoGroupKey } from "./lists/todoGroups";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type TodoScreen = {
  today: CalendarDate;
  groups: { key: TodoGroupKey; tasks: CalendarTaskView[] }[];
  done: CalendarTaskView[];
  people: CalendarPersonView[];
};

/** Everything `/lists/todo` draws, in one round of reads. */
export async function loadTodoForViewer(viewer: { userId: string }): Promise<TodoScreen> {
  const now = new Date();
  const today = calendarDateInZone(now, HOUSEHOLD_TIME_ZONE);
  const [tasks, roster] = await Promise.all([
    getTodoTasks(new Date(now.getTime() - TODO_DONE_WINDOW_DAYS * MS_PER_DAY), viewer.userId),
    // The Calendar's roster: active people plus anyone on a task, so an avatar resolves after a deactivation.
    db.user.findMany({
      where: { OR: [{ deactivatedAt: null }, { taskPeople: { some: {} } }] },
      select: { id: true, displayName: true, avatarColor: true, deactivatedAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  return {
    today,
    groups: groupTodos(tasks, today),
    done: recentlyDone(tasks, now),
    people: roster.map((person) => ({
      userId: person.id,
      displayName: person.displayName,
      avatarColor: person.avatarColor,
      deactivated: person.deactivatedAt !== null,
    })),
  };
}

/** The Lists home cards' numbers: only the days of open tasks are read. */
export async function loadTodoCounts(): Promise<{ open: number; todayAndOverdue: number }> {
  const rows = await db.task.findMany({
    where: { completedAt: null },
    select: { dueDate: true, deadline: true, completedAt: true },
  });
  return todoCounts(rows, calendarDateInZone(new Date(), HOUSEHOLD_TIME_ZONE));
}
