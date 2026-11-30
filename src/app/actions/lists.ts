"use server";

// Server Actions for Quick Lists (L1). Like every action file, each export is
// a real public POST endpoint, so each one opens with its own session check,
// builds the viewer from it and hands it to src/lib/listWrites.ts, which
// checks the list through src/lib/lists/access.ts before it writes. Hidden,
// missing and forbidden lists all answer `LIST_NOT_ALLOWED`. The Tablet is not
// refused: a shared list is the whole family's, and a private one never
// reaches it. Refusals come back as `{ error }`, never thrown.

import { revalidatePath } from "next/cache";
import { getVerifiedUser } from "@/lib/dal";
import type { ListViewer } from "@/lib/lists/access";
import { NOT_SIGNED_IN } from "@/lib/listVocabulary";
import {
  addItem as addItemRow,
  clearDone as clearDoneRows,
  createList as createListRow,
  deleteItem as deleteItemRow,
  deleteList as deleteListRow,
  restoreItems as restoreItemsRows,
  restoreList as restoreListRow,
  setItemChecked as setItemCheckedRow,
  updateItem as updateItemRow,
  updateList as updateListRow,
  type ListFields,
  type ListItemSnapshot,
  type ListSnapshot,
} from "@/lib/listWrites";

export type ListActionResult = { error?: string };

function refreshLists() {
  revalidatePath("/lists", "layout");
}

async function viewerOf(): Promise<ListViewer | null> {
  const user = await getVerifiedUser();
  return user ? { userId: user.userId, role: user.role } : null;
}

export async function createList(fields: ListFields): Promise<ListActionResult & { id?: string }> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await createListRow(viewer, fields);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return { id: result.id };
}

export async function updateList(listId: string, fields: Partial<ListFields>): Promise<ListActionResult> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await updateListRow(viewer, listId, fields);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return {};
}

export async function deleteList(listId: string): Promise<ListActionResult & { snapshot?: ListSnapshot }> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await deleteListRow(viewer, listId);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return { snapshot: result.snapshot };
}

export async function restoreList(snapshot: ListSnapshot): Promise<ListActionResult & { id?: string }> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await restoreListRow(viewer, snapshot);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return { id: result.id };
}

export async function addItem(listId: string, fields: { text: string; note?: string | null }): Promise<ListActionResult & { id?: string }> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await addItemRow(viewer, listId, fields);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return { id: result.id };
}

export async function updateItem(itemId: string, fields: { text?: string; note?: string | null }): Promise<ListActionResult> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await updateItemRow(viewer, itemId, fields);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return {};
}

export async function setItemChecked(itemId: string, checked: boolean): Promise<ListActionResult> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await setItemCheckedRow(viewer, itemId, checked === true);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return {};
}

export async function deleteItem(itemId: string): Promise<ListActionResult & { snapshot?: ListItemSnapshot }> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await deleteItemRow(viewer, itemId);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return { snapshot: result.snapshot };
}

export async function clearDone(listId: string): Promise<ListActionResult & { snapshots?: ListItemSnapshot[] }> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await clearDoneRows(viewer, listId);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return { snapshots: result.snapshots };
}

export async function restoreItems(listId: string, snapshots: ListItemSnapshot[]): Promise<ListActionResult> {
  const viewer = await viewerOf();
  if (!viewer) return { error: NOT_SIGNED_IN };
  const result = await restoreItemsRows(viewer, listId, snapshots);
  if ("error" in result) return { error: result.error };
  refreshLists();
  return {};
}
