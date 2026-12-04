// The To-do list's reads (Quick Lists L3): the screen's tasks and roster, and
// the two card counts. Every login sees every task (the Calendar has no
// per-task privacy), so nothing here filters by who is asking beyond `isMine`.
// The grouping rules are src/lib/lists/todoGroups.ts's; this file only fetches.
import "server-only";
import { db } from "./db";
import { getTodoTasks } from "./calendarTaskQuery";
import { HOUSEHOLD_TIME_ZONE } from "./constants";
import { calendarDateInZone, type CalendarDate } from "./householdDate";
import { loadHouseholdPeople, type HouseholdPerson } from "./householdPeople";
import { groupTodos, recentlyDone, todoDoneSince } from "./lists/todoGroups";
import type { TodoCountTask } from "./lists/todoFilter";
import type { CalendarPersonView, CalendarTaskView } from "./types";
import type { TodoGroupKey } from "./lists/todoGroups";

export type TodoScreen = {
  today: CalendarDate;
  groups: { key: TodoGroupKey; tasks: CalendarTaskView[] }[];
  done: CalendarTaskView[];
  people: CalendarPersonView[];
  /** Who the People filter lists: the household (active, no Tablet login), in household order. */
  filterPeople: HouseholdPerson[];
};

/** Everything `/lists/todo` draws, in one round of reads. */
export async function loadTodoForViewer(viewer: { userId: string }): Promise<TodoScreen> {
  const now = new Date();
  const today = calendarDateInZone(now, HOUSEHOLD_TIME_ZONE);
  const [tasks, roster, filterPeople] = await Promise.all([
    getTodoTasks(todoDoneSince(now), viewer.userId),
    // The Calendar's roster: active people plus anyone on a task, so an avatar resolves after a deactivation.
    db.user.findMany({
      where: { OR: [{ deactivatedAt: null }, { taskPeople: { some: {} } }] },
      select: { id: true, displayName: true, avatarColor: true, deactivatedAt: true },
      orderBy: { createdAt: "asc" },
    }),
    loadHouseholdPeople(),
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
    filterPeople,
  };
}

/** What the Lists cards need to count on the client: the open tasks' days and people ids, today, and who the filter lists. */
export type TodoCardsData = {
  viewerId: string;
  today: CalendarDate;
  tasks: TodoCountTask[];
  personIds: string[];
};

/**
 * The Lists home cards' data: only the days and people ids of open tasks are
 * read (no `CalendarTaskView`), so the card can count under the viewer's
 * People filter on the client with the same rule as the page.
 */
export async function loadTodoCounts(viewer: { userId: string }): Promise<TodoCardsData> {
  const [tasks, household] = await Promise.all([
    db.task.findMany({
      where: { completedAt: null },
      select: { dueDate: true, deadline: true, completedAt: true, people: { select: { userId: true } } },
    }),
    loadHouseholdPeople(),
  ]);
  return {
    viewerId: viewer.userId,
    today: calendarDateInZone(new Date(), HOUSEHOLD_TIME_ZONE),
    tasks,
    personIds: household.map((person) => person.id),
  };
}
