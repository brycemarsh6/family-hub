import "server-only";

import { db } from "@/lib/db";
import type { GroceryItem } from "@/generated/prisma/client";
import { categoryOrder } from "@/lib/constants";

// The one read of the shopping list, shared by the Assistant API
// (assistant/shoppingReads.ts) and the dashboard's Shopping widget.

export type ToBuyRow = { id: string; name: string; category: string; store: string | null };

/**
 * The Shopping page's row order: supermarket aisle (`categoryOrder`); rows in
 * one aisle keep the order they came in (the page reads them oldest first).
 * Pure. Returns a new list.
 */
export function sortToBuy<T extends { category: string }>(rows: T[]): T[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => categoryOrder(a.row.category) - categoryOrder(b.row.category) || a.index - b.index)
    .map(({ row }) => row);
}

/**
 * Rows for the Assistant API: unchecked first, then checked; within each,
 * supermarket order then name. `store: "none"` means rows with no store.
 */
export async function readShoppingRows(filter: { store?: string; checked?: boolean }): Promise<GroceryItem[]> {
  const rows = await db.groceryItem.findMany({
    where: {
      ...(filter.store === undefined ? {} : { store: filter.store === "none" ? null : filter.store }),
      ...(filter.checked === undefined ? {} : { checked: filter.checked }),
    },
  });
  rows.sort(
    (a, b) =>
      Number(a.checked) - Number(b.checked) ||
      categoryOrder(a.category) - categoryOrder(b.category) ||
      a.name.localeCompare(b.name),
  );
  return rows;
}

/**
 * What the dashboard's Shopping widget draws: every unchecked row in the
 * order the Shopping page groups them (supermarket aisle, then the order
 * they were added), the first `limit` of them, and how many there are in all.
 */
export async function readToBuy(limit: number): Promise<{ total: number; rows: ToBuyRow[] }> {
  const rows = await db.groceryItem.findMany({
    where: { checked: false },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, category: true, store: true },
  });
  return { total: rows.length, rows: sortToBuy(rows).slice(0, limit) };
}
