import "server-only";

// Quick Lists' writes (L1): make, change, delete and restore a list, and add,
// change, check, delete, clear and restore its items. The one definition of
// each write, with NO session check and NO `revalidatePath`: the Server
// Actions add the session and the page refresh, and a later caller (Winnie)
// brings her own gate.
//
// Every function takes the `ListViewer` first and checks `canSeeList` on the
// list it is about (for an item, through the item's list) before it writes.
// An unknown id and a hidden list answer the same words (`LIST_NOT_ALLOWED`),
// so a private list's existence never leaks. Only `isPrivate: true` needs more
// than seeing the list, and it goes through `mayChangePrivacy`. Results are
// `{ ok: true, ... }` or `{ error }`; a refusal never throws.

import { db } from "@/lib/db";
import { canSeeList, mayChangePrivacy, type ListViewer } from "./lists/access";
import { toListColor, toListIcon } from "./lists/listLook";
import {
  ITEM_TEXT_MAX,
  LIST_NAME_MAX,
  MAX_ITEMS_PER_LIST,
  MAX_LISTS,
  cleanItemNote,
  cleanItemText,
  cleanListName,
  nextSortOrder,
} from "./lists/listRules";
import {
  ITEM_NOTE_TOO_LONG,
  ITEM_TEXT_EMPTY,
  ITEM_TEXT_TOO_LONG,
  LIST_NAME_EMPTY,
  LIST_NAME_TOO_LONG,
  LIST_NOT_ALLOWED,
  NOTHING_TO_RESTORE,
  TOO_MANY_ITEMS,
  TOO_MANY_LISTS,
} from "./listVocabulary";

export type ListWriteResult<T extends object = object> = ({ ok: true } & T) | { error: string };

/** A deleted or cleared item, whole enough to put back. */
export type ListItemSnapshot = {
  text: string;
  note: string | null;
  checkedAt: Date | null;
  checkedById: string | null;
  sortOrder: number;
  createdById: string | null;
};

/** A deleted list and its items, whole enough to put back. */
export type ListSnapshot = {
  name: string;
  color: string;
  icon: string;
  isPrivate: boolean;
  sortOrder: number;
  createdById: string | null;
  items: ListItemSnapshot[];
};

export type ListFields = { name: unknown; color?: unknown; icon?: unknown; isPrivate?: unknown };

const refused = { error: LIST_NOT_ALLOWED } as const;

const ACCESS_SELECT = { id: true, isPrivate: true, createdById: true } as const;

function nameProblem(raw: unknown): string {
  return typeof raw === "string" && raw.trim().replace(/\s+/g, " ").length > LIST_NAME_MAX
    ? LIST_NAME_TOO_LONG
    : LIST_NAME_EMPTY;
}

function textProblem(raw: unknown): string {
  return typeof raw === "string" && raw.trim().replace(/\s+/g, " ").length > ITEM_TEXT_MAX
    ? ITEM_TEXT_TOO_LONG
    : ITEM_TEXT_EMPTY;
}

/** The list, or null when it is unknown or the viewer may not see it. */
async function visibleList(viewer: ListViewer, id: string) {
  if (typeof id !== "string" || id === "") return null;
  const list = await db.quickList.findUnique({ where: { id }, select: ACCESS_SELECT });
  return list && canSeeList(list, viewer) ? list : null;
}

/** The item with its list's access columns, or null when unknown or its list is hidden. */
async function visibleItem(viewer: ListViewer, id: string) {
  if (typeof id !== "string" || id === "") return null;
  const item = await db.quickListItem.findUnique({
    where: { id },
    select: { id: true, listId: true, list: { select: ACCESS_SELECT } },
  });
  return item && canSeeList(item.list, viewer) ? item : null;
}

/** Which of these people still have an account (a snapshot's maker may be gone). */
async function existingUserIds(ids: (string | null)[]): Promise<Set<string>> {
  const wanted = [...new Set(ids.filter((id): id is string => typeof id === "string" && id !== ""))];
  if (wanted.length === 0) return new Set();
  const found = await db.user.findMany({ where: { id: { in: wanted } }, select: { id: true } });
  return new Set(found.map((user) => user.id));
}

/** A new list, put last. A kid or the Tablet sending `isPrivate: true` is refused. */
export async function createList(viewer: ListViewer, fields: ListFields): Promise<ListWriteResult<{ id: string }>> {
  const name = cleanListName(fields.name);
  if (name === null) return { error: nameProblem(fields.name) };
  const isPrivate = fields.isPrivate === true;
  if (!mayChangePrivacy(viewer, null, isPrivate)) return refused;
  const all = await db.quickList.findMany({ select: { sortOrder: true } });
  if (all.length >= MAX_LISTS) return { error: TOO_MANY_LISTS };
  const list = await db.quickList.create({
    data: {
      name,
      color: toListColor(fields.color),
      icon: toListIcon(fields.icon),
      isPrivate,
      sortOrder: nextSortOrder(all),
      createdById: viewer.userId,
    },
    select: { id: true },
  });
  return { ok: true, id: list.id };
}

/** Rename, recolor, re-icon or change Private. Only the fields sent change. */
export async function updateList(
  viewer: ListViewer,
  listId: string,
  fields: Partial<ListFields>,
): Promise<ListWriteResult> {
  const list = await visibleList(viewer, listId);
  if (!list) return refused;
  const data: { name?: string; color?: string; icon?: string; isPrivate?: boolean } = {};
  if (fields.name !== undefined) {
    const name = cleanListName(fields.name);
    if (name === null) return { error: nameProblem(fields.name) };
    data.name = name;
  }
  if (fields.color !== undefined) data.color = toListColor(fields.color);
  if (fields.icon !== undefined) data.icon = toListIcon(fields.icon);
  if (fields.isPrivate !== undefined) {
    const next = fields.isPrivate === true;
    if (!mayChangePrivacy(viewer, list, next)) return refused;
    data.isPrivate = next;
  }
  await db.quickList.update({ where: { id: list.id }, data });
  return { ok: true };
}

/** Delete a list and its items; hands back a snapshot for Undo. */
export async function deleteList(viewer: ListViewer, listId: string): Promise<ListWriteResult<{ snapshot: ListSnapshot }>> {
  const list = await visibleList(viewer, listId);
  if (!list) return refused;
  const full = await db.quickList.findUnique({
    where: { id: list.id },
    select: {
      name: true,
      color: true,
      icon: true,
      isPrivate: true,
      sortOrder: true,
      createdById: true,
      items: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { text: true, note: true, checkedAt: true, checkedById: true, sortOrder: true, createdById: true },
      },
    },
  });
  if (!full) return refused;
  await db.quickList.delete({ where: { id: list.id } });
  return { ok: true, snapshot: full };
}

/** What a client sent back as a snapshot, narrowed; null when it is not one. Never trusted as is. */
function readItemSnapshot(raw: unknown): ListItemSnapshot | null {
  if (typeof raw !== "object" || raw === null) return null;
  const row = raw as Record<string, unknown>;
  const text = cleanItemText(row.text);
  const note = cleanItemNote(row.note);
  if (text === null || note === undefined) return null;
  const checkedAt = row.checkedAt === null || row.checkedAt === undefined ? null : new Date(row.checkedAt as string | Date);
  if (checkedAt !== null && Number.isNaN(checkedAt.getTime())) return null;
  const id = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);
  return {
    text,
    note,
    checkedAt,
    checkedById: id(row.checkedById),
    sortOrder: typeof row.sortOrder === "number" && Number.isFinite(row.sortOrder) ? Math.trunc(row.sortOrder) : 0,
    createdById: id(row.createdById),
  };
}

function readItemSnapshots(raw: unknown): ListItemSnapshot[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(readItemSnapshot).filter((row): row is ListItemSnapshot => row !== null);
}

/**
 * Put a deleted list back, with NEW ids. Caps are applied again; a private
 * snapshot comes back private only for its own maker (and only if they still
 * may use Private), otherwise it is refused rather than made shared.
 */
export async function restoreList(viewer: ListViewer, snapshot: unknown): Promise<ListWriteResult<{ id: string }>> {
  if (typeof snapshot !== "object" || snapshot === null) return { error: NOTHING_TO_RESTORE };
  const raw = snapshot as Record<string, unknown>;
  const name = cleanListName(raw.name);
  if (name === null) return { error: nameProblem(raw.name) };
  const isPrivate = raw.isPrivate === true;
  const makerId = typeof raw.createdById === "string" && raw.createdById !== "" ? raw.createdById : null;
  if (isPrivate && (makerId !== viewer.userId || !mayChangePrivacy(viewer, null, true))) return refused;
  const items = readItemSnapshots(raw.items).slice(0, MAX_ITEMS_PER_LIST);
  const known = await existingUserIds([makerId, ...items.flatMap((item) => [item.createdById, item.checkedById])]);
  const all = await db.quickList.findMany({ select: { sortOrder: true } });
  if (all.length >= MAX_LISTS) return { error: TOO_MANY_LISTS };
  const keep = (id: string | null) => (id !== null && known.has(id) ? id : null);
  const list = await db.quickList.create({
    data: {
      name,
      color: toListColor(raw.color),
      icon: toListIcon(raw.icon),
      isPrivate,
      sortOrder: nextSortOrder(all),
      createdById: keep(makerId),
      items: {
        create: items.map((item) => ({
          text: item.text,
          note: item.note,
          checkedAt: item.checkedAt,
          checkedById: item.checkedAt ? keep(item.checkedById) : null,
          sortOrder: item.sortOrder,
          createdById: keep(item.createdById),
        })),
      },
    },
    select: { id: true },
  });
  return { ok: true, id: list.id };
}

/** Add an item to the end of a list. */
export async function addItem(
  viewer: ListViewer,
  listId: string,
  fields: { text: unknown; note?: unknown },
): Promise<ListWriteResult<{ id: string }>> {
  const list = await visibleList(viewer, listId);
  if (!list) return refused;
  const text = cleanItemText(fields.text);
  if (text === null) return { error: textProblem(fields.text) };
  const note = cleanItemNote(fields.note);
  if (note === undefined) return { error: ITEM_NOTE_TOO_LONG };
  const existing = await db.quickListItem.findMany({ where: { listId: list.id }, select: { sortOrder: true } });
  if (existing.length >= MAX_ITEMS_PER_LIST) return { error: TOO_MANY_ITEMS };
  const item = await db.quickListItem.create({
    data: { listId: list.id, text, note, sortOrder: nextSortOrder(existing), createdById: viewer.userId },
    select: { id: true },
  });
  return { ok: true, id: item.id };
}

/** Change an item's text and/or note. Only the fields sent change. */
export async function updateItem(
  viewer: ListViewer,
  itemId: string,
  fields: { text?: unknown; note?: unknown },
): Promise<ListWriteResult> {
  const item = await visibleItem(viewer, itemId);
  if (!item) return refused;
  const data: { text?: string; note?: string | null } = {};
  if (fields.text !== undefined) {
    const text = cleanItemText(fields.text);
    if (text === null) return { error: textProblem(fields.text) };
    data.text = text;
  }
  if (fields.note !== undefined) {
    const note = cleanItemNote(fields.note);
    if (note === undefined) return { error: ITEM_NOTE_TOO_LONG };
    data.note = note;
  }
  await db.quickListItem.update({ where: { id: item.id }, data });
  return { ok: true };
}

/** Check an item off (stamps when and by whom) or put it back to open. */
export async function setItemChecked(viewer: ListViewer, itemId: string, checked: boolean): Promise<ListWriteResult> {
  const item = await visibleItem(viewer, itemId);
  if (!item) return refused;
  await db.quickListItem.update({
    where: { id: item.id },
    data: checked ? { checkedAt: new Date(), checkedById: viewer.userId } : { checkedAt: null, checkedById: null },
  });
  return { ok: true };
}

const ITEM_SNAPSHOT_SELECT = {
  text: true,
  note: true,
  checkedAt: true,
  checkedById: true,
  sortOrder: true,
  createdById: true,
} as const;

/** Delete one item; hands back a snapshot for Undo. */
export async function deleteItem(viewer: ListViewer, itemId: string): Promise<ListWriteResult<{ snapshot: ListItemSnapshot }>> {
  const item = await visibleItem(viewer, itemId);
  if (!item) return refused;
  const snapshot = await db.quickListItem.findUnique({ where: { id: item.id }, select: ITEM_SNAPSHOT_SELECT });
  if (!snapshot) return refused;
  await db.quickListItem.delete({ where: { id: item.id } });
  return { ok: true, snapshot };
}

/** Delete a list's checked items; hands back their snapshots for Undo. */
export async function clearDone(viewer: ListViewer, listId: string): Promise<ListWriteResult<{ snapshots: ListItemSnapshot[] }>> {
  const list = await visibleList(viewer, listId);
  if (!list) return refused;
  const done = await db.quickListItem.findMany({
    where: { listId: list.id, checkedAt: { not: null } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, ...ITEM_SNAPSHOT_SELECT },
  });
  const snapshots: ListItemSnapshot[] = done.map((item) => ({
    text: item.text,
    note: item.note,
    checkedAt: item.checkedAt,
    checkedById: item.checkedById,
    sortOrder: item.sortOrder,
    createdById: item.createdById,
  }));
  await db.quickListItem.deleteMany({ where: { id: { in: done.map((item) => item.id) } } });
  return { ok: true, snapshots };
}

/** Put deleted or cleared items back at the end of a list, with their checked state and order. */
export async function restoreItems(viewer: ListViewer, listId: string, snapshots: unknown): Promise<ListWriteResult<{ count: number }>> {
  const list = await visibleList(viewer, listId);
  if (!list) return refused;
  const items = readItemSnapshots(snapshots);
  if (items.length === 0) return { error: NOTHING_TO_RESTORE };
  const existing = await db.quickListItem.count({ where: { listId: list.id } });
  const room = MAX_ITEMS_PER_LIST - existing;
  if (room <= 0) return { error: TOO_MANY_ITEMS };
  const known = await existingUserIds(items.flatMap((item) => [item.createdById, item.checkedById]));
  const keep = (id: string | null) => (id !== null && known.has(id) ? id : null);
  const rows = items.slice(0, room).map((item) => ({
    listId: list.id,
    text: item.text,
    note: item.note,
    checkedAt: item.checkedAt,
    checkedById: item.checkedAt ? keep(item.checkedById) : null,
    sortOrder: item.sortOrder,
    createdById: keep(item.createdById),
  }));
  await db.quickListItem.createMany({ data: rows });
  return { ok: true, count: rows.length };
}
