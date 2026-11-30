import { MANAGER_ROLES, type Role } from "./constants";
import { toLifeArea, type LifeArea } from "./goalVocabulary";
import { canSee, isPrivateGoal, type GoalRow, type Viewer } from "./goals";
import { canSeeHabit } from "./habits/access";
import type { HabitActor } from "./habits/types";
import {
  WEEKLY_PLAN_FEEDBACK_MAX,
  WEEKLY_PLAN_NOTE_MAX,
  WEEKLY_PLAN_SHARINGS,
  WEEKLY_PLAN_TITLE_MAX,
  toWeeklyPlanSharing,
  toWeeklyPlanTopicKind,
  type WeeklyPlanSharing,
  type WeeklyPlanTopicKind,
} from "./weeklyPlanVocabulary";

// Who may use Weekly Planning and what a topic may be (mission 95). Pure: no
// db, no session, so the rules are tested here and the actions only ask.
// `canUseWeeklyPlanning` is the one gate: the menu row, both pages and every
// action call it. Today it is also "owner copy only" (build 8 opens it up).

/** What the gate needs of a signed-in person. */
export type WeeklyPlanViewer = { role: Role; isDevice: boolean };

/** An adult (admin or parent) on Bryce's copy, never the shared Tablet login. */
export function canUseWeeklyPlanning(viewer: WeeklyPlanViewer, ownerCopy: boolean): boolean {
  return ownerCopy && !viewer.isDevice && MANAGER_ROLES.includes(viewer.role);
}

/** True when the viewer is one of the people on a topic: the one question behind who sees a topic's notes in a session. */
export function isTopicPerson(viewerId: string, personIds: readonly string[]): boolean {
  return personIds.includes(viewerId);
}

/** A topic as the sheet submits it, once checked. */
export type WeeklyPlanTopicInput = {
  title: string;
  area: LifeArea;
  sharing: WeeklyPlanSharing;
  reviewPlan: boolean;
  showGoal: boolean;
  showPlan: boolean;
  showLastWeek: boolean;
  showRecommit: boolean;
  kind: WeeklyPlanTopicKind;
  personIds: string[];
};

const TOPIC_PART_KEYS = ["showGoal", "showPlan", "showLastWeek", "showRecommit"] as const;

export const TOPIC_TITLE_REQUIRED = "Give the topic a name.";
export const TOPIC_TITLE_TOO_LONG = `Keep the topic name to ${WEEKLY_PLAN_TITLE_MAX} characters or fewer.`;
export const TOPIC_AREA_INVALID = "Pick a life area for the topic.";
export const TOPIC_SHARING_INVALID = "Pick Together or Separate for the notes.";
export const TOPIC_KIND_INVALID = "Pick a kind for the topic.";
export const TOPIC_PERSON_INVALID = "Pick people from the family list.";
export const TOPIC_INVALID = "Something is wrong with that topic. Check it and try again.";

/**
 * Checks a submitted list of people: strings only, repeats dropped (first kept),
 * each an active adult or already on the topic (so saving an edit never fails
 * because someone already on it was deactivated). The one definition of who may
 * be on a topic; the sheet's Save and the Who chips both come through here.
 */
export function validateTopicPeople(
  raw: unknown,
  adultIds: readonly string[],
  alreadyOnTopicIds: readonly string[] = [],
): { personIds: string[] } | { error: string } {
  if (!Array.isArray(raw)) return { error: TOPIC_PERSON_INVALID };
  const personIds: string[] = [];
  for (const id of raw) {
    if (typeof id !== "string" || !(adultIds.includes(id) || alreadyOnTopicIds.includes(id))) return { error: TOPIC_PERSON_INVALID };
    if (!personIds.includes(id)) personIds.push(id);
  }
  return { personIds };
}

/** Checks a submitted topic. `adultIds` is who may be on a topic (the active adults); `alreadyOnTopicIds` is who already is (read on the server for an edit). */
export function validateTopicInput(raw: unknown, adultIds: readonly string[], alreadyOnTopicIds: readonly string[] = []): { value: WeeklyPlanTopicInput } | { error: string } {
  if (typeof raw !== "object" || raw === null) return { error: TOPIC_INVALID };
  const input = raw as Record<string, unknown>;

  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (title.length === 0) return { error: TOPIC_TITLE_REQUIRED };
  if (title.length > WEEKLY_PLAN_TITLE_MAX) return { error: TOPIC_TITLE_TOO_LONG };

  const area = toLifeArea(input.area);
  if (!area) return { error: TOPIC_AREA_INVALID };

  // An unknown sharing is refused here (the narrower would quietly pick "each").
  if (!WEEKLY_PLAN_SHARINGS.some((sharing) => sharing === input.sharing)) return { error: TOPIC_SHARING_INVALID };
  const sharing = toWeeklyPlanSharing(input.sharing);

  if (typeof input.reviewPlan !== "boolean") return { error: TOPIC_INVALID };

  // The four newer part switches: a missing one is on (an old client never sent them); a present but non-boolean one is refused.
  const parts: Record<(typeof TOPIC_PART_KEYS)[number], boolean> = { showGoal: true, showPlan: true, showLastWeek: true, showRecommit: true };
  for (const key of TOPIC_PART_KEYS) {
    const given = input[key];
    if (given === undefined) continue;
    if (typeof given !== "boolean") return { error: TOPIC_INVALID };
    parts[key] = given;
  }

  // A missing kind is "notes" (an old client never sent one); a present but unknown one is refused.
  const kind = input.kind === undefined ? "notes" : toWeeklyPlanTopicKind(input.kind);
  if (!kind) return { error: TOPIC_KIND_INVALID };

  const people = validateTopicPeople(input.personIds, adultIds, alreadyOnTopicIds);
  if ("error" in people) return { error: people.error };

  return { value: { title, area, sharing, reviewPlan: input.reviewPlan, ...parts, kind, personIds: people.personIds } };
}

/** The `noteKey` of a Together topic's one shared set of notes. */
export const WEEKLY_PLAN_TOGETHER_KEY = "together";

export const NOTE_TEXT_INVALID = "Something is wrong with that note. Check it and try again.";
export const NOTE_TEXT_TOO_LONG = `Keep each note to ${WEEKLY_PLAN_NOTE_MAX} characters or fewer.`;

/** The part of a topic the note rules read. */
type NoteTopic = { sharing: WeeklyPlanSharing; personIds: readonly string[] };

/** The key the viewer's notes on a topic are stored under right now: "together", or their own id. */
export function noteKeyFor(sharing: WeeklyPlanSharing, viewerId: string): string {
  return sharing === "together" ? WEEKLY_PLAN_TOGETHER_KEY : viewerId;
}

/**
 * Whether the viewer may read a note. Their own Separate notes always (history
 * survives being taken off a topic); a Together note only for people on the
 * topic; anyone else's Separate notes never.
 */
export function canReadNote(topic: NoteTopic, noteKey: string, viewerId: string): boolean {
  if (noteKey === viewerId) return true;
  return noteKey === WEEKLY_PLAN_TOGETHER_KEY && isTopicPerson(viewerId, topic.personIds);
}

/** Whether the viewer may write a note: on the topic, topic not archived, and the key matching the topic's setting now. */
export function canWriteNote(topic: NoteTopic & { archived: boolean }, noteKey: string, viewerId: string): boolean {
  return isTopicPerson(viewerId, topic.personIds) && !topic.archived && noteKey === noteKeyFor(topic.sharing, viewerId);
}

/**
 * Whether the viewer may tick Recommit on a topic: on it and not archived. The
 * tick is per person even on a Together topic, and a person only ever reads
 * their own ticks (the query is "where userId = viewer"), so there is no read rule.
 */
export function canRecommit(topic: { personIds: readonly string[]; archived: boolean }, viewerId: string): boolean {
  return isTopicPerson(viewerId, topic.personIds) && !topic.archived;
}

/** Whether the viewer may record something they scheduled on a topic (any kind): on it and not archived. */
export function canRecordAdd(topic: { personIds: readonly string[]; archived: boolean }, viewerId: string): boolean {
  return isTopicPerson(viewerId, topic.personIds) && !topic.archived;
}

/** Whether the viewer may record a prep on a topic: a meals topic they are on, not archived. */
export function canRecordPrep(topic: { personIds: readonly string[]; archived: boolean; kind: string }, viewerId: string): boolean {
  return topic.kind === "meals" && canRecordAdd(topic, viewerId);
}

/**
 * Whether the viewer may read something scheduled on a topic: the person who
 * scheduled it always (history survives being taken off a topic); anyone else
 * only on a Together topic they are on.
 */
export function canReadAdd(topic: { sharing: WeeklyPlanSharing; personIds: readonly string[] }, authorId: string, viewerId: string): boolean {
  if (authorId === viewerId) return true;
  return topic.sharing === "together" && isTopicPerson(viewerId, topic.personIds);
}

/**
 * Checks the submitted review and/or plan: only the boxes sent are returned (a
 * missing one means "not sent", so a save of one box never touches the other),
 * at least one, each a string within the limit, kept exactly as typed.
 */
export function validateNoteText(raw: unknown): { review?: string; plan?: string } | { error: string } {
  if (typeof raw !== "object" || raw === null) return { error: NOTE_TEXT_INVALID };
  const input = raw as Record<string, unknown>;
  const out: { review?: string; plan?: string } = {};
  for (const name of ["review", "plan"] as const) {
    const value = input[name];
    if (value === undefined) continue;
    if (typeof value !== "string") return { error: NOTE_TEXT_INVALID };
    if (value.length > WEEKLY_PLAN_NOTE_MAX) return { error: NOTE_TEXT_TOO_LONG };
    out[name] = value;
  }
  if (out.review === undefined && out.plan === undefined) return { error: NOTE_TEXT_INVALID };
  return out;
}

/** The ids of the topics the viewer is on, in the order given (the session's steps). */
export function sessionTopicIds(viewerId: string, topics: readonly { id: string; personIds: readonly string[] }[]): string[] {
  return topics.filter((topic) => isTopicPerson(viewerId, topic.personIds)).map((topic) => topic.id);
}

export const LINK_TARGET_INVALID = "Pick one goal or one habit to link.";

/** The key the viewer's links on a topic are stored under: the note key rule, one definition. */
export function linkKeyFor(sharing: WeeklyPlanSharing, viewerId: string): string {
  return noteKeyFor(sharing, viewerId);
}

/** Whether a link's key is the one the topic uses for the viewer now (rows under an old key stay stored but do not show). */
export function isCurrentLinkKey(topic: { sharing: WeeklyPlanSharing }, linkKey: string, viewerId: string): boolean {
  return linkKey === linkKeyFor(topic.sharing, viewerId);
}

/** Whether the viewer may read a link: the same rule as a note (`canReadNote`), before the goal or habit itself is checked. */
export function canReadLink(topic: NoteTopic, linkKey: string, viewerId: string): boolean {
  return canReadNote(topic, linkKey, viewerId);
}

/** Whether the viewer may add or remove a link: the same rule as writing a note (`canWriteNote`). */
export function canWriteLink(topic: NoteTopic & { archived: boolean }, linkKey: string, viewerId: string): boolean {
  return canWriteNote(topic, linkKey, viewerId);
}

/** Whether a goal may be picked for a topic: one the viewer can see, not completed, and not private on a Together topic. The shared device never gets here (`canUseWeeklyPlanning` refuses it first). */
export function canPickGoal(
  goal: Pick<GoalRow, "ownerId" | "visibility"> & { completedAt: Date | null },
  viewer: Viewer,
  sharing: WeeklyPlanSharing,
): boolean {
  if (goal.completedAt !== null || !canSee(goal, viewer)) return false;
  return !(sharing === "together" && isPrivateGoal(goal));
}

/** Whether a habit (or chore) may be picked for a topic: the viewer is on it and can see it, it is not archived, and it is not private on a Together topic. The shared device never gets here (`canUseWeeklyPlanning` refuses it first). */
export function canPickHabit(
  habit: { isPrivate: boolean; participantIds: readonly string[]; archived: boolean },
  actor: HabitActor,
  sharing: WeeklyPlanSharing,
): boolean {
  if (habit.archived || !habit.participantIds.includes(actor.userId) || !canSeeHabit(actor, habit)) return false;
  return !(sharing === "together" && habit.isPrivate);
}

/** Whether a linked goal shows to the viewer (on top of `canReadLink`): the Plans & Goals rule. */
export function canShowLinkedGoal(goal: Pick<GoalRow, "ownerId" | "visibility">, viewer: Viewer): boolean {
  return canSee(goal, viewer);
}

/** Whether a linked habit shows to the viewer (on top of `canReadLink`): the Habits & Chores rule. */
export function canShowLinkedHabit(habit: { isPrivate: boolean; participantIds: readonly string[] }, actor: HabitActor): boolean {
  return canSeeHabit(actor, habit);
}

/** Checks a submitted link target: an object with exactly one of `goalId` or `habitId`, a non-empty string. */
export function validateLinkTarget(raw: unknown): { goalId: string } | { habitId: string } | { error: string } {
  if (typeof raw !== "object" || raw === null) return { error: LINK_TARGET_INVALID };
  const { goalId, habitId } = raw as Record<string, unknown>;
  const hasGoal = goalId !== undefined && goalId !== null;
  const hasHabit = habitId !== undefined && habitId !== null;
  if (hasGoal === hasHabit) return { error: LINK_TARGET_INVALID };
  if (hasGoal) return typeof goalId === "string" && goalId.length > 0 ? { goalId } : { error: LINK_TARGET_INVALID };
  return typeof habitId === "string" && habitId.length > 0 ? { habitId } : { error: LINK_TARGET_INVALID };
}

// Spouse feedback (mission 102). The privacy rule: what one person wrote about
// the other is read by the other only once BOTH have filled in all six boxes.
// `spouseFeedbackView` is the ONLY function that puts the other person's words
// into a value; every reader and action goes through it.

/** Five things done well, per feedback form. */
export const WEEKLY_PLAN_FEEDBACK_WIN_COUNT = 5;

export const FEEDBACK_TEXT_INVALID = "Something is wrong with that feedback. Check it and try again.";
export const FEEDBACK_TEXT_TOO_LONG = `Keep each box to ${WEEKLY_PLAN_FEEDBACK_MAX} characters or fewer.`;

/** One person's feedback words: five wins and one thing to improve. */
export type WeeklyPlanFeedbackText = { wins: string[]; improve: string };

/** A stored feedback row as the rules read it. */
type FeedbackRow = WeeklyPlanFeedbackText & { authorId: string; aboutId: string };

/** What the viewer may see of the other person's feedback: nothing, a wait, or the words. */
export type SpouseFeedbackView = { state: "hidden" } | { state: "waiting" } | { state: "revealed"; wins: string[]; improve: string };

/** The other person on a feedback topic with exactly two distinct people, one of them the viewer; else null. */
export function feedbackSpouseId(topic: { kind: string; personIds: readonly string[] }, viewerId: string): string | null {
  if (topic.kind !== "feedback") return null;
  const people = [...new Set(topic.personIds)];
  if (people.length !== 2 || topic.personIds.length !== 2 || !people.includes(viewerId)) return null;
  return people.find((id) => id !== viewerId) ?? null;
}

/** Whether the viewer may write feedback about `aboutId` on a topic: their spouse on it, not archived. */
export function canWriteFeedback(topic: { kind: string; personIds: readonly string[]; archived: boolean }, viewerId: string, aboutId: string): boolean {
  return !topic.archived && feedbackSpouseId(topic, viewerId) === aboutId;
}

/** How many of the six boxes (five wins and the improve) have text beyond spaces. */
export function feedbackFilledCount(text: WeeklyPlanFeedbackText): number {
  return [...text.wins, text.improve].filter((box) => box.trim().length > 0).length;
}

/** All five wins and the improve box have text beyond spaces. */
export function isFeedbackComplete(text: WeeklyPlanFeedbackText | null): boolean {
  if (!text || text.wins.length !== WEEKLY_PLAN_FEEDBACK_WIN_COUNT) return false;
  return text.wins.every((win) => win.trim().length > 0) && text.improve.trim().length > 0;
}

/**
 * What the viewer sees of the other's feedback. `mine` is the viewer's own row
 * (they wrote it), `theirs` the row about the viewer. Hidden until the viewer's
 * own is complete; waiting until the other's is complete too and the pair
 * matches (theirs is by the person mine is about, about the viewer). Only then
 * do the other's words go into the returned value, as fresh copies.
 */
export function spouseFeedbackView(viewerId: string, mine: FeedbackRow | null, theirs: FeedbackRow | null): SpouseFeedbackView {
  if (!mine || mine.authorId !== viewerId || mine.aboutId === viewerId || !isFeedbackComplete(mine)) return { state: "hidden" };
  if (!theirs || theirs.aboutId !== viewerId || theirs.authorId !== mine.aboutId || !isFeedbackComplete(theirs)) return { state: "waiting" };
  return { state: "revealed", wins: [...theirs.wins], improve: theirs.improve };
}

/** Checks a submitted feedback form: an object with exactly five string wins and a string improve, each within the limit, kept as typed. */
export function validateFeedbackText(raw: unknown): WeeklyPlanFeedbackText | { error: string } {
  if (typeof raw !== "object" || raw === null) return { error: FEEDBACK_TEXT_INVALID };
  const { wins, improve } = raw as Record<string, unknown>;
  if (!Array.isArray(wins) || wins.length !== WEEKLY_PLAN_FEEDBACK_WIN_COUNT || typeof improve !== "string") return { error: FEEDBACK_TEXT_INVALID };
  if (!wins.every((win) => typeof win === "string")) return { error: FEEDBACK_TEXT_INVALID };
  if (improve.length > WEEKLY_PLAN_FEEDBACK_MAX || wins.some((win: string) => win.length > WEEKLY_PLAN_FEEDBACK_MAX)) return { error: FEEDBACK_TEXT_TOO_LONG };
  return { wins: [...(wins as string[])], improve };
}

/** The stored wins as exactly five strings: anything malformed becomes empty boxes, short is padded, extras dropped. */
export function parseFeedbackWins(stored: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    parsed = null;
  }
  const list = Array.isArray(parsed) ? parsed : [];
  return Array.from({ length: WEEKLY_PLAN_FEEDBACK_WIN_COUNT }, (_, index) => (typeof list[index] === "string" ? list[index] : ""));
}
