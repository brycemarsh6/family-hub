import { MANAGER_ROLES, type Role } from "./constants";
import { toLifeArea, type LifeArea } from "./goalVocabulary";
import {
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
  kind: WeeklyPlanTopicKind;
  personIds: string[];
};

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

  // A missing kind is "notes" (an old client never sent one); a present but unknown one is refused.
  const kind = input.kind === undefined ? "notes" : toWeeklyPlanTopicKind(input.kind);
  if (!kind) return { error: TOPIC_KIND_INVALID };

  const people = validateTopicPeople(input.personIds, adultIds, alreadyOnTopicIds);
  if ("error" in people) return { error: people.error };

  return { value: { title, area, sharing, reviewPlan: input.reviewPlan, kind, personIds: people.personIds } };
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

/** Whether the viewer may record a prep on a topic: a meals topic they are on, not archived. */
export function canRecordPrep(topic: { personIds: readonly string[]; archived: boolean; kind: string }, viewerId: string): boolean {
  return topic.kind === "meals" && isTopicPerson(viewerId, topic.personIds) && !topic.archived;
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
