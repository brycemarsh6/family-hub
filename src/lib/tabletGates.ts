// The one answer to "may this login change the wall tablet's dashboard or its
// permissions, and does it need the parent PIN" (mission 113). Pure. It sits at
// the top of `src/lib/` because it combines rewards/access.ts,
// rewards/pinPolicy.ts and tabletRules.ts, which `src/lib/rewards/` may not
// import (the rewardGates.ts precedent). Actions call it before every write.

import type { Role } from "./constants";
import { canSetRewardPin } from "./rewards/access";
import { pinGate } from "./rewards/pinPolicy";
import type { Gate } from "./rewardGates";
import { tabletMayChangePermissions, tabletMayCustomizeDashboard } from "./tabletRules";

/** Customize on the tablet: only the tablet saves its layout; it is asked for the PIN when the switch is on. */
export function tabletCustomizeGate(role: Role, state: { customizeNeedsPin: boolean; pinSet: boolean }): Gate {
  if (tabletMayCustomizeDashboard(role)) return pinGate(true, state.customizeNeedsPin, state.pinSet);
  return "no";
}

/**
 * The tablet's permissions card: a parent or admin is never asked; the tablet
 * is asked for the PIN. With no PIN set there is nothing to protect, so the
 * tablet is let in (and the switch cannot be turned on); anyone else is refused.
 */
export function tabletPermissionsGate(role: Role, pinSet: boolean): Gate {
  if (canSetRewardPin(role)) return "open";
  if (tabletMayChangePermissions(role)) return pinSet ? "pin" : "open";
  return "no";
}
