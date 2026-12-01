// The optimistic half of a list's items (L1): what a tap shows before the server
// answers, as one pure reducer, plus the "temp-" ids that mark a row the server
// has not confirmed. It also holds the L4 dashboard tile's hold rules
// (`holdTileItems`, `tileItemsLeft`, and the `trackTileChange` / `settleTileSets`
// steps that keep the sets they read). No React, no db, so it is tested with node:test.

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

/** The ids a tile pins: rows added here (temp, then real) and rows unticked here that the server may not list yet. */
export type TileSets = { added: ReadonlySet<string>; untickedHere: ReadonlySet<string> };

export const NO_TILE_SETS: TileSets = { added: new Set(), untickedHere: new Set() };

/** The sets after `change`: an add or confirm pins the row, a delete forgets it, a toggle moves it in or out of `untickedHere`. */
export function trackTileChange<T extends ChangeRow>(sets: TileSets, change: ItemChange<T>): TileSets {
  const added = new Set(sets.added);
  const untickedHere = new Set(sets.untickedHere);
  switch (change.type) {
    case "add":
      added.add(change.item.id);
      break;
    case "confirm":
      added.delete(change.tempId);
      added.add(change.id);
      if (untickedHere.delete(change.tempId)) untickedHere.add(change.id);
      break;
    case "delete":
      added.delete(change.id);
      untickedHere.delete(change.id);
      break;
    case "toggle":
      if (change.checkedAt === null) untickedHere.add(change.id);
      else untickedHere.delete(change.id);
      break;
  }
  return { added, untickedHere };
}

/** Once the server lists a row again, it no longer needs holding in place. */
export function settleTileSets(sets: TileSets, serverOpen: readonly { id: string }[]): TileSets {
  const listed = new Set(serverOpen.map((item) => item.id));
  return { added: sets.added, untickedHere: new Set([...sets.untickedHere].filter((id) => !listed.has(id))) };
}

/** An open row the server does not list yet: still a temp row, or one added or unticked here. */
function isPendingRow(entry: TileRow, listed: ReadonlySet<string>, sets: TileSets): boolean {
  if (entry.checkedAt !== null) return false;
  return isTempId(entry.id) || ((sets.added.has(entry.id) || sets.untickedHere.has(entry.id)) && !listed.has(entry.id));
}

/**
 * The rows a dashboard list tile draws after the server sent fresh open items
 * (L4, decision 3: a ticked row stays, struck through, until the page reloads).
 * Starts from `serverOpen`, then puts back what this tile holds: a row ticked
 * here that the server no longer lists returns at its old place (clamped), one
 * the server still lists stays ticked, a pending `temp-` row stays at the end,
 * an unticked row the server dropped goes. Held rows count toward `limit`, so
 * the tile never grows; `more` is the server rows left out. A row added here
 * (`sets.added`: its temp id, then its real id once confirmed) is pinned like a
 * ticked one: it keeps the server's place once listed, and stays at the end
 * until then, so an add never vanishes into "+N more". A row unticked here
 * (`sets.untickedHere`) that the server dropped stays at its old place, pinned,
 * until the server lists it again.
 */
export function holdTileItems<T extends TileRow>(
  prev: readonly T[],
  serverOpen: readonly T[],
  limit: number,
  sets: TileSets = NO_TILE_SETS,
): { rows: T[]; more: number } {
  const serverIds = new Set(serverOpen.map((item) => item.id));
  const tickedHere = new Map<string, T>();
  for (const entry of prev) if (entry.checkedAt !== null) tickedHere.set(entry.id, entry);
  // Each entry is [row, pinned]: pinned rows are held here and always shown; the rest are the server's, shown up to the room left.
  const merged: [T, boolean][] = serverOpen.map((item): [T, boolean] => {
    const held = tickedHere.get(item.id);
    return held ? [held, true] : [item, sets.added.has(item.id)];
  });
  const inPlace = (entry: T) => isPendingRow(entry, serverIds, sets) && sets.untickedHere.has(entry.id) && !isTempId(entry.id);
  prev.forEach((entry, index) => {
    if ((entry.checkedAt !== null && !serverIds.has(entry.id)) || inPlace(entry)) merged.splice(Math.min(index, merged.length), 0, [entry, true]);
  });
  for (const entry of prev) {
    if (isPendingRow(entry, serverIds, sets) && !inPlace(entry)) merged.push([entry, true]);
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

/** The "N left" number: the server's open rows not ticked here, plus rows the server does not list yet (adds waiting on their id or the fresh page, and unticks the server has not caught up with). Never only the shown rows. */
export function tileItemsLeft<T extends TileRow>(
  entries: readonly T[],
  serverOpen: readonly { id: string }[],
  sets: TileSets = NO_TILE_SETS,
): number {
  const ticked = new Set(entries.filter((entry) => entry.checkedAt !== null).map((entry) => entry.id));
  const listed = new Set(serverOpen.map((item) => item.id));
  const pending = entries.filter((entry) => isPendingRow(entry, listed, sets)).length;
  return serverOpen.filter((item) => !ticked.has(item.id)).length + pending;
}
