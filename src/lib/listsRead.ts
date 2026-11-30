import "server-only";

// Quick Lists' one reader (L1). Every query that returns lists filters by the
// viewer here, from `visibleListsWhere` (and `canSeeList` on a single list), so
// a page never has to remember to. No auth and no revalidation: the page that
// calls it guards. Stored color and icon are repaired by the narrowers.

import { db } from "@/lib/db";
import { canSeeList, visibleListsWhere, type ListViewer } from "./lists/access";
import { toListColor, toListIcon, type ListColor, type ListIcon } from "./lists/listLook";

export type ListSummary = {
  id: string;
  name: string;
  color: ListColor;
  icon: ListIcon;
  isPrivate: boolean;
  createdById: string | null;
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

const ORDER = [{ sortOrder: "asc" }, { createdAt: "asc" }] as const;

/** The lists the viewer may see, in order, each with how many items are left. */
export async function loadListsForViewer(viewer: ListViewer): Promise<ListSummary[]> {
  const rows = await db.quickList.findMany({
    where: visibleListsWhere(viewer),
    orderBy: [...ORDER],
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
  return rows.map(({ _count, color, icon, ...row }) => ({
    ...row,
    color: toListColor(color),
    icon: toListIcon(icon),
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
        orderBy: [...ORDER],
        select: { id: true, text: true, note: true, checkedAt: true, checkedById: true, sortOrder: true, createdAt: true },
      },
    },
  });
  if (!row || !canSeeList(row, viewer)) return null;
  return { ...row, color: toListColor(row.color), icon: toListIcon(row.icon) };
}
