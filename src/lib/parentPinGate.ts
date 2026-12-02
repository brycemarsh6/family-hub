import "server-only";

// Turns a gate (rewardGates.ts, tabletGates.ts) plus the sent PIN into "go
// ahead" or the refusal to return. Moved out of actions/rewards.ts in mission
// 113 so the wall tablet's permissions use the same PIN, the same wrong-try
// count and the same words. The PIN is checked on the server, on every call
// that needs it, and is never logged or sent back.

import type { Gate } from "./rewardGates";
import { checkRewardPin } from "./rewardWrites";
import { PIN_LOCKED_TITLE, PIN_NEEDED, PIN_NOT_SET_TITLE, PIN_WRONG, REWARD_PARENT_REFUSAL } from "./rewardVocabulary";

/**
 * What an action says back when it refuses. `pin` tells the pad what to do:
 * needed (no PIN was sent), wrong (clear the dots), locked (grey the keys; `lockMs`
 * is how long), notSet (no parent has set a PIN yet).
 */
export type PinRefusal = { error: string; pin?: "needed" | "wrong" | "locked" | "notSet"; lockMs?: number };

/** null means go ahead. `noWords` is what a "no" gate says (Rewards' own words by default). */
export async function passPinGate(gate: Gate, pin: unknown, noWords: string = REWARD_PARENT_REFUSAL): Promise<PinRefusal | null> {
  if (gate === "open") return null;
  if (gate === "no") return { error: noWords };
  if (gate === "noPin") return { error: PIN_NOT_SET_TITLE, pin: "notSet" };
  if (pin === undefined || pin === null || pin === "") return { error: PIN_NEEDED, pin: "needed" };
  const checked = await checkRewardPin(pin, new Date());
  if (checked.ok) return null;
  if (checked.reason === "wrong") return { error: PIN_WRONG, pin: "wrong" };
  if (checked.reason === "notSet") return { error: PIN_NOT_SET_TITLE, pin: "notSet" };
  return { error: PIN_LOCKED_TITLE, pin: "locked", lockMs: checked.lockMs };
}
