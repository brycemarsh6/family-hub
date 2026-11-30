// What Undo carries for Quick Lists (L1): the shapes of a deleted item or list,
// and the narrowing of whatever a client sent back as one. Pure: no db, no
// `server-only`. A snapshot is never trusted as is.

import { cleanItemNote, cleanItemText } from "./listRules";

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

/** Postgres `integer` range; a `sortOrder` outside it would make Prisma throw. */
const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

/** What a client sent back as an item snapshot, narrowed; null when it is not one. */
export function readItemSnapshot(raw: unknown): ListItemSnapshot | null {
  if (typeof raw !== "object" || raw === null) return null;
  const row = raw as Record<string, unknown>;
  const text = cleanItemText(row.text);
  const note = cleanItemNote(row.note);
  if (text === null || note === undefined) return null;
  const checkedAt = row.checkedAt === null || row.checkedAt === undefined ? null : new Date(row.checkedAt as string | Date);
  if (checkedAt !== null && Number.isNaN(checkedAt.getTime())) return null;
  const id = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);
  const order = typeof row.sortOrder === "number" && Number.isFinite(row.sortOrder) ? Math.trunc(row.sortOrder) : 0;
  return {
    text,
    note,
    checkedAt,
    checkedById: id(row.checkedById),
    sortOrder: order >= INT_MIN && order <= INT_MAX ? order : 0,
    createdById: id(row.createdById),
  };
}

export function readItemSnapshots(raw: unknown): ListItemSnapshot[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(readItemSnapshot).filter((row): row is ListItemSnapshot => row !== null);
}
