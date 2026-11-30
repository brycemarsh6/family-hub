// Quick Lists' pure rules (L1): the length and count caps, cleaning what a
// person typed, counting what is left and ordering rows. No db, no React.

export const LIST_NAME_MAX = 60;
export const ITEM_TEXT_MAX = 200;
export const ITEM_NOTE_MAX = 200;
export const MAX_LISTS = 200;
export const MAX_ITEMS_PER_LIST = 500;

/** Trim and collapse runs of white space into one space. */
function tidy(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";
}

/** A list's name, tidied; null when empty or over the cap. */
export function cleanListName(raw: unknown): string | null {
  const name = tidy(raw);
  return name === "" || name.length > LIST_NAME_MAX ? null : name;
}

/** An item's text, tidied; null when empty or over the cap. */
export function cleanItemText(raw: unknown): string | null {
  const text = tidy(raw);
  return text === "" || text.length > ITEM_TEXT_MAX ? null : text;
}

/**
 * An item's note, tidied. Empty (or not text) becomes null. A note over the
 * cap is `undefined`, so a caller can tell "no note" from "too long".
 */
export function cleanItemNote(raw: unknown): string | null | undefined {
  const note = tidy(raw);
  if (note === "") return null;
  return note.length > ITEM_NOTE_MAX ? undefined : note;
}

/** How many items are not checked off yet. */
export function itemsLeft(items: readonly { checkedAt: Date | null }[]): number {
  return items.filter((item) => item.checkedAt === null).length;
}

type OrderedItem = { checkedAt: Date | null; sortOrder: number; createdAt: Date };

function byOrder(a: OrderedItem, b: OrderedItem): number {
  return a.sortOrder - b.sortOrder || a.createdAt.getTime() - b.createdAt.getTime();
}

/** The open items and the done ones, each by `sortOrder` then `createdAt`. */
export function splitItems<T extends OrderedItem>(items: readonly T[]): { open: T[]; done: T[] } {
  const sorted = [...items].sort(byOrder);
  return {
    open: sorted.filter((item) => item.checkedAt === null),
    done: sorted.filter((item) => item.checkedAt !== null),
  };
}

/** The `sortOrder` for a row added at the end: one past the biggest, 0 for the first. */
export function nextSortOrder(rows: readonly { sortOrder: number }[]): number {
  return rows.reduce((most, row) => Math.max(most, row.sortOrder + 1), 0);
}
