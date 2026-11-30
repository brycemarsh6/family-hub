"use server";

// Server Actions for Weekly Planning's topics (mission 95). Each export is a
// real public POST endpoint, so each one opens with its own guard: signed in,
// then `canUseWeeklyPlanning` (an adult, never the Tablet, owner copy only),
// then the household's active adults (who may be on a topic). The rules live in
// src/lib/weeklyPlanAccess.ts and the writes in src/lib/weeklyPlanWrites.ts;
// this file adds the session and the page refresh. The session's note, Recommit
// and step saves skip the refresh on purpose (the pages are `force-dynamic`, the
// browser holds the state, and a refresh mid-typing would fight the boxes);
// Finish refreshes. The two link actions (mission 97) skip it for the same
// reason and hand back the topic's fresh links, so the step redraws itself.

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getVerifiedUser, type VerifiedUser } from "@/lib/dal";
import { isOwnerCopy } from "@/lib/copyConfig";
import { loadHouseholdAdults } from "@/lib/householdPeople";
import { toLifeArea } from "@/lib/goalVocabulary";
import { householdToday } from "@/lib/assistant/today";
import type { CalendarDate } from "@/lib/householdDate";
import {
  canRecommit,
  canRecordPrep,
  canUseWeeklyPlanning,
  canPickGoal,
  canPickHabit,
  canWriteLink,
  canWriteNote,
  isTopicPerson,
  linkKeyFor,
  noteKeyFor,
  validateLinkTarget,
  validateNoteText,
  validateTopicInput,
  validateTopicPeople,
  TOPIC_AREA_INVALID,
  TOPIC_INVALID,
} from "@/lib/weeklyPlanAccess";
import { parseSessionWeek, weekStartInstant } from "@/lib/weeklyPlanWeek";
import { parseMealKeys } from "@/lib/weeklyPlanMeals";
import {
  GOAL_GONE,
  HABIT_GONE,
  TOPIC_GONE,
  addWeeklyPlanLink,
  archiveWeeklyPlanTopic,
  createWeeklyPlanTopic,
  finishWeeklyPlanSession,
  removeWeeklyPlanLink,
  recordWeeklyPlanAdd,
  reorderWeeklyPlanTopics,
  restoreWeeklyPlanTopic,
  setWeeklyPlanRecommit,
  setWeeklyPlanSessionStep,
  setWeeklyPlanTopicPeople,
  setupWeeklyPlanFromTemplate,
  updateWeeklyPlanTopic,
  upsertWeeklyPlanNote,
} from "@/lib/weeklyPlanWrites";
import { countWeeklyPlanSteps } from "@/lib/weeklyPlanSessionRead";
import { loadWeeklyPlanGoalToPick, loadWeeklyPlanHabitToPick, loadWeeklyPlanLinkOwner, loadWeeklyPlanLinks, type WeeklyPlanTopicLinks } from "@/lib/weeklyPlanLinkRead";
import { loadWeeklyPlanTopicAccess, loadWeeklyPlanTopicPersonIds } from "@/lib/weeklyPlanRead";

const NOT_SIGNED_IN = "Not signed in.";
const NOT_ALLOWED = "Weekly Planning isn't available to you.";
const WEEK_REFUSED = "That week can't be changed here.";
const NOTE_NOT_ALLOWED = "You can't change that topic's notes.";
const LINK_NOT_ALLOWED = "You can't change that topic's links.";
const TARGET_NOT_ALLOWED = "You can't add that to this topic.";
const PREP_NOT_ALLOWED = "You can't plan prep on that topic.";
const PREP_EVENT_INVALID = "That prep event couldn't be found. Try again.";
const PREP_MEALS_INVALID = "Pick at least one meal from this week to prep.";

type ActionResult = { error?: string };

/** The one guard: a signed-in person who may use Weekly Planning, with the active adults. */
async function guard(): Promise<{ user: VerifiedUser; adultIds: string[] } | { error: string }> {
  const user = await getVerifiedUser();
  if (!user) return { error: NOT_SIGNED_IN };
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) return { error: NOT_ALLOWED };
  const adults = await loadHouseholdAdults();
  return { user, adultIds: adults.map((adult) => adult.id) };
}

function refreshWeeklyPlanViews() {
  revalidatePath("/weekly-planning", "layout");
}

/** Make every topic of the suggested list. Refused if any topic already exists. */
export async function setUpWeeklyPlan(): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const result = await setupWeeklyPlanFromTemplate({ createdById: allowed.user.userId, adultIds: allowed.adultIds });
  if ("error" in result) return { error: result.error };

  refreshWeeklyPlanViews();
  return {};
}

export async function addWeeklyPlanTopic(raw: unknown): Promise<ActionResult & { id?: string }> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const checked = validateTopicInput(raw, allowed.adultIds);
  if ("error" in checked) return { error: checked.error };

  const { id } = await createWeeklyPlanTopic({ createdById: allowed.user.userId, value: checked.value });
  refreshWeeklyPlanViews();
  return { id };
}

export async function editWeeklyPlanTopic(id: string, raw: unknown): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  if (typeof id !== "string") return { error: TOPIC_INVALID };
  const checked = validateTopicInput(raw, allowed.adultIds, await loadWeeklyPlanTopicPersonIds(id));
  if ("error" in checked) return { error: checked.error };

  const result = await updateWeeklyPlanTopic(id, checked.value);
  if ("error" in result) return { error: result.error };

  refreshWeeklyPlanViews();
  return {};
}

/** Who is on a topic, from the "Who's on these?" chips. */
export async function setWeeklyPlanPeople(id: string, personIds: unknown): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  if (typeof id !== "string") return { error: TOPIC_INVALID };
  const checked = validateTopicPeople(personIds, allowed.adultIds, await loadWeeklyPlanTopicPersonIds(id));
  if ("error" in checked) return { error: checked.error };

  const result = await setWeeklyPlanTopicPeople(id, checked.personIds);
  if ("error" in result) return { error: result.error };

  refreshWeeklyPlanViews();
  return {};
}

export async function reorderWeeklyPlanArea(area: unknown, ids: unknown): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const lifeArea = toLifeArea(area);
  if (!lifeArea) return { error: TOPIC_AREA_INVALID };
  if (!Array.isArray(ids) || !ids.every((topicId) => typeof topicId === "string")) return { error: TOPIC_INVALID };

  const result = await reorderWeeklyPlanTopics(lifeArea, ids as string[]);
  if ("error" in result) return { error: result.error };

  refreshWeeklyPlanViews();
  return {};
}

/** One tap, no confirmation. The topic keeps its row; Restore brings it back. */
export async function archiveWeeklyPlanTopicAction(id: string): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  if (typeof id !== "string") return { error: TOPIC_INVALID };
  const result = await archiveWeeklyPlanTopic(id);
  if ("error" in result) return { error: result.error };

  refreshWeeklyPlanViews();
  return {};
}

export async function restoreWeeklyPlanTopicAction(id: string): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  if (typeof id !== "string") return { error: TOPIC_INVALID };
  const result = await restoreWeeklyPlanTopic(id);
  if ("error" in result) return { error: result.error };

  refreshWeeklyPlanViews();
  return {};
}

/** The week a session action names (this week or next, a strict Monday), as the stored instant; null when it is anything else. */
function sessionWeekInstant(raw: unknown): Date | null {
  const week = parseSessionWeek(raw, householdToday(new Date())!);
  return week ? weekStartInstant(week) : null;
}

/** The submitted object's field, or undefined when the submission is not an object. */
function field(raw: unknown, name: string): unknown {
  return typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>)[name] : undefined;
}

/** Save a topic's review and/or plan (on blur and on Back, Next and Finish): only the boxes sent are written. */
export async function saveWeeklyPlanNote(raw: { topicId: string; week: string; review?: string; plan?: string }): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const weekStart = sessionWeekInstant(field(raw, "week"));
  if (!weekStart) return { error: WEEK_REFUSED };
  const topicId = field(raw, "topicId");
  if (typeof topicId !== "string") return { error: TOPIC_INVALID };
  const text = validateNoteText(raw);
  if ("error" in text) return { error: text.error };

  const topic = await loadWeeklyPlanTopicAccess(topicId);
  if (!topic) return { error: TOPIC_GONE };
  const viewerId = allowed.user.userId;
  const noteKey = noteKeyFor(topic.sharing, viewerId);
  if (!canWriteNote(topic, noteKey, viewerId)) return { error: NOTE_NOT_ALLOWED };

  const result = await upsertWeeklyPlanNote({ topicId, weekStart, noteKey, ...text });
  if ("error" in result) return { error: result.error };
  return {};
}

/** Tick or untick the viewer's own Recommit on a topic. Saved at once. */
export async function setWeeklyPlanRecommitAction(raw: { topicId: string; week: string; recommitted: boolean }): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const weekStart = sessionWeekInstant(field(raw, "week"));
  if (!weekStart) return { error: WEEK_REFUSED };
  const topicId = field(raw, "topicId");
  const recommitted = field(raw, "recommitted");
  if (typeof topicId !== "string" || typeof recommitted !== "boolean") return { error: TOPIC_INVALID };

  const topic = await loadWeeklyPlanTopicAccess(topicId);
  if (!topic) return { error: TOPIC_GONE };
  const userId = allowed.user.userId;
  if (!canRecommit(topic, userId)) return { error: NOTE_NOT_ALLOWED };

  const result = await setWeeklyPlanRecommit({ topicId, weekStart, userId, recommitted });
  if ("error" in result) return { error: result.error };
  return {};
}

/** Remember the step the person is on. */
export async function saveWeeklyPlanStep(raw: { week: string; topicId: string }): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const weekStart = sessionWeekInstant(field(raw, "week"));
  if (!weekStart) return { error: WEEK_REFUSED };
  const topicId = field(raw, "topicId");
  if (typeof topicId !== "string") return { error: TOPIC_INVALID };

  const topic = await loadWeeklyPlanTopicAccess(topicId);
  if (!topic) return { error: TOPIC_GONE };
  const userId = allowed.user.userId;
  if (!isTopicPerson(userId, topic.personIds) || topic.archived) return { error: NOTE_NOT_ALLOWED };

  await setWeeklyPlanSessionStep({ userId, weekStart, topicId, topicCount: await countWeeklyPlanSteps(userId) });
  return {};
}

/** Mark the person's session for the week finished. */
export async function finishWeeklyPlanWeek(raw: { week: string }): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const weekStart = sessionWeekInstant(field(raw, "week"));
  if (!weekStart) return { error: WEEK_REFUSED };

  const userId = allowed.user.userId;
  await finishWeeklyPlanSession({ userId, weekStart, topicCount: await countWeeklyPlanSteps(userId) });
  refreshWeeklyPlanViews();
  return {};
}

/** The topic's links as the viewer reads them now, for the step to redraw with. */
async function freshLinks(user: VerifiedUser, topicId: string, week: CalendarDate): Promise<WeeklyPlanTopicLinks> {
  const today = householdToday(new Date())!;
  return (await loadWeeklyPlanLinks(user, [topicId], week, today))[topicId];
}

/** The planning week a link action names (this week or next, a strict Monday), as a day; null when it is anything else. */
function sessionWeekDay(raw: unknown): CalendarDate | null {
  return parseSessionWeek(raw, householdToday(new Date())!);
}

/** Link one of the viewer's goals or habits to a topic. The target is checked again here, never trusted from the picker. */
export async function linkWeeklyPlanItem(raw: { topicId: string; week: string; goalId?: string; habitId?: string }): Promise<ActionResult & { links?: WeeklyPlanTopicLinks }> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const week = sessionWeekDay(field(raw, "week"));
  if (!week) return { error: WEEK_REFUSED };
  const topicId = field(raw, "topicId");
  if (typeof topicId !== "string") return { error: TOPIC_INVALID };
  const target = validateLinkTarget(raw);
  if ("error" in target) return { error: target.error };

  const topic = await loadWeeklyPlanTopicAccess(topicId);
  if (!topic) return { error: TOPIC_GONE };
  const user = allowed.user;
  const linkKey = linkKeyFor(topic.sharing, user.userId);
  if (!canWriteLink(topic, linkKey, user.userId)) return { error: LINK_NOT_ALLOWED };

  if ("goalId" in target) {
    const goal = await loadWeeklyPlanGoalToPick(target.goalId);
    if (!goal) return { error: GOAL_GONE };
    if (!canPickGoal(goal, user, topic.sharing)) return { error: TARGET_NOT_ALLOWED };
  } else {
    const habit = await loadWeeklyPlanHabitToPick(target.habitId);
    if (!habit) return { error: HABIT_GONE };
    if (!canPickHabit(habit, user, topic.sharing)) return { error: TARGET_NOT_ALLOWED };
  }

  const result = await addWeeklyPlanLink({ topicId, linkKey, ...target });
  if ("error" in result) return { error: result.error };
  return { links: await freshLinks(user, topicId, week) };
}

/** Remove a link: only the link row goes, never the goal or the habit. */
export async function unlinkWeeklyPlanItem(raw: { linkId: string; week: string }): Promise<ActionResult & { links?: WeeklyPlanTopicLinks }> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const week = sessionWeekDay(field(raw, "week"));
  if (!week) return { error: WEEK_REFUSED };
  const linkId = field(raw, "linkId");
  if (typeof linkId !== "string") return { error: TOPIC_INVALID };

  // A link already gone (another phone removed it) is a success with nothing to redraw.
  const link = await loadWeeklyPlanLinkOwner(linkId);
  if (!link) return {};
  const topic = await loadWeeklyPlanTopicAccess(link.topicId);
  if (!topic) return { error: TOPIC_GONE };
  const user = allowed.user;
  if (!canWriteLink(topic, link.linkKey, user.userId)) return { error: LINK_NOT_ALLOWED };

  await removeWeeklyPlanLink(linkId);
  return { links: await freshLinks(user, link.topicId, week) };
}

/**
 * Remember a prep event the viewer just made from the Meals step (mission 98):
 * the event itself is made by `createCalendarEvent` (so it syncs like any other);
 * this records that it belongs to this topic and week, so the step can list it.
 * Skips the refresh for the same reason note saves do.
 */
export async function recordWeeklyPlanPrep(raw: { topicId: string; week: string; eventId: string; mealKeys: string[] }): Promise<ActionResult> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const week = parseSessionWeek(field(raw, "week"), householdToday(new Date())!);
  if (!week) return { error: WEEK_REFUSED };
  const topicId = field(raw, "topicId");
  const eventId = field(raw, "eventId");
  if (typeof topicId !== "string" || typeof eventId !== "string") return { error: TOPIC_INVALID };

  const topic = await loadWeeklyPlanTopicAccess(topicId);
  if (!topic) return { error: TOPIC_GONE };
  const userId = allowed.user.userId;
  if (!canRecordPrep(topic, userId)) return { error: PREP_NOT_ALLOWED };

  const event = await db.calendarEvent.findUnique({ where: { id: eventId }, select: { createdById: true } });
  if (!event || event.createdById !== userId) return { error: PREP_EVENT_INVALID };

  const mealKeys = parseMealKeys(field(raw, "mealKeys"), week);
  if (!mealKeys) return { error: PREP_MEALS_INVALID };

  const result = await recordWeeklyPlanAdd({ topicId, weekStart: weekStartInstant(week), userId, kind: "event", refId: eventId, mealKeys });
  if ("error" in result) return { error: result.error };
  return {};
}
