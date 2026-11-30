"use server";

// The Server Action for Weekly Planning's spouse feedback (mission 102), in its
// own file so weeklyPlan.ts stays under its size cap. It opens with the same
// local guard as weeklyPlanLinks.ts: signed in, then `canUseWeeklyPlanning` (an
// adult, never the Tablet, owner copy only). It skips `revalidatePath` (the note
// rule: the browser holds the state). The reply carries the other person's
// words only inside a "revealed" view (`spouseFeedbackView`); an error carries
// no view at all.

import { getVerifiedUser, type VerifiedUser } from "@/lib/dal";
import { isOwnerCopy } from "@/lib/copyConfig";
import { householdToday } from "@/lib/assistant/today";
import { TOPIC_INVALID, canUseWeeklyPlanning, canWriteFeedback, feedbackSpouseId, validateFeedbackText, type SpouseFeedbackView } from "@/lib/weeklyPlanAccess";
import { parseSessionWeek, weekStartInstant } from "@/lib/weeklyPlanWeek";
import { TOPIC_GONE } from "@/lib/weeklyPlanWrites";
import { loadWeeklyPlanTopicAccess } from "@/lib/weeklyPlanRead";
import { upsertWeeklyPlanFeedback } from "@/lib/weeklyPlanFeedbackWrites";
import { loadSpouseFeedbackView } from "@/lib/weeklyPlanFeedbackRead";

const NOT_SIGNED_IN = "Not signed in.";
const NOT_ALLOWED = "Weekly Planning isn't available to you.";
const WEEK_REFUSED = "That week can't be changed here.";
const FEEDBACK_NOT_ALLOWED = "You can't write feedback on that topic.";

/** The guard for the feedback action: a signed-in person who may use Weekly Planning. */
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

/** Save the viewer's feedback about their spouse for a planning week, and hand back what of the spouse's they may now read. */
export async function saveWeeklyPlanFeedback(raw: { topicId: string; week: string; wins: string[]; improve: string }): Promise<{ error?: string; view?: SpouseFeedbackView }> {
  const allowed = await guard();
  if ("error" in allowed) return { error: allowed.error };

  const week = parseSessionWeek(field(raw, "week"), householdToday(new Date())!);
  if (!week) return { error: WEEK_REFUSED };
  const topicId = field(raw, "topicId");
  if (typeof topicId !== "string") return { error: TOPIC_INVALID };
  const text = validateFeedbackText(raw);
  if ("error" in text) return { error: text.error };

  const topic = await loadWeeklyPlanTopicAccess(topicId);
  if (!topic) return { error: TOPIC_GONE };
  const viewerId = allowed.user.userId;
  const aboutId = feedbackSpouseId(topic, viewerId);
  if (!aboutId || !canWriteFeedback(topic, viewerId, aboutId)) return { error: FEEDBACK_NOT_ALLOWED };

  const weekStart = weekStartInstant(week);
  const saved = await upsertWeeklyPlanFeedback({ topicId, weekStart, authorId: viewerId, aboutId, wins: text.wins, improve: text.improve });
  if ("error" in saved) return { error: saved.error };

  return { view: await loadSpouseFeedbackView(viewerId, topicId, aboutId, weekStart) };
}
