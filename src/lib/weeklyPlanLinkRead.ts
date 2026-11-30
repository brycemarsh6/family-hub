import "server-only";

import { db } from "@/lib/db";
import type { Role } from "./constants";
import { canEdit, earlierDate, planHabitFor } from "./goals";
import { toGoalVisibility, toHabitPeriod, toLifeArea, toPlanKind, LIFE_AREAS, type LifeArea } from "./goalVocabulary";
import { progressFraction, type PlanHabit, type PlanItemRow } from "./goalsProgress";
import { canEditHabit } from "./habits/access";
import { specFromRow } from "./habits/habitRows";
import { habitTargetOf, type HabitTargetView } from "./habitTarget";
import { hoursSpecOf } from "./habitsHours";
import { loadHabitsForPlan } from "./habitsRead";
import { calendarDateFromUtcMidnight, startOfMonth, startOfTrackingWeek, type CalendarDate } from "./householdDate";
import {
  WEEKLY_PLAN_TOGETHER_KEY,
  canPickGoal,
  canPickHabit,
  canReadLink,
  isCurrentLinkKey,
  canShowLinkedGoal,
  canShowLinkedHabit,
} from "./weeklyPlanAccess";
import { goalDateLabel, goalNumberLine, pickerAreaLine, underGoalLine } from "./weeklyPlanLinkVocabulary";
import { directLinkResult, habitPlanItem, planResult, type PlanResult } from "./weeklyPlanLinkResults";
import { loadWeeklyPlanSessionTopics } from "./weeklyPlanRead";
import { toWeeklyPlanSharing, type WeeklyPlanSharing } from "./weeklyPlanVocabulary";
import { mondayOf, previousWeek } from "./weeklyPlanWeek";

// The one reader for what a Weekly Planning topic links (mission 97): the goals
// and habits a person linked, with their numbers, and the choices the picker
// offers. Read only; plain data (strings, numbers, booleans) so it crosses to
// the browser. No auth: the page or action has already guarded. A link shows
// only when `canReadLink` allows it AND the goal or habit itself is visible to
// the viewer; every number comes from `planResult`, so nothing is counted here.

/** Who is reading: the signed-in person. */
export type LinkViewer = { userId: string; role: Role; isDevice: boolean };

/**
 * A habit on a step: `linkId` is the link row when it was linked directly, null
 * when it sits under a linked goal. `planItemId` is the goal's plan item behind
 * it (null for a direct link). `target` is what the target sheet starts from,
 * null when the viewer may not edit the habit or its target is not a number.
 */
export type PlanLinkView = { linkId: string | null; habitId: string; title: string; planItemId: string | null; target: HabitTargetView | null } & PlanResult;

/** What the Check in sheet reads of a goal with a number: unit, where it started, the target, where it stands. */
export type GoalCheckIn = { unit: string; start: number; target: number; current: number };

export type WeeklyPlanTopicLinks = {
  goals: {
    linkId: string;
    goalId: string;
    title: string;
    dateLabel: string;
    number: { line: string; fraction: number } | null;
    /** The viewer may edit this goal (`canEdit`): the title opens Edit goal and the card offers a new plan. */
    editable: boolean;
    /** Null when the goal tracks no number. */
    checkIn: GoalCheckIn | null;
    plans: PlanLinkView[];
  }[];
  plans: PlanLinkView[];
};

export type PickableGoal = { id: string; title: string; area: LifeArea; detail: string };
export type PickableHabit = { id: string; title: string; area: LifeArea | null; detail: string };
export type Pickables = { goals: PickableGoal[]; habits: PickableHabit[] };

const ITEM_ORDER = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];

/**
 * Each topic's links for the viewer, by topic id (every id given is present,
 * empty when nothing is linked). Three rounds and at most six queries however
 * many topics or links: the topics (`loadWeeklyPlanSessionTopics`, one call)
 * beside the link rows; the goals with their plan items; then `loadHabitsForPlan`
 * once (three queries) for direct habits and goal habits together.
 */
export async function loadWeeklyPlanLinks(viewer: LinkViewer, topicIds: string[], week: CalendarDate, today: CalendarDate): Promise<Record<string, WeeklyPlanTopicLinks>> {
  const ids = [...new Set(topicIds)];
  const out: Record<string, WeeklyPlanTopicLinks> = Object.fromEntries(ids.map((id) => [id, { goals: [], plans: [] }]));
  if (ids.length === 0) return out;

  const [topics, rows] = await Promise.all([
    loadWeeklyPlanSessionTopics(),
    db.weeklyPlanLink.findMany({
      where: { topicId: { in: ids }, linkKey: { in: [viewer.userId, WEEKLY_PLAN_TOGETHER_KEY] } },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, topicId: true, linkKey: true, goalId: true, habitId: true },
    }),
  ]);
  const byTopic = new Map(topics.map((topic) => [topic.id, topic]));
  // Only the key the topic uses now shows; rows left under the old key (the topic's sharing changed) stay in the database.
  const readable = rows.filter((row) => {
    const topic = byTopic.get(row.topicId);
    if (topic === undefined) return false;
    const access = { sharing: topic.sharing, personIds: topic.people.map((person) => person.id) };
    return canReadLink(access, row.linkKey, viewer.userId) && isCurrentLinkKey(access, row.linkKey, viewer.userId);
  });

  const goalIds = readable.flatMap((row) => (row.goalId ? [row.goalId] : []));
  const goalRows = goalIds.length === 0 ? [] : await db.goal.findMany({
    where: { id: { in: goalIds } },
    select: {
      id: true, title: true, targetDate: true, ownerId: true, visibility: true, measureUnit: true,
      startValue: true, targetValue: true, currentValue: true, createdAt: true,
      planItems: { where: { kind: "habit", habitId: { not: null } }, orderBy: ITEM_ORDER },
    },
  });
  const goals = new Map(goalRows.filter((goal) => canShowLinkedGoal({ ownerId: goal.ownerId, visibility: toGoalVisibility(goal.visibility) }, viewer)).map((goal) => [goal.id, goal]));

  const habitIds = [
    ...readable.flatMap((row) => (row.habitId ? [row.habitId] : [])),
    ...[...goals.values()].flatMap((goal) => goal.planItems.flatMap((item) => (item.habitId ? [item.habitId] : []))),
  ];
  const from = earlierDate(startOfTrackingWeek(previousWeek(week)), earlierDate(startOfMonth(today), startOfTrackingWeek(today)));
  const habits = await loadHabitsForPlan(habitIds, from);
  const actor = { userId: viewer.userId, role: viewer.role };

  for (const row of readable) {
    const links = out[row.topicId];
    if (row.goalId) {
      const goal = goals.get(row.goalId);
      if (!goal) continue;
      const plans: PlanLinkView[] = [];
      for (const item of goal.planItems) {
        const habit = item.habitId ? habits.get(item.habitId) : undefined;
        // An archived habit under a goal is left out; the goal's own plan hides it too.
        if (!item.habitId || !habit || habit.archivedAt !== null || !canShowLinkedHabit(habit, actor)) continue;
        const planItem: PlanItemRow = { id: item.id, goalId: item.goalId, title: item.title, kind: toPlanKind(item.kind) ?? "habit", timesPerPeriod: item.timesPerPeriod, period: toHabitPeriod(item.period), habitId: item.habitId, doneAt: item.doneAt, sortOrder: item.sortOrder, createdAt: item.createdAt };
        const mayEdit = canEditHabit(actor, { isPrivate: habit.isPrivate, participantIds: habit.participantIds });
        plans.push({ linkId: null, habitId: item.habitId, title: item.title, planItemId: item.id, target: mayEdit ? habitTargetOf(habit) : null, ...planResult(planItem, planHabitFor(habit, goal, viewer.userId), week, today) });
      }
      const { measureUnit: unit, startValue, targetValue, currentValue } = goal;
      const number = unit !== null && startValue !== null && targetValue !== null && currentValue !== null
        ? { line: goalNumberLine(startValue, currentValue, targetValue, unit), fraction: progressFraction(goal) }
        : null;
      const checkIn = unit !== null && startValue !== null && targetValue !== null && currentValue !== null ? { unit, start: startValue, target: targetValue, current: currentValue } : null;
      links.goals.push({ linkId: row.id, goalId: goal.id, title: goal.title, dateLabel: goalDateLabel(goal.targetDate ? calendarDateFromUtcMidnight(goal.targetDate) : null), number, editable: canEdit({ ownerId: goal.ownerId, visibility: toGoalVisibility(goal.visibility) }, viewer), checkIn, plans });
    } else if (row.habitId) {
      const habit = habits.get(row.habitId);
      // An archived habit linked directly still shows: its history is the point.
      if (!habit || !canShowLinkedHabit(habit, actor)) continue;
      // Read as the viewer's own Habits & Chores does: their checks and hours when on the habit, else the target only.
      const mayEdit = canEditHabit(actor, { isPrivate: habit.isPrivate, participantIds: habit.participantIds });
      links.plans.push({ linkId: row.id, habitId: habit.id, title: habit.title, planItemId: null, target: mayEdit ? habitTargetOf(habit) : null, ...directLinkResult(habit, viewer.userId, week, today) });
    }
  }
  return out;
}

/**
 * What the picker offers each way a topic can share: goals the viewer can see
 * and have not finished, habits and chores they are on and that are not
 * archived; Together leaves out private ones. `detail` is the small line under a title.
 */
export async function loadWeeklyPlanPickables(viewer: LinkViewer, today: CalendarDate): Promise<{ together: Pickables; each: Pickables }> {
  const [goalRows, habitRows] = await Promise.all([
    db.goal.findMany({
      orderBy: [{ targetDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
      select: {
        id: true, title: true, area: true, targetDate: true, ownerId: true, visibility: true, completedAt: true,
        planItems: { where: { kind: "habit", habitId: { not: null } }, select: { habitId: true } },
      },
    }),
    db.habit.findMany({
      where: { archivedAt: null, participants: { some: { userId: viewer.userId } } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true, title: true, lifeArea: true, isPrivate: true, archivedAt: true,
        schedule: true, weekdays: true, times: true, anchorWeek: true, track: true, weeklyMinutes: true, paceDays: true, hoursSince: true,
        participants: { select: { userId: true } },
      },
    }),
  ]);

  const goals = goalRows.map((goal) => ({ ...goal, visibility: toGoalVisibility(goal.visibility) }));
  const goalTitleOf = new Map<string, string>();
  for (const goal of goals) {
    if (!canShowLinkedGoal(goal, viewer)) continue;
    for (const item of goal.planItems) if (item.habitId && !goalTitleOf.has(item.habitId)) goalTitleOf.set(item.habitId, goal.title);
  }
  const actor = { userId: viewer.userId, role: viewer.role };

  const pickablesFor = (sharing: WeeklyPlanSharing): Pickables => ({
    goals: goals
      .filter((goal) => canPickGoal(goal, viewer, sharing))
      .map((goal) => ({ id: goal.id, title: goal.title, area: toLifeArea(goal.area) ?? LIFE_AREAS[0].key, detail: goalDateLabel(goal.targetDate ? calendarDateFromUtcMidnight(goal.targetDate) : null) })),
    habits: habitRows
      .filter((habit) => canPickHabit({ isPrivate: habit.isPrivate, participantIds: habit.participants.map((person) => person.userId), archived: habit.archivedAt !== null }, actor, sharing))
      .map((habit) => {
        const hours = hoursSpecOf(habit);
        const shape: PlanHabit = {
          spec: specFromRow(habit),
          schedule: { schedule: habit.schedule, times: habit.times },
          logs: [],
          hours: hours ? { targetMinutes: hours.targetMinutes, paceDays: hours.paceDays, entries: [], forUserId: null } : null,
        };
        const target = planResult(habitPlanItem(habit), shape, mondayOf(today), today).targetText;
        const under = goalTitleOf.get(habit.id);
        return { id: habit.id, title: habit.title, area: toLifeArea(habit.lifeArea), detail: under === undefined ? target : pickerAreaLine(target, underGoalLine(under)) };
      }),
  });
  return { together: pickablesFor(toWeeklyPlanSharing("together")), each: pickablesFor(toWeeklyPlanSharing("each")) };
}

/** The part of a goal the pick rule reads, read fresh. Null for a missing goal. */
export async function loadWeeklyPlanGoalToPick(goalId: string): Promise<{ ownerId: string | null; visibility: ReturnType<typeof toGoalVisibility>; completedAt: Date | null } | null> {
  const row = await db.goal.findUnique({ where: { id: goalId }, select: { ownerId: true, visibility: true, completedAt: true } });
  return row ? { ownerId: row.ownerId, visibility: toGoalVisibility(row.visibility), completedAt: row.completedAt } : null;
}

/** The part of a habit the pick rule reads, read fresh. Null for a missing habit. */
export async function loadWeeklyPlanHabitToPick(habitId: string): Promise<{ isPrivate: boolean; participantIds: string[]; archived: boolean } | null> {
  const row = await db.habit.findUnique({ where: { id: habitId }, select: { isPrivate: true, archivedAt: true, participants: { select: { userId: true } } } });
  return row ? { isPrivate: row.isPrivate, participantIds: row.participants.map((person) => person.userId), archived: row.archivedAt !== null } : null;
}

/** Which topic and key a link row belongs to, read fresh. Null for a missing link. */
export async function loadWeeklyPlanLinkOwner(linkId: string): Promise<{ topicId: string; linkKey: string } | null> {
  return db.weeklyPlanLink.findUnique({ where: { id: linkId }, select: { topicId: true, linkKey: true } });
}
