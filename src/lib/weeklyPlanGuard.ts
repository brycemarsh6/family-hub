import "server-only";

import { getVerifiedUser, type VerifiedUser } from "@/lib/dal";
import { isOwnerCopy } from "@/lib/copyConfig";
import { loadHouseholdAdults } from "@/lib/householdPeople";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";

// The one guard for every Weekly Planning action (moved out of
// src/app/actions/weeklyPlan.ts in mission 101 so a second action file can
// share it): a signed-in person who may use Weekly Planning.

const NOT_SIGNED_IN = "Not signed in.";
const NOT_ALLOWED = "Weekly Planning isn't available to you.";

/** What every Weekly Planning action file says when the week asked for can't be changed. */
export const WEEK_REFUSED = "That week can't be changed here.";

/** The one guard: a signed-in person who may use Weekly Planning, with the active adults. */
export async function weeklyPlanGuard(): Promise<{ user: VerifiedUser; adultIds: string[] } | { error: string }> {
  const user = await getVerifiedUser();
  if (!user) return { error: NOT_SIGNED_IN };
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) return { error: NOT_ALLOWED };
  const adults = await loadHouseholdAdults();
  return { user, adultIds: adults.map((adult) => adult.id) };
}
