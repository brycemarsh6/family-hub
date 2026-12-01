import "server-only";

// Quick Lists' one reader (L1). Every query that returns lists filters by the
// viewer here, from `visibleListsWhere` (and `canSeeList` on a single list), so
// a page never has to remember to. No auth and no revalidation: the page that
// calls it guards. Stored color and icon are repaired by the narrowers.

import { db } from "@/lib/db";
import { canSeeList, showsPrivateSwitch, visibleListsWhere, type ListViewer } from "./lists/access";
import { LIST_ROW_ORDER } from "./lists/listRules";
import { toListColor, toListIcon, type ListColor, type ListIcon } from "./lists/listLook";

export type ListSummary = {
  id: string;
  name: string;
  color: ListColor;
  icon: ListIcon;
  isPrivate: boolean;
  canMakePrivate: boolean;
  itemsLeft: number;
};

export type ListItemRow = {
  id: string;
  text: string;
  note: string | null;
  checkedAt: Date | null;
  checkedById: string | null;
  sortOrder: number;
  createdAt: Date;
};

export type ListDetail = Omit<ListSummary, "itemsLeft"> & { items: ListItemRow[] };

/** The lists the viewer may see, in order, each with how many items are left. */
export async function loadListsForViewer(viewer: ListViewer): Promise<ListSummary[]> {
  const rows = await db.quickList.findMany({
    where: visibleListsWhere(viewer),
    orderBy: [...LIST_ROW_ORDER],
    select: {
      id: true,
      name: true,
      color: true,
      icon: true,
      isPrivate: true,
      createdById: true,
      _count: { select: { items: { where: { checkedAt: null } } } },
    },
  });
  return rows.map(({ _count, color, icon, createdById, ...row }) => ({
    ...row,
    color: toListColor(color),
    icon: toListIcon(icon),
    canMakePrivate: showsPrivateSwitch(viewer, { isPrivate: row.isPrivate, createdById }),
    itemsLeft: _count.items,
  }));
}

/** One list with its items, or null when it is unknown or hidden from the viewer. */
export async function loadListForViewer(viewer: ListViewer, id: string): Promise<ListDetail | null> {
  const row = await db.quickList.findFirst({
    where: { AND: [{ id }, visibleListsWhere(viewer)] },
    select: {
      id: true,
      name: true,
      color: true,
      icon: true,
      isPrivate: true,
      createdById: true,
      items: {
        orderBy: [...LIST_ROW_ORDER],
        select: { id: true, text: true, note: true, checkedAt: true, checkedById: true, sortOrder: true, createdAt: true },
      },
    },
  });
  if (!row || !canSeeList(row, viewer)) return null;
  // The maker's id stays on the server: the client gets only the booleans it needs.
  const { createdById, ...rest } = row;
  return {
    ...rest,
    color: toListColor(row.color),
    icon: toListIcon(row.icon),
    canMakePrivate: showsPrivateSwitch(viewer, { isPrivate: row.isPrivate, createdById }),
  };
}

/**
 * The open items of the chosen lists, for a dashboard tile: one read, filtered
 * by the viewer like every other, so a list the viewer cannot see never
 * appears in the result. A list with nothing open maps to [].
 */
export async function loadListTileItems(
  viewer: ListViewer,
  ids: string[],
): Promise<Record<string, { id: string; text: string; note: string | null }[]>> {
  if (ids.length === 0) return {};
  const rows = await db.quickList.findMany({
    where: { AND: [{ id: { in: ids } }, visibleListsWhere(viewer)] },
    select: {
      id: true,
      items: { where: { checkedAt: null }, orderBy: [...LIST_ROW_ORDER], select: { id: true, text: true, note: true } },
    },
  });
  return Object.fromEntries(rows.map((row) => [row.id, row.items]));
}
