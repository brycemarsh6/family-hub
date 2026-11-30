import "server-only";

import { db } from "@/lib/db";
import type { CalendarDate } from "./householdDate";
import { feedbackFilledCount, feedbackSpouseId, parseFeedbackWins, spouseFeedbackView, type SpouseFeedbackView, type WeeklyPlanFeedbackText } from "./weeklyPlanAccess";
import { weekStartInstant } from "./weeklyPlanWeek";

// The one reader for spouse feedback (mission 102). No auth: the page or action
// has already guarded. THE PRIVACY RULE: the other person's words leave this
// file only through `spouseFeedbackView` (weeklyPlanAccess.ts), which returns
// them only in its "revealed" state. Their rows are read from the database
// here, but a row about the viewer is only ever handed to that function, never
// copied into a result by any other path. Plain data only: no `Date` crosses.

/** What one feedback step carries: who it is about, the viewer's own boxes, and the view of the other's. */
export type WeeklyPlanStepFeedback = {
  spouse: { id: string; displayName: string };
  mine: WeeklyPlanFeedbackText;
  view: SpouseFeedbackView;
};

/** One feedback topic in a past week. `about` is the other's words, and only when they were revealed. */
export type WeeklyPlanHistoryFeedback = {
  topicId: string;
  title: string;
  spouseName: string;
  mine: WeeklyPlanFeedbackText;
  about: { wins: string[]; improve: string } | null;
};

const EMPTY_WINS = ["", "", "", "", ""];

/** A stored row as the rules read it: the wins parsed to exactly five strings. */
function asRow(row: { authorId: string; aboutId: string; wins: string; improve: string }) {
  return { authorId: row.authorId, aboutId: row.aboutId, wins: parseFeedbackWins(row.wins), improve: row.improve };
}

/**
 * The feedback of each feedback step, keyed by topic id, for the viewer and a
 * week. A step gets an entry only when it is a feedback topic with exactly two
 * people, one the viewer. One query covers every step.
 */
export async function loadWeeklyPlanStepFeedback(
  viewerId: string,
  steps: { topicId: string; kind: string; others: { id: string; displayName: string }[] }[],
  week: CalendarDate,
): Promise<Record<string, WeeklyPlanStepFeedback>> {
  const spouses = new Map<string, { id: string; displayName: string }>();
  for (const step of steps) {
    const spouseId = feedbackSpouseId({ kind: step.kind, personIds: [viewerId, ...step.others.map((other) => other.id)] }, viewerId);
    const spouse = step.others.find((other) => other.id === spouseId);
    if (spouse) spouses.set(step.topicId, { id: spouse.id, displayName: spouse.displayName });
  }
  if (spouses.size === 0) return {};

  const rows = await db.weeklyPlanFeedback.findMany({
    where: { topicId: { in: [...spouses.keys()] }, weekStart: weekStartInstant(week), OR: [{ authorId: viewerId }, { aboutId: viewerId }] },
    select: { topicId: true, authorId: true, aboutId: true, wins: true, improve: true },
  });

  const out: Record<string, WeeklyPlanStepFeedback> = {};
  for (const [topicId, spouse] of spouses) {
    const mine = rows.find((row) => row.topicId === topicId && row.authorId === viewerId && row.aboutId === spouse.id);
    const theirs = rows.find((row) => row.topicId === topicId && row.authorId === spouse.id && row.aboutId === viewerId);
    const mineRow = mine ? asRow(mine) : null;
    out[topicId] = {
      spouse,
      mine: mineRow ? { wins: mineRow.wins, improve: mineRow.improve } : { wins: [...EMPTY_WINS], improve: "" },
      view: spouseFeedbackView(viewerId, mineRow, theirs ? asRow(theirs) : null),
    };
  }
  return out;
}

/** The viewer's view of what `aboutId` wrote about them on a topic and week: what a save hands back. */
export async function loadSpouseFeedbackView(viewerId: string, topicId: string, aboutId: string, weekStart: Date): Promise<SpouseFeedbackView> {
  const rows = await db.weeklyPlanFeedback.findMany({
    where: { topicId, weekStart, OR: [{ authorId: viewerId, aboutId }, { authorId: aboutId, aboutId: viewerId }] },
    select: { authorId: true, aboutId: true, wins: true, improve: true },
  });
  const mine = rows.find((row) => row.authorId === viewerId);
  const theirs = rows.find((row) => row.authorId === aboutId);
  return spouseFeedbackView(viewerId, mine ? asRow(mine) : null, theirs ? asRow(theirs) : null);
}

/**
 * A past week's feedback, per topic (archived ones included) the viewer wrote
 * on or was written about on. The viewer's own row is always readable, with no
 * current-membership check; the other's words only through `spouseFeedbackView`.
 */
export async function loadWeeklyPlanHistoryFeedback(viewerId: string, week: CalendarDate): Promise<WeeklyPlanHistoryFeedback[]> {
  const rows = await db.weeklyPlanFeedback.findMany({
    where: { weekStart: weekStartInstant(week), OR: [{ authorId: viewerId }, { aboutId: viewerId }] },
    orderBy: { updatedAt: "desc" },
    select: { topicId: true, authorId: true, aboutId: true, wins: true, improve: true },
  });
  if (rows.length === 0) return [];

  const topicIds = [...new Set(rows.map((row) => row.topicId))];
  const [topics, people] = await Promise.all([
    db.weeklyPlanTopic.findMany({ where: { id: { in: topicIds } }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, title: true } }),
    db.user.findMany({ where: { id: { in: [...new Set(rows.flatMap((row) => [row.authorId, row.aboutId]))] } }, select: { id: true, displayName: true } }),
  ]);
  const names = new Map(people.map((person) => [person.id, person.displayName]));

  return topics.flatMap((topic) => {
    const here = rows.filter((row) => row.topicId === topic.id);
    const mine = here.find((row) => row.authorId === viewerId);
    // A topic where only the other wrote is skipped: listing it would tell the viewer the other wrote something.
    if (!mine) return [];
    const otherId = mine.aboutId;
    const theirs = here.find((row) => row.authorId === otherId && row.aboutId === viewerId);
    const mineRow = asRow(mine);
    // A row of the viewer's own whose boxes are all empty would draw an empty card.
    if (feedbackFilledCount(mineRow) === 0) return [];
    const view = spouseFeedbackView(viewerId, mineRow, theirs ? asRow(theirs) : null);
    return [
      {
        topicId: topic.id,
        title: topic.title,
        spouseName: names.get(otherId) ?? "",
        mine: { wins: mineRow.wins, improve: mineRow.improve },
        about: view.state === "revealed" ? { wins: view.wins, improve: view.improve } : null,
      },
    ];
  });
}
