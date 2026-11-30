import "server-only";

// The writes on Weekly Planning topics (mission 95, C1): set up from the
// suggested list, add, edit, set who is on one, reorder within an area,
// archive and restore; and (mission 96) the week's notes, Recommit ticks and
// session rows; and (mission 97) the goals and habits a topic links. One `server-only` module with NO session check and NO
// `revalidatePath`: `src/app/actions/weeklyPlan.ts` adds the guard and the
// page refresh. Topics are household-wide, so no write judges whose a topic is.
//
// Nothing is ever deleted: a removed topic is archived (its rows and its notes
// stay). Only unticking Recommit deletes a row (the tick itself). A missing
// topic answers `TOPIC_GONE`. A week arrives as its stored instant
// (`weekStartInstant`), never a day.

import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { isForeignKeyViolationError, isMissingRowError, isUniqueViolationError } from "./prismaErrors";
import { invalid, missing, type WriteError } from "./writeError";
import type { WeeklyPlanTopicInput } from "./weeklyPlanAccess";
import { WEEKLY_PLAN_TEMPLATE } from "./weeklyPlanVocabulary";
import { storeMealKeys } from "./weeklyPlanMeals";
import type { WeeklyPlanAddKind } from "./weeklyPlanSchedule";
import { GOAL_GONE } from "./goalWrites";

export { GOAL_GONE };

export const TOPIC_GONE = "That topic no longer exists.";
export const SETUP_ALREADY_DONE = "The topics are already set up. Open Topics to change them.";
export const HABIT_GONE = "That habit no longer exists.";
export const REORDER_MISMATCH = "The topics changed while you were dragging. Reload and try again.";

type Tx = Prisma.TransactionClient;

/** One past the highest order among the active topics of `area`, or 0 for an empty area. */
async function endOfArea(tx: Tx, area: string): Promise<number> {
  const last = await tx.weeklyPlanTopic.aggregate({ where: { area, archivedAt: null }, _max: { sortOrder: true } });
  return last._max.sortOrder === null ? 0 : last._max.sortOrder + 1;
}

/** Make the person rows for a topic match `personIds` exactly (a set, in any order). */
async function replacePeople(tx: Tx, topicId: string, personIds: readonly string[]): Promise<void> {
  await tx.weeklyPlanTopicPerson.deleteMany({ where: { topicId } });
  if (personIds.length > 0) {
    await tx.weeklyPlanTopicPerson.createMany({ data: personIds.map((userId) => ({ topicId, userId })) });
  }
}

/**
 * Create every topic of the suggested list in one transaction. Refuses when
 * any topic row exists, archived ones included, so setup can never run twice.
 * "Everyone" topics go to every id in `adultIds`; one-person topics start with
 * nobody. `sortOrder` counts within the topic's area (Work then Money).
 */
export async function setupWeeklyPlanFromTemplate(input: { createdById: string; adultIds: readonly string[] }): Promise<{ created: number } | WriteError> {
  try {
    return await runSetup(input);
  } catch (error) {
    // Two taps at once: the second hits the unique `templateKey` and is the same refusal.
    if (isUniqueViolationError(error)) return invalid(SETUP_ALREADY_DONE);
    throw error;
  }
}

async function runSetup(input: { createdById: string; adultIds: readonly string[] }): Promise<{ created: number } | WriteError> {
  return db.$transaction(
    async (tx) => {
      if ((await tx.weeklyPlanTopic.count()) > 0) return invalid(SETUP_ALREADY_DONE);

      const nextInArea = new Map<string, number>();
      for (const topic of WEEKLY_PLAN_TEMPLATE) {
        const sortOrder = nextInArea.get(topic.area) ?? 0;
        nextInArea.set(topic.area, sortOrder + 1);
        await tx.weeklyPlanTopic.create({
          data: {
            title: topic.title,
            area: topic.area,
            group: topic.group ?? null,
            sharing: topic.sharing,
            kind: topic.kind,
            sortOrder,
            templateKey: topic.key,
            createdById: input.createdById,
            people: topic.who === "everyone" ? { create: input.adultIds.map((userId) => ({ userId })) } : undefined,
          },
        });
      }
      return { created: WEEKLY_PLAN_TEMPLATE.length };
    },
    { timeout: 15000 },
  );
}

/** Add a topic at the end of its area. */
export async function createWeeklyPlanTopic(input: { createdById: string; value: WeeklyPlanTopicInput }): Promise<{ id: string }> {
  const { value } = input;
  return db.$transaction(async (tx) => {
    const topic = await tx.weeklyPlanTopic.create({
      data: {
        title: value.title,
        area: value.area,
        sharing: value.sharing,
        reviewPlan: value.reviewPlan,
        showGoal: value.showGoal,
        showPlan: value.showPlan,
        showLastWeek: value.showLastWeek,
        showRecommit: value.showRecommit,
        kind: value.kind,
        sortOrder: await endOfArea(tx, value.area),
        createdById: input.createdById,
        people: { create: value.personIds.map((userId) => ({ userId })) },
      },
      select: { id: true },
    });
    return topic;
  });
}

/** Edit a topic. A new area puts it at the end of that area; the people are replaced as a set. */
export async function updateWeeklyPlanTopic(id: string, value: WeeklyPlanTopicInput): Promise<{ ok: true } | WriteError> {
  return db.$transaction(async (tx) => {
    const row = await tx.weeklyPlanTopic.findUnique({ where: { id }, select: { area: true, archivedAt: true } });
    if (!row) return missing(TOPIC_GONE);

    const moved = row.area !== value.area;
    await tx.weeklyPlanTopic.update({
      where: { id },
      data: {
        title: value.title,
        area: value.area,
        // A moved topic leaves its old Work / Money heading behind.
        ...(moved ? { group: null, ...(row.archivedAt ? {} : { sortOrder: await endOfArea(tx, value.area) }) } : {}),
        sharing: value.sharing,
        reviewPlan: value.reviewPlan,
        showGoal: value.showGoal,
        showPlan: value.showPlan,
        showLastWeek: value.showLastWeek,
        showRecommit: value.showRecommit,
        kind: value.kind,
      },
    });
    await replacePeople(tx, id, value.personIds);
    return { ok: true as const };
  });
}

/** Replace who is on a topic (the "Who's on these?" chips). */
export async function setWeeklyPlanTopicPeople(id: string, personIds: readonly string[]): Promise<{ ok: true } | WriteError> {
  return db.$transaction(async (tx) => {
    if (!(await tx.weeklyPlanTopic.findUnique({ where: { id }, select: { id: true } }))) return missing(TOPIC_GONE);
    await replacePeople(tx, id, personIds);
    return { ok: true as const };
  });
}

/** Save a drag: `ids` must be exactly the active topics of `area`; each gets its index as `sortOrder`. */
export async function reorderWeeklyPlanTopics(area: string, ids: readonly string[]): Promise<{ ok: true } | WriteError> {
  return db.$transaction(async (tx) => {
    const active = await tx.weeklyPlanTopic.findMany({ where: { area, archivedAt: null }, select: { id: true } });
    const same = active.length === ids.length && new Set(ids).size === ids.length && active.every((row) => ids.includes(row.id));
    if (!same) return invalid(REORDER_MISMATCH);

    for (const [index, id] of ids.entries()) {
      await tx.weeklyPlanTopic.update({ where: { id }, data: { sortOrder: index } });
    }
    return { ok: true as const };
  });
}

/** Archive a topic: it leaves the lists but keeps its row. Already archived is a success. */
export async function archiveWeeklyPlanTopic(id: string): Promise<{ ok: true } | WriteError> {
  try {
    const row = await db.weeklyPlanTopic.findUnique({ where: { id }, select: { archivedAt: true } });
    if (!row) return missing(TOPIC_GONE);
    if (row.archivedAt) return { ok: true };
    await db.weeklyPlanTopic.update({ where: { id }, data: { archivedAt: new Date() } });
    return { ok: true };
  } catch (error) {
    if (isMissingRowError(error)) return missing(TOPIC_GONE);
    throw error;
  }
}

/** Bring an archived topic back, at the end of its area. Already active is a success. */
export async function restoreWeeklyPlanTopic(id: string): Promise<{ ok: true } | WriteError> {
  return db.$transaction(async (tx) => {
    const row = await tx.weeklyPlanTopic.findUnique({ where: { id }, select: { area: true, archivedAt: true } });
    if (!row) return missing(TOPIC_GONE);
    if (!row.archivedAt) return { ok: true as const };
    await tx.weeklyPlanTopic.update({ where: { id }, data: { archivedAt: null, sortOrder: await endOfArea(tx, row.area) } });
    return { ok: true as const };
  });
}

/** Run an upsert; two phones creating the same row at once means the second hits the unique key, so it runs once more (now an update). */
export async function retryOnCreateRace<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (isUniqueViolationError(error)) return run();
    throw error;
  }
}

/**
 * Save one person's (or the Together) review and/or plan for a topic and week.
 * Writes only the texts given, so two people in different boxes of a Together
 * note never overwrite each other; a new row gets "" for the box not given.
 */
export async function upsertWeeklyPlanNote(input: { topicId: string; weekStart: Date; noteKey: string; review?: string; plan?: string }): Promise<{ ok: true } | WriteError> {
  const { topicId, weekStart, noteKey } = input;
  const texts = { ...(input.review !== undefined ? { review: input.review } : {}), ...(input.plan !== undefined ? { plan: input.plan } : {}) };
  try {
    await retryOnCreateRace(() =>
      db.weeklyPlanNote.upsert({
        where: { topicId_weekStart_noteKey: { topicId, weekStart, noteKey } },
        create: { topicId, weekStart, noteKey, ...texts },
        update: texts,
      }),
    );
    return { ok: true };
  } catch (error) {
    if (isMissingRowError(error) || isForeignKeyViolationError(error)) return missing(TOPIC_GONE);
    throw error;
  }
}

/** Tick or untick one person's Recommit on a topic and week. Ticking twice is fine (already ticked); unticking nothing is fine too. */
export async function setWeeklyPlanRecommit(input: { topicId: string; weekStart: Date; userId: string; recommitted: boolean }): Promise<{ ok: true } | WriteError> {
  const { topicId, weekStart, userId, recommitted } = input;
  try {
    if (recommitted) {
      await retryOnCreateRace(() =>
        db.weeklyPlanRecommit.upsert({
          where: { topicId_weekStart_userId: { topicId, weekStart, userId } },
          create: { topicId, weekStart, userId },
          update: {},
        }),
      );
    } else {
      await db.weeklyPlanRecommit.deleteMany({ where: { topicId, weekStart, userId } });
    }
    return { ok: true };
  } catch (error) {
    if (isMissingRowError(error) || isForeignKeyViolationError(error)) return missing(TOPIC_GONE);
    throw error;
  }
}

/** Remember which step a person is on (and how many topics were theirs), so they resume there on any device. */
export async function setWeeklyPlanSessionStep(input: { userId: string; weekStart: Date; topicId: string; topicCount: number }): Promise<{ ok: true }> {
  const { userId, weekStart, topicId, topicCount } = input;
  await retryOnCreateRace(() =>
    db.weeklyPlanSession.upsert({
      where: { userId_weekStart: { userId, weekStart } },
      create: { userId, weekStart, lastTopicId: topicId, topicCount },
      update: { lastTopicId: topicId, topicCount },
    }),
  );
  return { ok: true };
}

/** Mark a person's session finished now (again on every Finish), with how many topics were theirs. */
export async function finishWeeklyPlanSession(input: { userId: string; weekStart: Date; topicCount: number }): Promise<{ ok: true }> {
  const { userId, weekStart, topicCount } = input;
  const finishedAt = new Date();
  await retryOnCreateRace(() =>
    db.weeklyPlanSession.upsert({
      where: { userId_weekStart: { userId, weekStart } },
      create: { userId, weekStart, finishedAt, topicCount },
      update: { finishedAt, topicCount },
    }),
  );
  return { ok: true };
}

/**
 * Link a goal or a habit to a topic for one key ("together" or a person's id),
 * at the end of that key's links. Linking the same thing twice is a success
 * (the unique key already holds it). Writes the link row only: never a goal,
 * plan item or habit.
 */
export async function addWeeklyPlanLink(input: { topicId: string; linkKey: string; goalId: string } | { topicId: string; linkKey: string; habitId: string }): Promise<{ ok: true } | WriteError> {
  const { topicId, linkKey } = input;
  const target = "goalId" in input ? { goalId: input.goalId } : { habitId: input.habitId };
  try {
    const last = await db.weeklyPlanLink.aggregate({ where: { topicId, linkKey }, _max: { sortOrder: true } });
    await db.weeklyPlanLink.create({ data: { topicId, linkKey, ...target, sortOrder: last._max.sortOrder === null ? 0 : last._max.sortOrder + 1 } });
    return { ok: true };
  } catch (error) {
    if (isUniqueViolationError(error)) return { ok: true };
    // The topic, goal or habit was deleted while the sheet was open.
    if (isForeignKeyViolationError(error)) return missing("goalId" in target ? GOAL_GONE : HABIT_GONE);
    throw error;
  }
}

/** Remove one link. Only that row goes; the goal and the habit are left alone. A link already gone is a success. */
export async function removeWeeklyPlanLink(linkId: string): Promise<{ ok: true }> {
  await db.weeklyPlanLink.deleteMany({ where: { id: linkId } });
  return { ok: true };
}

/** Remember something a person scheduled from a step (missions 98 and 101): an event or a task, by its id (no foreign key on `refId`). A prep is an event with meal keys. */
export async function recordWeeklyPlanAdd(input: { topicId: string; weekStart: Date; userId: string; kind: WeeklyPlanAddKind; refId: string; mealKeys?: readonly string[] }): Promise<{ ok: true } | WriteError> {
  const { topicId, weekStart, userId, kind, refId, mealKeys = [] } = input;
  try {
    await db.weeklyPlanAdd.create({ data: { topicId, weekStart, userId, kind, refId, mealKeys: storeMealKeys(mealKeys) } });
    return { ok: true };
  } catch (error) {
    if (isForeignKeyViolationError(error)) return missing(TOPIC_GONE);
    throw error;
  }
}
