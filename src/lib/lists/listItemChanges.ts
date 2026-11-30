// The optimistic half of a list's items (L1): what a tap shows before the server
// answers, as one pure reducer, plus the "temp-" ids that mark a row the server
// has not confirmed. No React, no db, so it is tested with node:test.

import type { ListItemRow } from "../listsRead";

/** The start of the id of an item or list the server has not confirmed yet. */
export const TEMP_PREFIX = "temp-";

export function isTempId(id: string): boolean {
  return id.startsWith(TEMP_PREFIX);
}

export type ItemChange =
  | { type: "add"; item: ListItemRow }
  | { type: "toggle"; id: string; checkedAt: Date | null }
  | { type: "edit"; id: string; text: string; note: string | null }
  | { type: "delete"; id: string }
  | { type: "clear" };

/** The items as they look once `change` is shown (the order is `splitItems`' job, not this one's). */
export function applyItemChange(items: ListItemRow[], change: ItemChange): ListItemRow[] {
  switch (change.type) {
    case "add":
      return [...items, change.item];
    case "toggle":
      return items.map((item) => (item.id === change.id ? { ...item, checkedAt: change.checkedAt } : item));
    case "edit":
      return items.map((item) => (item.id === change.id ? { ...item, text: change.text, note: change.note } : item));
    case "delete":
      return items.filter((item) => item.id !== change.id);
    case "clear":
      return items.filter((item) => item.checkedAt === null);
  }
}
