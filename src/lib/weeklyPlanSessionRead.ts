import "server-only";

import { db } from "@/lib/db";
import { HOUSEHOLD_TIME_ZONE } from "./constants";
import { calendarDateInZone, type CalendarDate } from "./householdDate";
import type { LifeArea } from "./goalVocabulary";
import { WEEKLY_PLAN_TOGETHER_KEY, canReadNote, noteKeyFor, sessionTopicIds } from "./weeklyPlanAccess";
import { cappedTicks, countsForHistory, recommitProgress, recommitTopicCount } from "./weeklyPlanStepSwitches";
import { mergeNotesText } from "./weeklyPlanNotesText";
import { loadWeeklyPlanSessionTopics, type WeeklyPlanSessionTopic } from "./weeklyPlanRead";
import { WEEKLY_PLAN_AREA_ORDER, toWeeklyPlanTopicKind, weeklyPlanAreaLabel, type WeeklyPlanSharing, type WeeklyPlanTopicKind } from "./weeklyPlanVocabulary";
import { mondayOf, previousWeek, weekFromStored, weekKey, weekStartInstant } from "./weeklyPlanWeek";

// The one reader for Weekly Planning's notes, Recommit ticks and sessions
// (mission 96). Plain data only: no `Date` crosses, a week is a "YYYY-MM-DD"
// string. Every note row returned here has passed `canReadNote`, and a person
// only ever reads their own ticks (every tick query is "where userId = viewer").
// No auth: the page has already guarded.

export type WeeklyPlanStep = {
  topicId: string;
  title: string;
  area: LifeArea;
  areaLabel: string;
  group: string | null;
  hint: string | null;
  kind: WeeklyPlanTopicKind;
  sharing: WeeklyPlanSharing;
  reviewPlan: boolean;
  showGoal: boolean;
  showPlan: boolean;
  showLastWeek: boolean;
  showRecommit: boolean;
  /** The other people on the topic (everyone but the viewer). */
  others: { id: string; displayName: string }[];
  note: { review: string; plan: string };
  /** The viewer's own Recommit tick this week. */
  recommitted: boolean;
  /** Last week's notes (review and plan, as the Notes box merges them) and the viewer's tick then; null when both are empty. */
  lastWeek: { notes: string; recommitted: boolean } | null;
};

export type WeeklyPlanSessionView = {
  weekKey: string;
  steps: WeeklyPlanStep[];
  /** Index of the step the person stopped on; 0 when none or the topic is gone. */
  resumeIndex: number;
  /** The day the session was finished (household date), or null. */
  finishedDay: string | null;
  /** The week has begun for this person: a session row, any tick, or a note with text. */
  started: boolean;
  /** Ticked topics among those with Recommit on (the "N" of "N of M recommitted"). */
  recommittedCount: number;
  /** Topics with Recommit on (the "M"); a topic with Recommit off is left out. */
  recommitTotal: number;
};

/** `topicCount` is how many topics were the person's that week; null when it was never stored. */
export type WeeklyPlanHistoryWeek = { weekKey: string; recommittedCount: number; topicCount: number | null; finished: boolean };

export type WeeklyPlanHistoryWeekView = {
  weekKey: string;
  areas: {
    area: LifeArea;
    label: string;
    topics: { topicId: string; title: string; group: string | null; review: string; plan: string; recommitted: boolean }[];
  }[];
};

type Pick = { review: string; plan: string };
const EMPTY: Pick = { review: "", plan: "" };

function hasText(note: Pick): boolean {
  return note.review.trim().length > 0 || note.plan.trim().length > 0;
}

/** The active topics the viewer is on, in area order, each with a kind this screen can draw. The one definition of "a step". */
async function loadViewerStepTopics(viewerId: string): Promise<{ topic: WeeklyPlanSessionTopic; kind: WeeklyPlanTopicKind }[]> {
  const topics = (await loadWeeklyPlanSessionTopics()).filter((topic) => !topic.archived);
  const ordered = WEEKLY_PLAN_AREA_ORDER.flatMap((area) => topics.filter((topic) => topic.area === area));
  const onIds = new Set(sessionTopicIds(viewerId, ordered.map((topic) => ({ id: topic.id, personIds: topic.people.map((person) => person.id) }))));
  return ordered
    .filter((topic) => onIds.has(topic.id))
    .flatMap((topic) => {
      const kind = toWeeklyPlanTopicKind(topic.kind);
      return kind ? [{ topic, kind }] : [];
    });
}

/** How many of the viewer's steps count toward "N of M recommitted" (Recommit on), written as `topicCount` by the step and Finish saves, so History agrees with the session. */
export async function countWeeklyPlanSteps(viewerId: string): Promise<number> {
  return recommitTopicCount((await loadViewerStepTopics(viewerId)).map((entry) => entry.topic));
}

/** The viewer's session for one week: a step per topic they are on, each with their note and tick. */
export async function loadWeeklyPlanSession(viewerId: string, week: CalendarDate): Promise<WeeklyPlanSessionView> {
  const known = await loadViewerStepTopics(viewerId);
  const topicIds = known.map((entry) => entry.topic.id);

  const thisWeek = weekStartInstant(week);
  const lastWeek = weekStartInstant(previousWeek(week));
  const [notes, ticks, session] = await Promise.all([
    db.weeklyPlanNote.findMany({
      where: { topicId: { in: topicIds }, weekStart: { in: [thisWeek, lastWeek] }, noteKey: { in: [viewerId, WEEKLY_PLAN_TOGETHER_KEY] } },
      select: { topicId: true, weekStart: true, noteKey: true, review: true, plan: true },
    }),
    db.weeklyPlanRecommit.findMany({
      where: { userId: viewerId, topicId: { in: topicIds }, weekStart: { in: [thisWeek, lastWeek] } },
      select: { topicId: true, weekStart: true },
    }),
    db.weeklyPlanSession.findUnique({ where: { userId_weekStart: { userId: viewerId, weekStart: thisWeek } } }),
  ]);

  const noteFor = (topic: WeeklyPlanSessionTopic, at: Date): Pick | null => {
    const key = noteKeyFor(topic.sharing, viewerId);
    const row = notes.find((note) => note.topicId === topic.id && note.noteKey === key && note.weekStart.getTime() === at.getTime());
    const access = { sharing: topic.sharing, personIds: topic.people.map((person) => person.id) };
    return row && canReadNote(access, row.noteKey, viewerId) ? { review: row.review, plan: row.plan } : null;
  };
  const ticked = (topicId: string, at: Date) => ticks.some((tick) => tick.topicId === topicId && tick.weekStart.getTime() === at.getTime());

  const steps: WeeklyPlanStep[] = known.map(({ topic, kind }) => {
    const before = noteFor(topic, lastWeek);
    const beforeTick = ticked(topic.id, lastWeek);
    const lastWeekNotes = before ? mergeNotesText(before.review, before.plan) : "";
    return {
      topicId: topic.id,
      title: topic.title,
      area: topic.area,
      areaLabel: weeklyPlanAreaLabel(topic.area),
      group: topic.group,
      hint: topic.hint,
      kind,
      sharing: topic.sharing,
      reviewPlan: topic.reviewPlan,
      showGoal: topic.showGoal,
      showPlan: topic.showPlan,
      showLastWeek: topic.showLastWeek,
      showRecommit: topic.showRecommit,
      others: topic.people.filter((person) => person.id !== viewerId),
      note: noteFor(topic, thisWeek) ?? EMPTY,
      recommitted: ticked(topic.id, thisWeek),
      lastWeek: lastWeekNotes.trim().length > 0 || beforeTick ? { notes: lastWeekNotes, recommitted: beforeTick } : null,
    };
  });

  const anyTick = steps.some((step) => step.recommitted);
  const { done: recommittedCount, total: recommitTotal } = recommitProgress(steps);
  const resume = session?.lastTopicId ? topicIds.indexOf(session.lastTopicId) : -1;
  return {
    weekKey: weekKey(week),
    steps,
    resumeIndex: resume < 0 ? 0 : resume,
    finishedDay: session?.finishedAt ? weekKey(calendarDateInZone(session.finishedAt, HOUSEHOLD_TIME_ZONE)) : null,
    started: session !== null || anyTick || steps.some((step) => hasText(step.note)),
    recommittedCount,
    recommitTotal,
  };
}

/** The readable notes with text, one per topic and week, preferring the key the topic uses now. */
function readableNotes(
  rows: { topicId: string; weekStart: Date; noteKey: string; review: string; plan: string }[],
  topics: Map<string, WeeklyPlanSessionTopic>,
  viewerId: string,
): Map<string, Pick & { topicId: string; weekStart: Date }> {
  const best = new Map<string, Pick & { topicId: string; weekStart: Date; rank: number }>();
  for (const row of rows) {
    const topic = topics.get(row.topicId);
    if (!topic || !hasText(row)) continue;
    if (!canReadNote({ sharing: topic.sharing, personIds: topic.people.map((person) => person.id) }, row.noteKey, viewerId)) continue;
    const rank = row.noteKey === noteKeyFor(topic.sharing, viewerId) ? 0 : row.noteKey === viewerId ? 1 : 2;
    const id = `${row.topicId}|${row.weekStart.getTime()}`;
    const held = best.get(id);
    if (!held || rank < held.rank) best.set(id, { topicId: row.topicId, weekStart: row.weekStart, review: row.review, plan: row.plan, rank });
  }
  return best;
}

/** Past weeks (before this week's Monday) with a readable note or one of the viewer's ticks, newest first. */
export async function loadWeeklyPlanHistory(viewerId: string, today: CalendarDate): Promise<WeeklyPlanHistoryWeek[]> {
  const before = weekStartInstant(mondayOf(today));
  const [topics, notes, ticks, sessions] = await Promise.all([
    loadWeeklyPlanSessionTopics(),
    db.weeklyPlanNote.findMany({
      where: { weekStart: { lt: before }, noteKey: { in: [viewerId, WEEKLY_PLAN_TOGETHER_KEY] } },
      select: { topicId: true, weekStart: true, noteKey: true, review: true, plan: true },
    }),
    db.weeklyPlanRecommit.findMany({ where: { userId: viewerId, weekStart: { lt: before } }, select: { topicId: true, weekStart: true } }),
    db.weeklyPlanSession.findMany({ where: { userId: viewerId, weekStart: { lt: before } }, select: { weekStart: true, finishedAt: true, topicCount: true } }),
  ]);

  const byTopic = new Map(topics.map((topic) => [topic.id, topic]));
  const weeks = new Map<number, { recommittedCount: number }>();
  for (const note of readableNotes(notes, byTopic, viewerId).values()) weeks.set(note.weekStart.getTime(), { recommittedCount: 0 });
  for (const tick of ticks) {
    if (!countsForHistory(byTopic.get(tick.topicId))) continue;
    const held = weeks.get(tick.weekStart.getTime()) ?? { recommittedCount: 0 };
    held.recommittedCount += 1;
    weeks.set(tick.weekStart.getTime(), held);
  }

  return [...weeks.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([time, held]) => {
      const topicCount = sessions.find((session) => session.weekStart.getTime() === time)?.topicCount ?? null;
      return {
        weekKey: weekKey(weekFromStored(new Date(time))),
        recommittedCount: cappedTicks(held.recommittedCount, topicCount),
        topicCount,
        finished: sessions.some((session) => session.weekStart.getTime() === time && session.finishedAt !== null),
      };
    });
}

/** One past week's readable notes and the viewer's ticks, by area then topic order (archived topics included). */
export async function loadWeeklyPlanHistoryWeek(viewerId: string, week: CalendarDate): Promise<WeeklyPlanHistoryWeekView> {
  const at = weekStartInstant(week);
  const [topics, notes, ticks] = await Promise.all([
    loadWeeklyPlanSessionTopics(),
    db.weeklyPlanNote.findMany({
      where: { weekStart: at, noteKey: { in: [viewerId, WEEKLY_PLAN_TOGETHER_KEY] } },
      select: { topicId: true, weekStart: true, noteKey: true, review: true, plan: true },
    }),
    db.weeklyPlanRecommit.findMany({ where: { userId: viewerId, weekStart: at }, select: { topicId: true } }),
  ]);

  const byTopic = new Map(topics.map((topic) => [topic.id, topic]));
  const readable = readableNotes(notes, byTopic, viewerId);
  const tickedIds = new Set(ticks.map((tick) => tick.topicId));

  const areas = WEEKLY_PLAN_AREA_ORDER.map((area) => ({
    area,
    label: weeklyPlanAreaLabel(area),
    topics: topics
      .filter((topic) => topic.area === area)
      .flatMap((topic) => {
        const note = readable.get(`${topic.id}|${at.getTime()}`);
        const recommitted = tickedIds.has(topic.id);
        if (!note && !recommitted) return [];
        return [{ topicId: topic.id, title: topic.title, group: topic.group, review: note?.review ?? "", plan: note?.plan ?? "", recommitted }];
      }),
  })).filter((entry) => entry.topics.length > 0);

  return { weekKey: weekKey(week), areas };
}
