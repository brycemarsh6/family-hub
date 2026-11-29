import { MANAGER_ROLES, type Role } from "./constants";
import { toLifeArea, type LifeArea } from "./goalVocabulary";
import { WEEKLY_PLAN_SHARINGS, WEEKLY_PLAN_TITLE_MAX, toWeeklyPlanSharing, type WeeklyPlanSharing } from "./weeklyPlanVocabulary";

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

/** True when the viewer is one of the people on a topic. Dormant until build 2 (who sees a topic's notes in a session). */
export function isTopicPerson(viewerId: string, personIds: readonly string[]): boolean {
  return personIds.includes(viewerId);
}

/** A topic as the sheet submits it, once checked. */
export type WeeklyPlanTopicInput = {
  title: string;
  area: LifeArea;
  sharing: WeeklyPlanSharing;
  reviewPlan: boolean;
  personIds: string[];
};

export const TOPIC_TITLE_REQUIRED = "Give the topic a name.";
export const TOPIC_TITLE_TOO_LONG = `Keep the topic name to ${WEEKLY_PLAN_TITLE_MAX} characters or fewer.`;
export const TOPIC_AREA_INVALID = "Pick a life area for the topic.";
export const TOPIC_SHARING_INVALID = "Pick Together or Separate for the notes.";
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

  const people = validateTopicPeople(input.personIds, adultIds, alreadyOnTopicIds);
  if ("error" in people) return { error: people.error };

  return { value: { title, area, sharing, reviewPlan: input.reviewPlan, personIds: people.personIds } };
}
