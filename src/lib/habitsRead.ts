import "server-only";

import { db } from "@/lib/db";
import { AVATAR_COLORS } from "@/lib/constants";
import {
  addCalendarDays,
  calendarDateFromUtcMidnight,
  startOfTrackingWeek,
  utcMidnightInstant,
  type CalendarDate,
} from "./householdDate";
import { buildChoreChart, choreCacheFromRow, orderVacations, overrideWindowStart, type ChoreChartData, type VacationItem } from "./choreChart";
import { canEditChart, canEditHabit } from "./habits/access";
import { isPrivateGoal } from "./goals";
import { toGoalVisibility } from "./goalVocabulary";
import { CARRY_LOOKBACK_DAYS, carriedFrom as carriedDay, carrySince, habitStartDay } from "./habits/carryOver";
import { logDayFromRow, specFromRow, timeEntryFromRow, vacationFromRow } from "./habits/habitRows";
import type { HabitAccess, HabitActor, HabitLogDay, ScheduleSpec, TimeEntry, Vacation } from "./habits/types";
import { keepOwnPicks } from "./dashboardPicks";
import { choresTileRows, habitStyleRows, habitsTileRows, pickableHabits, plannedTodayRows, type TileRows } from "./habitsDashboard";
import { hoursSpecOf, type PlanHours } from "./habitsHours";
import type { TodayPrompt } from "./habitsPrompts";
import { buildManageLists, buildTodayPage, managerItem, todayLogsFrom, type HabitManagerItem, type HabitRowView, type TodayNudge, type TodayPage } from "./habitsToday";
import { loadHouseholdPeople, type HouseholdPerson } from "./householdPeople";
import { toHabitKind, toHabitSharing, type HabitKind, type HabitSharing } from "./habitVocabulary";
import { toHabitTrack, toTimeUnit, type HabitTrack, type TimeUnit } from "./habitHoursVocabulary";

// The reader for habit rows, so pages never query the habit tables directly.
// It holds the Plans & Goals, Today, Manage, roster and tap loaders; a new reader goes
// in a sibling file when its code passes 350 lines, and docs/structure/habits.md names the new reader. No auth: the caller (a page or action) has already
// checked the session and decides what the viewer may see via `access.ts`.

/** Everything the Plans & Goals views need to know about one habit. */
export type HabitForPlan = {
  id: string;
  title: string;
  sharing: string;
  isPrivate: boolean;
  /** "habit" or "chore". */
  kind: HabitKind;
  carryOver: boolean;
  archivedAt: Date | null;
  /** The household day the habit was made (decision 85: its first week's target). */
  startDay: CalendarDate;
  /** The engine's reading of the schedule; null if the stored row cannot be scheduled. */
  spec: ScheduleSpec | null;
  /** The stored schedule columns, for forms. `anchorWeek` is already a calendar day. */
  schedule: { schedule: string; weekdays: string | null; times: number | null; anchorWeek: CalendarDate | null };
  track: HabitTrack;
  participantIds: string[];
  /** Each participant's cached streak (`streakAsOf` as a calendar day, null if never computed). */
  participants: { userId: string; currentStreak: number; bestStreak: number; streakAsOf: CalendarDate | null }[];
  /** Checks on or after `from`, from every participant (each tagged with its `userId`). */
  logs: HabitLogDay[];
  /** An hours habit's goal and everyone's entries on or after `from`; null for a checks habit. */
  hours: PlanHours | null;
};

/**
 * Loads the given habits and their checks since `from` (inclusive) in three
 * queries however many habits there are. Habits that do not exist are simply
 * absent from the map. An hours habit carries everyone's entries; the plan
 * views pick the one person `habitCheckTarget` names.
 */
export async function loadHabitsForPlan(
  habitIds: readonly string[],
  from: CalendarDate,
): Promise<Map<string, HabitForPlan>> {
  const result = new Map<string, HabitForPlan>();
  const ids = [...new Set(habitIds)];
  if (ids.length === 0) return result;
  const [habits, logs, timeRows] = await Promise.all([
    db.habit.findMany({
      where: { id: { in: ids } },
      include: {
        participants: {
          orderBy: { joinedAt: "asc" },
          select: { userId: true, currentStreak: true, bestStreak: true, streakAsOf: true },
        },
      },
    }),
    db.habitLog.findMany({
      where: { habitId: { in: ids }, day: { gte: utcMidnightInstant(from) } },
      select: { habitId: true, userId: true, day: true, status: true },
    }),
    db.habitTimeEntry.findMany({
      where: { habitId: { in: ids }, habit: { track: "hours" }, day: { gte: utcMidnightInstant(from) } },
      select: { habitId: true, userId: true, day: true, minutes: true },
    }),
  ]);
  const logsByHabit = new Map<string, HabitLogDay[]>();
  for (const row of logs) {
    const list = logsByHabit.get(row.habitId) ?? [];
    list.push(logDayFromRow(row));
    logsByHabit.set(row.habitId, list);
  }
  for (const habit of habits) {
    const hoursSpec = hoursSpecOf(habit);
    result.set(habit.id, {
      id: habit.id,
      title: habit.title,
      sharing: habit.sharing,
      isPrivate: habit.isPrivate,
      kind: toHabitKind(habit.kind),
      carryOver: habit.carryOver,
      archivedAt: habit.archivedAt,
      startDay: habitStartDay(habit.createdAt),
      spec: specFromRow(habit),
      schedule: {
        schedule: habit.schedule,
        weekdays: habit.weekdays,
        times: habit.times,
        anchorWeek: habit.anchorWeek ? calendarDateFromUtcMidnight(habit.anchorWeek) : null,
      },
      track: toHabitTrack(habit.track),
      participantIds: habit.participants.map((p) => p.userId),
      participants: habit.participants.map((p) => ({
        userId: p.userId,
        currentStreak: p.currentStreak,
        bestStreak: p.bestStreak,
        streakAsOf: p.streakAsOf ? calendarDateFromUtcMidnight(p.streakAsOf) : null,
      })),
      logs: logsByHabit.get(habit.id) ?? [],
      hours: hoursSpec ? { targetMinutes: hoursSpec.targetMinutes, paceDays: hoursSpec.paceDays, timeUnit: hoursSpec.timeUnit, forUserId: null, entries: timeRows.filter((row) => row.habitId === habit.id).map(timeEntryFromRow) } : null,
    });
  }
  return result;
}

export type { HabitMemberView, HabitRowView, HabitManagerItem, TodayNudge, TodayPage } from "./habitsToday";
export type { TodayPrompt } from "./habitsPrompts";

/**
 * The Today page and the manager: first the habits the viewer takes part in
 * (with participants, names and cached streaks), then in one round their
 * checks from fourteen days back (or the first of the month when that is
 * earlier so a monthly count is whole), those people's vacations and the
 * viewer's unseen nudges for today. The rules live in `habitsToday.ts`. No
 * auth: the page has already resolved the viewer. The viewer's chore streak
 * cache is read first, because the this-week changes fetched must reach back
 * to the day it was last counted (`overrideWindowStart`).
 */
export async function loadTodayPage(viewer: HabitActor, today: CalendarDate): Promise<TodayPage> {
  const prefsRow = await db.userPreferences.findUnique({ where: { userId: viewer.userId }, select: { choreStreakCurrent: true, choreStreakBest: true, choreStreakAsOf: true } });
  const choreCache = choreCacheFromRow(prefsRow);
  const habits = await db.habit.findMany({
    where: { participants: { some: { userId: viewer.userId } } },
    include: {
      // Today, last week's shout-out and the streak's aging all read these.
      weekOverrides: { where: { weekStart: { gte: utcMidnightInstant(overrideWindowStart(today, [choreCache.asOf])) } } },
      participants: {
        orderBy: { joinedAt: "asc" },
        select: {
          userId: true,
          sortOrder: true,
          joinedAt: true,
          currentStreak: true,
          bestStreak: true,
          streakAsOf: true,
          user: { select: { displayName: true, avatarColor: true, deactivatedAt: true } },
        },
      },
    },
  });
  const liveIds = habits.filter((habit) => !habit.archivedAt).map((habit) => habit.id);
  const peopleIds = [...new Set(habits.flatMap((habit) => habit.participants.map((p) => p.userId)))];
  const [logRows, vacationRows, nudgeRows, plannedRows, timeRows] = await Promise.all([
    liveIds.length === 0
      ? []
      : db.habitLog.findMany({
          where: { habitId: { in: liveIds }, day: { gte: utcMidnightInstant(todayLogsFrom(today)), lte: utcMidnightInstant(today) } },
          select: { habitId: true, userId: true, day: true, status: true },
        }),
    db.vacationPeriod.findMany({ where: { userId: { in: peopleIds } }, select: { userId: true, startDay: true, endDay: true } }),
    db.nudge.findMany({
      where: { toUserId: viewer.userId, day: utcMidnightInstant(today), seenAt: null, habit: { archivedAt: null } },
      orderBy: { createdAt: "asc" },
      select: { id: true, fromUser: { select: { displayName: true } }, habit: { select: { title: true } } },
    }),
    // The viewer's own planned days from today on: all the prompt and the planned-today row need (decisions 143, 145).
    liveIds.length === 0
      ? []
      : db.habitPlannedDay.findMany({
          where: { userId: viewer.userId, habitId: { in: liveIds }, day: { gte: utcMidnightInstant(today) } },
          select: { habitId: true, day: true },
        }),
    // Everyone's hours entries since last week's Monday (this week's bar, last week's total for the log sheet) on the viewer's live hours habits.
    liveIds.length === 0
      ? []
      : db.habitTimeEntry.findMany({
          where: { habitId: { in: liveIds }, habit: { track: "hours" }, day: { gte: utcMidnightInstant(addCalendarDays(startOfTrackingWeek(today), -7)), lte: utcMidnightInstant(today) } },
          select: { habitId: true, userId: true, day: true, minutes: true },
        }),
  ]);
  const timeByHabit = new Map<string, TimeEntry[]>();
  for (const row of timeRows) timeByHabit.set(row.habitId, [...(timeByHabit.get(row.habitId) ?? []), timeEntryFromRow(row)]);
  const plannedByHabit = new Map<string, CalendarDate[]>();
  for (const row of plannedRows) plannedByHabit.set(row.habitId, [...(plannedByHabit.get(row.habitId) ?? []), calendarDateFromUtcMidnight(row.day)]);
  const vacationsByUser = new Map<string, Vacation[]>();
  for (const row of vacationRows) vacationsByUser.set(row.userId, [...(vacationsByUser.get(row.userId) ?? []), vacationFromRow(row)]);
  const logsByHabit = new Map<string, HabitLogDay[]>();
  for (const row of logRows) {
    const list = logsByHabit.get(row.habitId) ?? [];
    list.push(logDayFromRow(row));
    logsByHabit.set(row.habitId, list);
  }
  const nudges = nudgeRows.map((row) => ({ id: row.id, fromName: row.fromUser.displayName, habitTitle: row.habit.title }));
  return buildTodayPage(viewer, habits, logsByHabit, today, vacationsByUser, nudges, choreCache, plannedByHabit, timeByHabit);
}

/**
 * Manage's two lists for `subjectId` (the viewer or, for a parent, someone
 * else): one query for the habits the subject takes part in, no checks, nudges
 * or vacations. The viewer's `canSeeHabit` decides which show
 * (`buildManageLists`). No auth: the page has already checked `canOpenManageOf`.
 */
export async function loadManageLists(viewer: HabitActor, subjectId: string): Promise<Pick<TodayPage, "manage" | "archived">> {
  const habits = await db.habit.findMany({
    where: { participants: { some: { userId: subjectId } } },
    include: {
      participants: {
        orderBy: { joinedAt: "asc" },
        select: { userId: true, sortOrder: true, joinedAt: true, user: { select: { displayName: true, avatarColor: true, deactivatedAt: true } } },
      },
    },
  });
  return buildManageLists(viewer, subjectId, habits);
}

/** What the dashboard shows from Habits & Chores: the two tiles, the cards above them and the habits the picker lists. */
export type DashboardHabits = {
  /** The viewer's full Today rows; each Habits widget applies its own picks to them (`habitsTileFor`). */
  rows: HabitRowView[];
  chores: TileRows<HabitRowView>;
  /** The viewer's full Today chore rows, for the same reason. */
  choresToday: HabitRowView[];
  choreStreak: number;
  nudges: TodayNudge[];
  shoutOut: boolean;
  /** The viewer's habits planned for today, for the "Planned today" card (decision 145); the Habits tile leaves them out. */
  plannedToday: HabitRowView[];
  /** The "Pick a day" cards (decisions 39, 142). */
  prompts: TodayPrompt[];
  /** The habits the picker lists (kind habit, not archived, private ones the viewer takes part in), in Manage order. */
  pickable: { id: string; title: string; icon: string | null; picture: string | null }[];
};

/**
 * The dashboard's habit data, built on the Today loader so it reads exactly
 * what Today reads (private habits already follow `canSeeHabit` there). It is
 * read once however many Habits widgets there are: picks belong to each
 * widget, so `habitsTileFor` applies them afterwards.
 */
export async function loadDashboardHabits(viewer: HabitActor, today: CalendarDate): Promise<DashboardHabits> {
  const page = await loadTodayPage(viewer, today);
  const pickable = pickableHabits(page.manage).map((item) => ({ id: item.id, title: item.title, icon: item.icon, picture: item.picture }));
  return {
    rows: page.rows,
    chores: choresTileRows(page.rows),
    choresToday: page.rows.filter((row) => row.kind === "chore"),
    choreStreak: page.choreStreak,
    nudges: page.nudges,
    shoutOut: page.shoutOut,
    plannedToday: plannedTodayRows(page.rows),
    prompts: page.prompts,
    pickable,
  };
}

/**
 * One Habits widget's tile data from the shared load. `picks` is that widget's
 * claim: ids that are not among the viewer's pickable habits are dropped
 * (decision 137), so a stale or foreign id never reaches a tile. `todayRows`
 * is the viewer's full Today rows for the tile's ids (the picks, or every
 * habit), so a kept row stays current (decision 147).
 */
export function habitsTileFor(
  data: Pick<DashboardHabits, "rows" | "pickable">,
  picks: string[],
): { tile: TileRows<HabitRowView>; todayRows: HabitRowView[]; own: string[]; styleRows: HabitRowView[] } {
  const own = keepOwnPicks(picks, data.pickable.map((item) => item.id));
  return {
    tile: habitsTileRows(data.rows, own),
    todayRows: data.rows.filter((row) => row.kind === "habit" && (own.length === 0 || own.includes(row.id))),
    own,
    styleRows: habitStyleRows(data.rows, own),
  };
}

/**
 * The chore chart for `personId` as plain data (days as "YYYY-MM-DD"), or null
 * unless the viewer may edit that chart (`canEditChart`, decision 118) and the
 * person is a household person. The checks come before any query. Queries: the
 * household people and their avatar colors, then the person's live chores with
 * this week's changes.
 */
export async function loadChoreChart(viewer: HabitActor, personId: string, today: CalendarDate): Promise<ChoreChartData | null> {
  if (!canEditChart(viewer, personId)) return null;
  const [household, habits] = await Promise.all([
    loadHouseholdPeople(),
    db.habit.findMany({
      where: { kind: "chore", archivedAt: null, participants: { some: { userId: personId } } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: {
        weekOverrides: { where: { weekStart: utcMidnightInstant(startOfTrackingWeek(today)) } },
        participants: { select: { userId: true, joinedAt: true } },
      },
    }),
  ]);
  const colors = await db.user.findMany({ where: { id: { in: household.map((person) => person.id) } }, select: { id: true, avatarColor: true } });
  const colorOf = new Map(colors.map((row) => [row.id, row.avatarColor]));
  const people = household.map((person) => ({ ...person, avatarColor: colorOf.get(person.id) ?? AVATAR_COLORS[0].name }));
  return buildChoreChart(viewer, personId, people, habits, today);
}

/** The person's own vacations for Settings, in decision 123's order (current, upcoming, past newest first). */
export async function loadVacations(userId: string, today: CalendarDate): Promise<VacationItem[]> {
  const rows = await db.vacationPeriod.findMany({ where: { userId }, select: { id: true, startDay: true, endDay: true } });
  return orderVacations(rows, today);
}

/** Everyone the habit editor's people picker can offer: the household, in the household order (`householdPeople.ts`). */
export function loadHabitRoster(): Promise<HouseholdPerson[]> {
  return loadHouseholdPeople();
}

/** What an action needs to know about one habit before it lets anyone touch it. */
export type HabitForAction = HabitAccess & {
  /** Participants who have been deactivated (the nudge refuses them). */
  deactivatedIds: string[];
  sharing: HabitSharing;
  archived: boolean;
  carryOver: boolean;
  track: HabitTrack;
  /** The unit a time habit counts in (hours for any habit that says nothing). */
  timeUnit: TimeUnit;
  spec: ScheduleSpec | null;
  startDay: CalendarDate;
};

/**
 * One habit for the edit page, or null when it is gone or the viewer may not
 * edit it (`canEditHabit`: a participant, or a parent or admin for anyone's
 * habit they can see, the rule `updateHabit` already applies). Not
 * `loadTodayPage`'s list, which holds only the viewer's own habits, so a
 * parent opening a kid's chore from the chore chart found nothing (404).
 */
export async function loadHabitForEdit(viewer: HabitActor, habitId: string): Promise<HabitManagerItem | null> {
  const habit = await db.habit.findUnique({
    where: { id: habitId },
    include: {
      participants: {
        orderBy: { joinedAt: "asc" },
        select: { userId: true, sortOrder: true, joinedAt: true, user: { select: { displayName: true, avatarColor: true, deactivatedAt: true } } },
      },
    },
  });
  if (!habit) return null;
  if (!canEditHabit(viewer, { isPrivate: habit.isPrivate, participantIds: habit.participants.map((p) => p.userId) })) return null;
  return managerItem(habit);
}

/** For each goal the habit sits under (through its plan items), whether that goal is private. Pass a transaction client to read inside one. */
export async function loadHabitGoalPrivacy(habitId: string, client: Pick<typeof db, "planItem"> = db): Promise<boolean[]> {
  const items = await client.planItem.findMany({ where: { habitId }, select: { goal: { select: { visibility: true } } } });
  return items.map((item) => isPrivateGoal({ visibility: toGoalVisibility(item.goal.visibility) }));
}

/** The habit's access facts (one query), or null when it does not exist. */
export async function loadHabitForAction(habitId: string): Promise<HabitForAction | null> {
  const habit = await db.habit.findUnique({
    where: { id: habitId },
    include: { participants: { select: { userId: true, user: { select: { deactivatedAt: true } } } } },
  });
  if (!habit) return null;
  return {
    isPrivate: habit.isPrivate,
    participantIds: habit.participants.map((p) => p.userId),
    deactivatedIds: habit.participants.filter((p) => p.user.deactivatedAt !== null).map((p) => p.userId),
    sharing: toHabitSharing(habit.sharing),
    archived: habit.archivedAt !== null,
    carryOver: habit.carryOver,
    track: toHabitTrack(habit.track),
    timeUnit: toTimeUnit(habit.timeUnit),
    spec: specFromRow(habit),
    startDay: habitStartDay(habit.createdAt),
  };
}

/** One time entry's habit and person (one query), or null when it is gone; the remove action judges it against the habit. */
export function loadTimeEntryForAction(entryId: string) {
  return db.habitTimeEntry.findUnique({ where: { id: entryId }, select: { habitId: true, userId: true } });
}

/**
 * The status of `userId`'s check on `day`, or null when there is none (two
 * queries at most: used by uncheck and unskip so each removes only its own kind).
 */
export async function loadLogStatus(habitId: string, userId: string, day: CalendarDate): Promise<string | null> {
  const row = await db.habitLog.findUnique({
    where: { habitId_userId_day: { habitId, userId, day: utcMidnightInstant(day) } },
    select: { status: true },
  });
  return row?.status ?? null;
}

/**
 * The missed day a tap by `userId` on `habitId` would be carrying today
 * (carry-over rules, 14 days back), or null. Lets the check action decide
 * "late" on the server instead of trusting the client.
 */
export async function loadCarriedDay(habit: HabitForAction, habitId: string, userId: string, today: CalendarDate): Promise<CalendarDate | null> {
  if (!habit.spec || !habit.carryOver) return null;
  const [logs, member] = await Promise.all([
    db.habitLog.findMany({
      where: { habitId, userId, day: { gte: utcMidnightInstant(addCalendarDays(today, -CARRY_LOOKBACK_DAYS)) } },
      select: { habitId: true, userId: true, day: true, status: true },
    }),
    db.habitParticipant.findUnique({ where: { habitId_userId: { habitId, userId } }, select: { joinedAt: true } }),
  ]);
  return carriedDay(habit.spec, true, logs.map(logDayFromRow), today, carrySince(member?.joinedAt, habit.startDay));
}
