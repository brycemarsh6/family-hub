// The await half of a "Who's viewing" face tap (mission 115), apart from React
// so a node test can prove the outcome. Lives here, not in tabletFaces.ts,
// because server actions import that file and useOptimisticRun is "use client".

import { faceSwitchFailed } from "./tabletFaces";
import type { HouseholdPerson } from "./householdPeople";
import { settleAction } from "./useOptimisticRun";

/** Awaits the tap's action: null when it worked, else the warn line (a refusal and a thrown network failure read the same). */
export async function settleFaceTap(
  personId: string | null,
  faces: readonly HouseholdPerson[],
  action: () => Promise<{ error?: string }>,
): Promise<string | null> {
  let failed: string | null = null;
  await settleAction(action, () => {
    failed = faceSwitchFailed(personId, faces);
  });
  return failed;
}
