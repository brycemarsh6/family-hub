import "server-only";

// The writes on Weekly Planning topics (mission 95, C1): set up from the
// suggested list, add, edit, set who is on one, reorder within an area,
// archive and restore. One `server-only` module with NO session check and NO
// `revalidatePath`: `src/app/actions/weeklyPlan.ts` adds the guard and the
// page refresh. Topics are household-wide, so no write judges whose a topic is.
//
// Nothing is ever deleted: a removed topic is archived (its rows, and later
// its notes, stay). A missing topic answers `TOPIC_GONE`.

import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { isMissingRowError, isUniqueViolationError } from "./prismaErrors";
import { invalid, missing, type WriteError } from "./writeError";
import type { WeeklyPlanTopicInput } from "./weeklyPlanAccess";
import { WEEKLY_PLAN_TEMPLATE } from "./weeklyPlanVocabulary";

export const TOPIC_GONE = "That topic no longer exists.";
export const SETUP_ALREADY_DONE = "The topics are already set up. Open Topics to change them.";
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

/** Who is on a topic right now, read fresh so an edit never trusts the browser for it. Empty for a missing topic. */
export async function loadWeeklyPlanTopicPersonIds(id: string): Promise<string[]> {
  const rows = await db.weeklyPlanTopicPerson.findMany({ where: { topicId: id }, select: { userId: true } });
  return rows.map((row) => row.userId);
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
