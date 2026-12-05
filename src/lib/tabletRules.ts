// What the kitchen tablet (role "device") may do beyond what every signed-in
// login can. One named check per rule, on purpose: mission 39 decision 10
// plans a per-login permissions page later, and each of these becomes one
// switch there without anyone hunting through action files for the
// scattered `role === "device"` tests.
//
// Pure functions over plain values, so they are unit-tested without a
// database (tabletRules.test.ts).

import type { Role } from "./constants";

/**
 * The tablet may check off any task, not only ones it is assigned to (a
 * device is never a TaskPerson). It only ever adds `device` to the people
 * who may: a kid still needs to be on the task. The tablet may also undo a
 * completion within TASK_UNDO_WINDOW_MS (taskUndoRules.ts); past that window
 * un-completing stays a parent's job.
 */
export function tabletMayCompleteAnyTask(role: Role): boolean {
  return role === "device";
}

/**
 * The tablet may open the Wall tablet page and change its settings and its
 * start page (Bryce, 2026-11-10, mission 64). Parents and admins may too, by
 * the manager rule; this adds only `device`.
 */
export function tabletMayChangeWallTablet(role: Role): boolean {
  return role === "device";
}

/**
 * The tablet may redeem a reward for anyone (Bryce, 2026-11-25, mission 82).
 * The PIN step is added by `redeemGate` in rewardGates.ts, not here.
 */
export function tabletMayRedeemRewards(role: Role): boolean {
  return role === "device";
}

/**
 * The tablet may add, edit and delete rewards and their costs (Bryce,
 * 2026-11-25, mission 82). `manageGate` in rewardGates.ts puts the PIN in
 * front of it. Tablet habit star values are parked for a later PR: today the
 * tablet cannot open the habit editor at all.
 */
export function tabletMayManageRewards(role: Role): boolean {
  return role === "device";
}

/** The tablet may add a wish (a reward with no cost) for anyone, with no PIN (Bryce, 2026-11-25). */
export function tabletMayAddWishes(role: Role): boolean {
  return role === "device";
}

/**
 * The tablet may rearrange, resize, add and remove tiles on its own dashboard
 * (Bryce, 2026-12-01, mission 112). It saves to its own table, never to a
 * person's phone layout; `saveDashboardLayout` still refuses the device.
 */
export function tabletMayCustomizeDashboard(role: Role): boolean {
  return role === "device";
}

/**
 * The tablet may change its own permissions, the switch that asks for the
 * parent PIN before Customize (Bryce, 2026-12-01, mission 113). Parents and
 * admins may too, by the manager rule; this adds only `device`. The PIN step
 * is added by `tabletPermissionsGate` in tabletGates.ts, not here.
 */
export function tabletMayChangePermissions(role: Role): boolean {
  return role === "device";
}

/**
 * The tablet may choose who is viewing: tap a face, which sets the lens that
 * shows that person's dashboard and non-private things (mission 114). Not a
 * sign-in; it only ever narrows what the tablet shows.
 */
export function tabletMayChooseViewer(role: Role): boolean {
  return role === "device";
}

/**
 * The tablet may change which people get a face (mission 114). Parents and
 * admins may too, by the manager rule; this adds only `device`.
 */
export function tabletMayChangeFaces(role: Role): boolean {
  return role === "device";
}

/**
 * The tablet may change anyone's Habits look (Bryce, plan question 3,
 * 2026-12-04; mission 119). Parents and admins may too, by the manager rule;
 * this adds only `device`. Easy to tighten here.
 */
export function tabletMayChangeHabitLooks(role: Role): boolean {
  return role === "device";
}
