// Who may see and change a Quick List (Quick Lists L1). Pure: no `server-only`,
// no database, so the Server Actions, the reader, the writes and the sheets
// all ask the same functions.
//
// A shared list (`isPrivate` false) belongs to the whole family: every login,
// kids and the Tablet included, sees and changes it. A private list belongs
// to its maker alone: admins, the Tablet and Winnie never see it, and when
// the maker's account is gone (`createdById` null) no one does. Only a parent
// or an admin may make a list private.
//
// The tablet lens (mission 114): `throughTablet` marks a viewer who is a
// person's id on the shared wall tablet. It sees no private list at all, not
// even that person's own, so a face on the tablet never shows what the person
// keeps private.

import { MANAGER_ROLES } from "../constants";

export type ListViewer = { userId: string; role: string; throughTablet?: true };

/** The two columns every access question is about. */
export type ListAccessRow = { isPrivate: boolean; createdById: string | null };

/** True when the viewer may see this list, and so may change it too. */
export function canSeeList(list: ListAccessRow, viewer: ListViewer): boolean {
  if (!list.isPrivate) return true;
  if (viewer.throughTablet) return false;
  return list.createdById !== null && list.createdById === viewer.userId;
}

/** Only a parent or an admin may make a list private. */
export function canUsePrivate(role: string): boolean {
  return (MANAGER_ROLES as readonly string[]).includes(role);
}

/** Whether the form shows the Private switch: a new list (`null`), or a list the viewer made. */
export function showsPrivateSwitch(viewer: ListViewer, list: ListAccessRow | null): boolean {
  if (!canUsePrivate(viewer.role)) return false;
  return list === null || (list.createdById !== null && list.createdById === viewer.userId);
}

/**
 * The server's test on a Private value a form sent: `true` when the list may
 * end up with `nextPrivate`. Leaving it as it is always passes (the caller has
 * already checked `canSeeList`); turning it on needs the switch.
 */
export function mayChangePrivacy(viewer: ListViewer, list: ListAccessRow | null, nextPrivate: boolean): boolean {
  if (list && list.isPrivate === nextPrivate) return true;
  if (!nextPrivate) return true;
  return showsPrivateSwitch(viewer, list);
}

/** Whether a private snapshot may come back private: the viewer is its maker and may still use Private. */
export function mayRestorePrivate(viewer: ListViewer, makerId: string | null): boolean {
  return canUsePrivate(viewer.role) && makerId !== null && makerId === viewer.userId;
}

/**
 * The where-clause for every query that returns lists: shared ones, and the
 * viewer's own private ones. Through the tablet lens, shared ones only, kept
 * in the same `OR` shape so the type matches what every caller already
 * expects and never differs from the runtime value.
 */
export function visibleListsWhere(viewer: ListViewer) {
  if (viewer.throughTablet) return { OR: [{ isPrivate: false }] };
  return {
    OR: [{ isPrivate: false }, { isPrivate: true, createdById: viewer.userId }],
  };
}
