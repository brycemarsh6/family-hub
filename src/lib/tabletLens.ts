// The wall tablet's "who's viewing" lens (mission 114). Tapping a face sets a
// cookie naming a person; the dashboard then shows that person's tablet layout
// and that person's things. It is NOT a sign-in: the login stays the Tablet,
// and every write keeps the Tablet's rights. This file is the one pure place
// that decides whether a cookie is a valid lens and builds every loader's
// viewer for a login plus lens. The cookie is read in tabletLensRead.ts.
//
// The privacy rule: the lens must never show what the person keeps private.
// Each area has one explicit rule in the file that owns its privacy.

import type { Role } from "./constants";
import type { Viewer } from "./goals";
import type { HouseholdPerson } from "./householdPeople";
import type { HabitActor } from "./habits/types";
import type { ListViewer } from "./lists/access";
import { tabletMayChooseViewer } from "./tabletRules";

export const TABLET_VIEWING_COOKIE = "marshee_tablet_viewing";

/** A backstop only; the screensaver coming on clears the lens sooner. */
export const TABLET_VIEWING_MAX_AGE_SECONDS = 12 * 60 * 60;

export type LensPerson = HouseholdPerson;

/**
 * The person a cookie names, or null. Null unless the login may choose a
 * viewer (the Tablet) and the value is the id of someone in `faces` (an
 * active household person who has a face), so a deactivated, hidden or
 * unknown id never becomes a lens.
 */
export function lensFromCookie(role: Role, cookieValue: string | undefined, faces: readonly HouseholdPerson[]): LensPerson | null {
  if (!tabletMayChooseViewer(role)) return null;
  if (!cookieValue) return null;
  return faces.find((person) => person.id === cookieValue) ?? null;
}

export type DashboardReaders = {
  /** For loadDashboardHabits; null when no person's habits are shown (the Tablet with no lens). */
  habits: HabitActor | null;
  goals: Viewer;
  lists: ListViewer;
  calendar: HabitActor;
  /** Nudges, shout-outs and plan-the-day notes act as a person, so never under a lens. */
  personNotes: boolean;
  /** Whose habit a check-off under the lens is for; null when there is no lens. */
  logFor: string | null;
};

/**
 * The viewer every dashboard loader gets, for a login plus the lens.
 *
 * No lens: exactly what the page passed before the lens existed.
 *
 * Lens (only ever the Tablet): the viewer is built from the person's id but
 * can never see or do more than the Tablet already could.
 * - habits: role "device", and `canSeeHabit` hides every private habit from a
 *   device, even the person's own; `canLogFor` is the Tablet's existing right.
 * - goals: `throughTablet`, so `canSee` hides every private goal, `canEdit` is
 *   false and `canLog` is Together only (the Tablet's real rights).
 * - lists: `throughTablet`, so `canSeeList` and `visibleListsWhere` return
 *   shared lists only.
 * - calendar: role "device"; events and Tasks have no privacy field.
 * - personNotes false and logFor set: no note acts as the person.
 */
export function dashboardReaders(user: { userId: string; role: Role; isDevice: boolean }, lens: LensPerson | null): DashboardReaders {
  if (!lens) {
    return {
      habits: user.isDevice ? null : { userId: user.userId, role: user.role },
      goals: { userId: user.userId, isDevice: user.isDevice },
      lists: { userId: user.userId, role: user.role },
      calendar: { userId: user.userId, role: user.role },
      personNotes: !user.isDevice,
      logFor: null,
    };
  }
  return {
    habits: { userId: lens.id, role: "device" },
    goals: { userId: lens.id, isDevice: false, throughTablet: true },
    lists: { userId: lens.id, role: "device", throughTablet: true },
    calendar: { userId: lens.id, role: "device" },
    personNotes: false,
    logFor: lens.id,
  };
}

/**
 * The ONE "just that person" rule for a face's filters (mission 116, plan call
 * 1): with nothing saved for a face, everyone on the page but that face is
 * hidden. Order kept, no duplicates; a viewer not in the list hides everyone.
 */
export function lensStartingHidden(personIds: readonly string[], viewingId: string): string[] {
  return [...new Set(personIds)].filter((id) => id !== viewingId);
}
