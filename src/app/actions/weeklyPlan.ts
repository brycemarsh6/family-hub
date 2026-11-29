"use server";

// Server Actions for Weekly Planning's topics (mission 95). Each export is a
// real public POST endpoint, so each one opens with its own guard: signed in,
// then `canUseWeeklyPlanning` (an adult, never the Tablet, owner copy only),
// then the household's active adults (who may be on a topic). The rules live in
// src/lib/weeklyPlanAccess.ts and the writes in src/lib/weeklyPlanWrites.ts;
// this file adds the session and the page refresh.

import { revalidatePath } from "next/cache";
import { getVerifiedUser, type VerifiedUser } from "@/lib/dal";
import { isOwnerCopy } from "@/lib/copyConfig";
import { loadHouseholdAdults } from "@/lib/householdPeople";
import { toLifeArea } from "@/lib/goalVocabulary";
import { canUseWeeklyPlanning, validateTopicInput, validateTopicPeople, TOPIC_AREA_INVALID, TOPIC_INVALID } from "@/lib/weeklyPlanAccess";
import {
  archiveWeeklyPlanTopic,
  createWeeklyPlanTopic,
  reorderWeeklyPlanTopics,
  restoreWeeklyPlanTopic,
  setWeeklyPlanTopicPeople,
  setupWeeklyPlanFromTemplate,
  updateWeeklyPlanTopic,
} from "@/lib/weeklyPlanWrites";
import { loadWeeklyPlanTopicPersonIds } from "@/lib/weeklyPlanRead";

const NOT_SIGNED_IN = "Not signed in.";
const NOT_ALLOWED = "Weekly Planning isn't available to you.";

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
