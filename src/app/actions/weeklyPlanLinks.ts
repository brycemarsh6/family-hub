"use server";

// Server Actions for what a Weekly Planning topic links (mission 97), moved out
// of weeklyPlan.ts in mission 100 so that file stays under its size cap. Each
// export is a real public POST endpoint and opens with the same guard as the
// topic actions: signed in, then `canUseWeeklyPlanning` (an adult, never the
// Tablet, owner copy only). The links never need the household's adults, so the
// guard here skips that read. Link actions skip `revalidatePath` (the pages are
// `force-dynamic` and the browser already holds the state): they return the
// topic's fresh links and the step redraws itself.

import { getVerifiedUser, type VerifiedUser } from "@/lib/dal";
import { isOwnerCopy } from "@/lib/copyConfig";
import { householdToday } from "@/lib/assistant/today";
import type { CalendarDate } from "@/lib/householdDate";
import { canPickGoal, canPickHabit, canReadLink, canUseWeeklyPlanning, canWriteLink, linkKeyFor, validateLinkTarget, TOPIC_INVALID } from "@/lib/weeklyPlanAccess";
import { parseSessionWeek } from "@/lib/weeklyPlanWeek";
import { GOAL_GONE, HABIT_GONE, TOPIC_GONE, addWeeklyPlanLink, removeWeeklyPlanLink } from "@/lib/weeklyPlanWrites";
import { loadWeeklyPlanGoalToPick, loadWeeklyPlanHabitToPick, loadWeeklyPlanLinkOwner, loadWeeklyPlanLinks, type WeeklyPlanTopicLinks } from "@/lib/weeklyPlanLinkRead";
import { loadWeeklyPlanTopicAccess } from "@/lib/weeklyPlanRead";

const NOT_SIGNED_IN = "Not signed in.";
const NOT_ALLOWED = "Weekly Planning isn't available to you.";
const WEEK_REFUSED = "That week can't be changed here.";
const LINK_NOT_ALLOWED = "You can't change that topic's links.";
const TARGET_NOT_ALLOWED = "You can't add that to this topic.";

type ActionResult = { error?: string };

/** The guard for the link actions: a signed-in person who may use Weekly Planning. */
async function guard(): Promise<{ user: VerifiedUser } | { error: string }> {
  const user = await getVerifiedUser();
  if (!user) return { error: NOT_SIGNED_IN };
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) return { error: NOT_ALLOWED };
  return { user };
}

/** The submitted object's field, or undefined when the submission is not an object. */
function field(raw: unknown, name: string): unknown {
  return typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>)[name] : undefined;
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
 * The topic's links as the viewer reads them now, after the step changed a goal
 * or a habit elsewhere (a check-in, a goal edit, a target change, a plan made
 * under a goal): the links themselves did not change, what they show did. The
 * viewer must be able to read the topic's current key; changes nothing.
 */
export async function refreshWeeklyPlanLinks(raw: { topicId: string; week: string }): Promise<ActionResult & { links?: WeeklyPlanTopicLinks }> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const week = sessionWeekDay(field(raw, "week"));
  if (!week) return { error: WEEK_REFUSED };
  const topicId = field(raw, "topicId");
  if (typeof topicId !== "string") return { error: TOPIC_INVALID };

  const topic = await loadWeeklyPlanTopicAccess(topicId);
  if (!topic) return { error: TOPIC_GONE };
  const user = allowed.user;
  if (!canReadLink(topic, linkKeyFor(topic.sharing, user.userId), user.userId)) return { error: LINK_NOT_ALLOWED };

  return { links: await freshLinks(user, topicId, week) };
}
