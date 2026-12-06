import "server-only";

import { db } from "@/lib/db";
import type { GroceryItem } from "@/generated/prisma/client";
import { categoryOrder } from "@/lib/constants";
import { sortToBuy } from "@/lib/shoppingOrder";

// The one read of the shopping list, shared by the Assistant API
// (assistant/shoppingReads.ts) and the dashboard's Shopping widget.

export type ToBuyRow = { id: string; name: string; category: string; store: string | null };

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
