import "server-only";

import { db } from "@/lib/db";
import { toLifeArea, type LifeArea } from "./goalVocabulary";
import { WEEKLY_PLAN_AREA_ORDER, toWeeklyPlanSharing, weeklyPlanAreaLabel, type WeeklyPlanSharing } from "./weeklyPlanVocabulary";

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
