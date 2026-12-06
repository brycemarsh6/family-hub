import { categoryOrder } from "@/lib/constants";

// The Shopping page's row order, pure so it can be tested (the read that uses
// it, shoppingRead.ts, is server-only).

/**
 * Supermarket aisle (`categoryOrder`); rows in one aisle keep the order they
 * came in (the page reads them oldest first). Returns a new list.
 */
export function sortToBuy<T extends { category: string }>(rows: T[]): T[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => categoryOrder(a.row.category) - categoryOrder(b.row.category) || a.index - b.index)
    .map(({ row }) => row);
}
