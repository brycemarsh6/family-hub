// The Lists dashboard tile's rules (L4): which list a tile shows, how many
// rows each size takes and what the Small count says. Pure: no React, no db.
// The page reads the lists (listsRead.ts) and hands the result here.

import { LISTS_TODO_CHOICE } from "../dashboardWidgetOptions";
import { TODO_GROUP_ORDER, TODO_TITLE, type TodoGroupKey } from "../listVocabulary";
import type { ListColor, ListIcon } from "./listLook";

/** What the page hands Customize for each list the viewer can see. */
export type ListChoice = { id: string; name: string; color: ListColor; icon: ListIcon };

/** The tile's choice for To-do; any other choice is a list id. */
export const TODO_CHOICE = LISTS_TODO_CHOICE;

/** The rows each size shows; Small shows none, only a count. */
export const LISTS_TILE_ROWS = { m: 3, l: 5, xl: 12 } as const;

/**
 * The list a tile really shows: the choice when the viewer can see that list,
 * else To-do. A missing, deleted or someone else's private list all fall back,
 * so the page never has to guess.
 */
export function resolveTileList(choice: string | undefined, visibleIds: Iterable<string>): string {
  if (choice === undefined || choice === TODO_CHOICE) return TODO_CHOICE;
  for (const id of visibleIds) if (id === choice) return choice;
  return TODO_CHOICE;
}

/** The tile's title: "To-do" or the list's name. */
export function tileListName(choice: string | undefined, lists: readonly ListChoice[]): string {
  const resolved = resolveTileList(choice, lists.map((l) => l.id));
  if (resolved === TODO_CHOICE) return TODO_TITLE;
  return lists.find((l) => l.id === resolved)?.name ?? TODO_TITLE;
}

/** The first `limit` rows and how many were left out. */
export function takeRows<T>(rows: readonly T[], limit: number): { shown: T[]; more: number } {
  const cut = Math.max(0, limit);
  return { shown: rows.slice(0, cut), more: Math.max(0, rows.length - cut) };
}

/** To-do rows for a tile: walk the groups in order taking tasks up to `limit`, keep the groups that got one, count the rest. */
export function todoTileRows<T>(
  groups: readonly { key: TodoGroupKey; tasks: T[] }[],
  limit: number,
): { groups: { key: TodoGroupKey; tasks: T[] }[]; more: number } {
  let room = Math.max(0, limit);
  let more = 0;
  const kept: { key: TodoGroupKey; tasks: T[] }[] = [];
  for (const group of groups) {
    const { shown, more: left } = takeRows(group.tasks, room);
    room -= shown.length;
    more += left;
    if (shown.length > 0) kept.push({ key: group.key, tasks: shown });
  }
  return { groups: kept, more };
}

/** The Small To-do tile's numbers, from the grouped open tasks (groupTodos decides what is overdue). */
export function todoTileCounts(groups: readonly { key: TodoGroupKey; tasks: readonly unknown[] }[]): { open: number; overdue: number } {
  const open = groups.reduce((sum, g) => sum + g.tasks.length, 0);
  const overdue = groups.find((g) => g.key === "overdue")?.tasks.length ?? 0;
  return { open, overdue };
}

/** Only an Extra large list tile has the "New item" line; To-do needs its task form. Pass the resolved choice. */
export function showsNewItemLine(choice: string | undefined, size: string): boolean {
  return size === "xl" && choice !== undefined && choice !== TODO_CHOICE;
}

/** A To-do task ticked on the tile: where it sat, so it can go back there struck through. */
export type HeldTask = { id: string; key: TodoGroupKey; index: number };

/**
 * The To-do rows a tile draws (L4, decision 3). The open groups, plus each held
 * task the server no longer lists, put back in its group at its old index
 * (clamped) from `done` (fresh data, completed); a held task found in neither is
 * dropped, and one back in the open groups is drawn where the server has it.
 * Held rows count toward `limit`, so the tile never grows. Empty groups are left
 * out, groups come in `TODO_GROUP_ORDER`; `more` is the open tasks not shown.
 */
export function holdTodoRows<T extends { id: string }>(
  groups: readonly { key: TodoGroupKey; tasks: readonly T[] }[],
  done: readonly T[],
  held: readonly HeldTask[],
  limit: number,
): { groups: { key: TodoGroupKey; tasks: T[] }[]; more: number } {
  const open = new Set(groups.flatMap((group) => group.tasks.map((task) => task.id)));
  const pinned = new Set<string>();
  const merged = TODO_GROUP_ORDER.map((key) => ({ key, tasks: [...(groups.find((group) => group.key === key)?.tasks ?? [])] }));
  for (const hold of [...held].sort((a, b) => a.index - b.index)) {
    const task = open.has(hold.id) ? undefined : done.find((candidate) => candidate.id === hold.id);
    if (!task) continue;
    const group = merged.find((candidate) => candidate.key === hold.key)!;
    group.tasks.splice(Math.min(hold.index, group.tasks.length), 0, task);
    pinned.add(hold.id);
  }
  let room = Math.max(0, limit - pinned.size);
  let more = 0;
  const kept: { key: TodoGroupKey; tasks: T[] }[] = [];
  for (const group of merged) {
    const tasks = group.tasks.filter((task) => {
      if (pinned.has(task.id)) return true;
      if (room > 0) {
        room -= 1;
        return true;
      }
      more += 1;
      return false;
    });
    if (tasks.length > 0) kept.push({ key: group.key, tasks });
  }
  return { groups: kept, more };
}
