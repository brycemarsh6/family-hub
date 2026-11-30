import "server-only";

import { db } from "@/lib/db";
import { toLifeArea, type LifeArea } from "./goalVocabulary";
import { WEEKLY_PLAN_AREA_ORDER, toWeeklyPlanSharing, toWeeklyPlanTopicKind, weeklyPlanAreaLabel, type WeeklyPlanSharing, type WeeklyPlanTopicKind } from "./weeklyPlanVocabulary";

// The one reader for Weekly Planning topics (mission 95): both pages and the
// "Who's on these?" step ask here. No auth: the page has already guarded.
// Plain data only (no `Date`), so it can cross to the browser.

export type WeeklyPlanTopicView = {
  id: string;
  title: string;
  area: LifeArea;
  group: string | null;
  sharing: WeeklyPlanSharing;
  reviewPlan: boolean;
  showGoal: boolean;
  showPlan: boolean;
  showLastWeek: boolean;
  showRecommit: boolean;
  /** A kind the screens cannot draw reads as "notes". */
  kind: WeeklyPlanTopicKind;
  people: { id: string; displayName: string }[];
};

export type WeeklyPlanTopicsView = {
  /** True when any topic row exists, archived included: setup is only offered when false. */
  hasAny: boolean;
  /** Active topics by area in `WEEKLY_PLAN_AREA_ORDER`; an area with none is left out. */
  areas: { area: LifeArea; label: string; topics: WeeklyPlanTopicView[] }[];
  archived: WeeklyPlanTopicView[];
};

export async function loadWeeklyPlanTopics(): Promise<WeeklyPlanTopicsView> {
  const rows = await db.weeklyPlanTopic.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { people: { include: { user: { select: { id: true, displayName: true } } }, orderBy: { createdAt: "asc" } } },
  });

  const views: { view: WeeklyPlanTopicView; archived: boolean }[] = [];
  for (const row of rows) {
    // A row with an area we no longer know is skipped rather than shown under a wrong heading.
    const area = toLifeArea(row.area);
    if (!area) continue;
    views.push({
      archived: row.archivedAt !== null,
      view: {
        id: row.id,
        title: row.title,
        area,
        group: row.group,
        sharing: toWeeklyPlanSharing(row.sharing),
        reviewPlan: row.reviewPlan,
        showGoal: row.showGoal,
        showPlan: row.showPlan,
        showLastWeek: row.showLastWeek,
        showRecommit: row.showRecommit,
        kind: toWeeklyPlanTopicKind(row.kind) ?? "notes",
        people: row.people.map((person) => ({ id: person.user.id, displayName: person.user.displayName })),
      },
    });
  }

  const areas = WEEKLY_PLAN_AREA_ORDER.map((area) => ({
    area,
    label: weeklyPlanAreaLabel(area),
    topics: views.filter((entry) => !entry.archived && entry.view.area === area).map((entry) => entry.view),
  })).filter((entry) => entry.topics.length > 0);

  return {
    hasAny: rows.length > 0,
    areas,
    archived: views.filter((entry) => entry.archived).map((entry) => entry.view),
  };
}

/** Who is on a topic right now, read fresh so an edit never trusts the browser for it. Empty for a missing topic. */
export async function loadWeeklyPlanTopicPersonIds(id: string): Promise<string[]> {
  const rows = await db.weeklyPlanTopicPerson.findMany({ where: { topicId: id }, select: { userId: true } });
  return rows.map((row) => row.userId);
}

/** The part of a topic the note and prep rules need (`canWriteNote`, `canRecommit`, `canRecordPrep`), read fresh. Null for a missing topic. */
export async function loadWeeklyPlanTopicAccess(id: string): Promise<{ sharing: WeeklyPlanSharing; personIds: string[]; archived: boolean; kind: string } | null> {
  const row = await db.weeklyPlanTopic.findUnique({
    where: { id },
    select: { sharing: true, kind: true, archivedAt: true, people: { select: { userId: true } } },
  });
  if (!row) return null;
  return { sharing: toWeeklyPlanSharing(row.sharing), personIds: row.people.map((person) => person.userId), archived: row.archivedAt !== null, kind: row.kind };
}

/** Each named topic's sharing and who is on it, read fresh, for the scheduled-items reader. A missing topic has no entry. */
export async function loadWeeklyPlanTopicSharing(ids: string[]): Promise<Map<string, { sharing: WeeklyPlanSharing; personIds: string[] }>> {
  const rows = await db.weeklyPlanTopic.findMany({
    where: { id: { in: ids } },
    select: { id: true, sharing: true, people: { select: { userId: true } } },
  });
  return new Map(rows.map((row) => [row.id, { sharing: toWeeklyPlanSharing(row.sharing), personIds: row.people.map((person) => person.userId) }]));
}

/** A topic as the session screens read it: archived ones included, with the fields the topic lists don't carry. */
export type WeeklyPlanSessionTopic = {
  id: string;
  title: string;
  area: LifeArea;
  group: string | null;
  hint: string | null;
  kind: string;
  sharing: WeeklyPlanSharing;
  reviewPlan: boolean;
  showGoal: boolean;
  showPlan: boolean;
  showLastWeek: boolean;
  showRecommit: boolean;
  archived: boolean;
  sortOrder: number;
  people: { id: string; displayName: string }[];
};

/** Every topic with a known area, in `sortOrder`, for the session reader and History (which still show an archived topic's old notes). */
export async function loadWeeklyPlanSessionTopics(): Promise<WeeklyPlanSessionTopic[]> {
  const rows = await db.weeklyPlanTopic.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { people: { include: { user: { select: { id: true, displayName: true } } }, orderBy: { createdAt: "asc" } } },
  });
  const topics: WeeklyPlanSessionTopic[] = [];
  for (const row of rows) {
    const area = toLifeArea(row.area);
    if (!area) continue;
    topics.push({
      id: row.id,
      title: row.title,
      area,
      group: row.group,
      hint: row.hint,
      kind: row.kind,
      sharing: toWeeklyPlanSharing(row.sharing),
      reviewPlan: row.reviewPlan,
        showGoal: row.showGoal,
        showPlan: row.showPlan,
        showLastWeek: row.showLastWeek,
        showRecommit: row.showRecommit,
      archived: row.archivedAt !== null,
      sortOrder: row.sortOrder,
      people: row.people.map((person) => ({ id: person.user.id, displayName: person.user.displayName })),
    });
  }
  return topics;
}
