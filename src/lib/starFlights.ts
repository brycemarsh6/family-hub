// What a tap pays, for the star flight (mission 80). One rule, not a second
// one: the same diff the star bank's optimistic number uses. It lives at the
// top of `src/lib/` because it imports habitChanges.ts, which the rewards
// folder never does (docs/structure/rewards.md).

import { applyHabitChange, type HabitChange } from "./habitChanges";
import type { HabitRowState } from "./habitChanges";
import type { LateStars } from "./rewardVocabulary";
import { starDiff, type StarDiffRow } from "./rewards/starDiff";
import { biggestCelebration, type CelebrationSize } from "./habits/habitLook";

/** Per person, the stars `change` pays (positive) or takes back (negative) on these rows. */
export function starPayments<T extends HabitRowState & StarDiffRow>(rows: readonly T[], change: HabitChange, lateStars: LateStars): Record<string, number> {
  return starDiff(rows, applyHabitChange([...rows], change), lateStars);
}

/** Every positive amount made negative, the rest dropped: what a failed check hands back to the flight to cancel its rings. */
export function takeBackPayments(payments: Record<string, number>): Record<string, number> {
  const back: Record<string, number> = {};
  for (const [userId, amount] of Object.entries(payments)) if (amount > 0) back[userId] = -amount;
  return back;
}

/**
 * The people whose box a tap newly ticks (false to true), paid or not, so a
 * 0-star habit still has someone to celebrate. A habit id counts once, like
 * `starDiff`; an uncheck, skip or anything else that ticks nobody gives [].
 */
export function checkedPeople<T extends HabitRowState & StarDiffRow>(rows: readonly T[], change: HabitChange): string[] {
  const after = new Map<string, T>();
  for (const row of applyHabitChange([...rows], change)) if (!after.has(row.id)) after.set(row.id, row);
  const people: string[] = [];
  const counted = new Set<string>();
  for (const before of rows) {
    if (counted.has(before.id)) continue;
    counted.add(before.id);
    const now = after.get(before.id);
    if (!now) continue;
    const wasDone = new Map(before.participants.map((p) => [p.userId, p.done]));
    for (const member of now.participants) {
      if (member.done && !(wasDone.get(member.userId) ?? false) && !people.includes(member.userId)) people.push(member.userId);
    }
  }
  return people;
}

/**
 * The people whose box a tap newly unticks (true to false). A habit id counts
 * once, like `checkedPeople`; a check or anything else that unticks nobody gives [].
 */
export function uncheckedPeople<T extends HabitRowState & StarDiffRow>(rows: readonly T[], change: HabitChange): string[] {
  const after = new Map<string, T>();
  for (const row of applyHabitChange([...rows], change)) if (!after.has(row.id)) after.set(row.id, row);
  const people: string[] = [];
  const counted = new Set<string>();
  for (const before of rows) {
    if (counted.has(before.id)) continue;
    counted.add(before.id);
    const now = after.get(before.id);
    if (!now) continue;
    const isDone = new Map(now.participants.map((p) => [p.userId, p.done]));
    for (const member of before.participants) {
      if (member.done && !(isDone.get(member.userId) ?? true) && !people.includes(member.userId)) people.push(member.userId);
    }
  }
  return people;
}

/** What both rules below start from: a person's size ("small" when none is known), who was paid, and everyone checked or paid. */
function celebrated(input: { payments: Record<string, number>; checked: readonly string[]; sizes: Record<string, CelebrationSize> }) {
  const sizeOf = (userId: string): CelebrationSize => input.sizes[userId] ?? "small";
  const paid = Object.entries(input.payments).filter(([, amount]) => amount > 0).map(([userId]) => userId);
  const checkedOrPaid = [...new Set([...input.checked, ...paid])];
  return { sizeOf, paid, checkedOrPaid };
}

/**
 * Who a tap celebrates and how (mission 122): the size follows the person
 * whose habit was checked. `fly` is everyone paid a positive amount whose size
 * is not off (the ring of stars); `big` is everyone checked or paid whose size
 * is big (a 0-star check still plays Big). A person with no size counts as
 * "small", as before. `enabled` is false only for the tablet's own Off: both
 * lists are then empty.
 */
export function celebrationPlan(input: {
  payments: Record<string, number>;
  checked: readonly string[];
  sizes: Record<string, CelebrationSize>;
  enabled: boolean;
}): { fly: string[]; big: string[] } {
  if (!input.enabled) return { fly: [], big: [] };
  const { sizeOf, paid, checkedOrPaid } = celebrated(input);
  const fly = paid.filter((userId) => sizeOf(userId) !== "off");
  const big = checkedOrPaid.filter((userId) => sizeOf(userId) === "big");
  return { fly, big };
}

/**
 * The people one centred Big overlay names (question 9: the biggest plays and
 * names everyone). Everyone celebrated (checked or paid, not off) who has no
 * overlay of their own; empty unless the biggest of them is big.
 */
export function centredPeople(input: {
  payments: Record<string, number>;
  checked: readonly string[];
  sizes: Record<string, CelebrationSize>;
  enabled: boolean;
  ownOverlay: readonly string[];
}): string[] {
  if (!input.enabled) return [];
  const { sizeOf, checkedOrPaid } = celebrated(input);
  const people = checkedOrPaid.filter((userId) => sizeOf(userId) !== "off" && !input.ownOverlay.includes(userId));
  return biggestCelebration(people.map(sizeOf)) === "big" ? people : [];
}
