// What Undo carries for a deleted grocery item: its shape, and the narrowing of
// whatever a client sent back as one. Pure: no db, no `server-only`. A snapshot
// is never trusted as is (the model is lists/listSnapshot.ts).

import { toCategory, toLocation } from "@/lib/constants";

/** A deleted grocery row, whole enough to put back with the same id. */
export type GrocerySnapshot = {
  id: string;
  name: string;
  quantity: number;
  unit: string | null;
  category: string;
  checked: boolean;
  note: string | null;
  store: string | null;
  addedById: string | null;
  /** Null = "no opinion" (see GroceryItem.location's schema comment); it stays null. */
  location: string | null;
  categoryEdited: boolean;
  pantryItemId: string | null;
  createdAt: Date;
  checkedAt: Date | null;
};

/** A Date, or an ISO string a Server Action call turned it into; null when it is neither or is not a real date. */
function toDate(value: unknown): Date | null {
  if (!(value instanceof Date) && typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** A string, or null for anything else. */
const text = (value: unknown) => (typeof value === "string" ? value : null);

/** What a client sent back as a grocery snapshot, narrowed; null when it is not one. */
export function readGrocerySnapshot(raw: unknown): GrocerySnapshot | null {
  if (typeof raw !== "object" || raw === null) return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== "string" || row.id === "") return null;
  const name = typeof row.name === "string" ? row.name.trim() : "";
  if (name === "") return null;
  if (typeof row.quantity !== "number" || !Number.isFinite(row.quantity) || row.quantity <= 0) return null;
  const createdAt = toDate(row.createdAt);
  if (createdAt === null) return null;
  let checkedAt: Date | null = null;
  if (row.checkedAt !== null && row.checkedAt !== undefined) {
    checkedAt = toDate(row.checkedAt);
    if (checkedAt === null) return null;
  }
  const location = text(row.location);
  return {
    id: row.id,
    name,
    quantity: row.quantity,
    unit: text(row.unit),
    category: toCategory(row.category),
    checked: row.checked === true,
    note: text(row.note),
    store: text(row.store),
    addedById: text(row.addedById) || null,
    // toLocation turns null into DEFAULT_LOCATION, so only a real string goes through it.
    location: location ? toLocation(location) : null,
    categoryEdited: row.categoryEdited === true,
    pantryItemId: text(row.pantryItemId) || null,
    createdAt,
    checkedAt,
  };
}
