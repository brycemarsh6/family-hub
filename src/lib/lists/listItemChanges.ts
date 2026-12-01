// The optimistic half of a list's items (L1): what a tap shows before the server
// answers, as one pure reducer, plus the "temp-" ids that mark a row the server
// has not confirmed. No React, no db, so it is tested with node:test.

import type { ListItemRow } from "../listsRead";

/** The start of the id of an item or list the server has not confirmed yet. */
export const TEMP_PREFIX = "temp-";

export function isTempId(id: string): boolean {
  return id.startsWith(TEMP_PREFIX);
}

/** What a change needs of a row: the four fields it reads or writes (a `ListItemRow`, or the dashboard tile's slimmer copy). */
export type ChangeRow = { id: string; text: string; note: string | null; checkedAt: Date | null };

export type ItemChange<T extends ChangeRow = ListItemRow> =
  | { type: "add"; item: T }
  | { type: "confirm"; tempId: string; id: string }
  | { type: "toggle"; id: string; checkedAt: Date | null }
  | { type: "edit"; id: string; text: string; note: string | null }
  | { type: "delete"; id: string }
  | { type: "clear" };

/** The items as they look once `change` is shown (the order is `splitItems`' job, not this one's). */
export function applyItemChange<T extends ChangeRow>(items: T[], change: ItemChange<T>): T[] {
  switch (change.type) {
    case "add":
      return [...items, change.item];
    case "confirm":
      // The real row may already be here (the fresh page can land before the add's own answer): then the temp row only goes.
      if (items.some((item) => item.id === change.id)) return items.filter((item) => item.id !== change.tempId);
      return items.map((item) => (item.id === change.tempId ? { ...item, id: change.id } : item));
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

type TileRow = { id: string; checkedAt: Date | null };

/**
 * The rows a dashboard list tile draws after the server sent fresh open items
 * (L4, decision 3: a ticked row stays, struck through, until the page reloads).
 * Starts from `serverOpen`, then puts back what this tile holds: a row ticked
 * here that the server no longer lists returns at its old place (clamped), one
 * the server still lists stays ticked, a pending `temp-` row stays at the end,
 * an unticked row the server dropped goes. Held rows count toward `limit`, so
 * the tile never grows; `more` is the server rows left out. A row added here
 * (`addedHere`: its temp id, then its real id once confirmed) is pinned like a
 * ticked one: it keeps the server's place once listed, and stays at the end
 * until then, so an add never vanishes into "+N more".
 */
export function holdTileItems<T extends TileRow>(
  prev: readonly T[],
  serverOpen: readonly T[],
  limit: number,
  addedHere: ReadonlySet<string> = new Set(),
): { rows: T[]; more: number } {
  const serverIds = new Set(serverOpen.map((item) => item.id));
  const tickedHere = new Map<string, T>();
  for (const entry of prev) if (entry.checkedAt !== null) tickedHere.set(entry.id, entry);
  // Each entry is [row, pinned]: pinned rows are held here and always shown; the rest are the server's, shown up to the room left.
  const merged: [T, boolean][] = serverOpen.map((item): [T, boolean] => {
    const held = tickedHere.get(item.id);
    return held ? [held, true] : [item, addedHere.has(item.id)];
  });
  prev.forEach((entry, index) => {
    if (entry.checkedAt !== null && !serverIds.has(entry.id)) merged.splice(Math.min(index, merged.length), 0, [entry, true]);
  });
  for (const entry of prev) {
    if (entry.checkedAt === null && (isTempId(entry.id) || (addedHere.has(entry.id) && !serverIds.has(entry.id)))) merged.push([entry, true]);
  }
  const pinned = merged.filter(([, held]) => held).length;
  let room = Math.max(0, limit - pinned);
  const rows: T[] = [];
  let more = 0;
  for (const [row, held] of merged) {
    if (held) rows.push(row);
    else if (room > 0) {
      rows.push(row);
      room -= 1;
    } else more += 1;
  }
  return { rows, more };
}

/** The "N left" number: the server's open rows not ticked here, plus adds the server does not list yet (waiting on their id, or on the fresh page). Never only the shown rows. */
export function tileItemsLeft<T extends TileRow>(
  entries: readonly T[],
  serverOpen: readonly { id: string }[],
  addedHere: ReadonlySet<string> = new Set(),
): number {
  const ticked = new Set(entries.filter((entry) => entry.checkedAt !== null).map((entry) => entry.id));
  const listed = new Set(serverOpen.map((item) => item.id));
  const pending = entries.filter(
    (entry) => entry.checkedAt === null && (isTempId(entry.id) || (addedHere.has(entry.id) && !listed.has(entry.id))),
  ).length;
  return serverOpen.filter((item) => !ticked.has(item.id)).length + pending;
}
