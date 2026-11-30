"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, Lock, Pencil, Trash2 } from "lucide-react";
import { ActionSheet } from "./ActionSheet";
import { BackLink } from "./BackLink";
import { ListsPortal } from "./ListsSplit";
import { NewItemLine, QuickListItemRow } from "./QuickListItemRow";
import { QuickListItemSheet } from "./QuickListItemSheet";
import { QuickListSheet, type ListSheetFields } from "./QuickListSheet";
import { UndoBar } from "./UndoBar";
import { handOverListDelete, showListUndoBar } from "./listUndo";
import {
  addItem,
  clearDone,
  deleteItem,
  restoreItems,
  setItemChecked,
  updateItem,
  updateList,
} from "@/app/actions/lists";
import type { ListViewer } from "@/lib/lists/access";
import { listColorVar } from "@/lib/lists/listLook";
import { nextSortOrder, splitItems } from "@/lib/lists/listRules";
import type { ListDetail, ListItemRow } from "@/lib/listsRead";
import { useUndoBar } from "@/lib/useUndoBar";
import {
  CLEAR,
  DELETE_LIST,
  DONE_CLEARED_MESSAGE,
  EDIT_LIST_TITLE,
  EMPTY_ITEMS_BODY,
  EMPTY_ITEMS_TITLE,
  HIDE,
  ITEM_DELETED_MESSAGE,
  LISTS_PAGE_TITLE,
  LIST_OPTIONS_LABEL,
  PRIVATE_ICON_LABEL,
  SAVE_FAILED,
  SHOW,
  doneCount,
} from "@/lib/listVocabulary";

type Meta = Pick<ListDetail, "name" | "color" | "icon" | "isPrivate">;

type ItemChange =
  | { type: "add"; item: ListItemRow }
  | { type: "toggle"; id: string; checkedAt: Date | null }
  | { type: "edit"; id: string; text: string; note: string | null }
  | { type: "delete"; id: string }
  | { type: "clear" };

function applyItemChange(items: ListItemRow[], change: ItemChange): ListItemRow[] {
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

const TEMP_PREFIX = "temp-";

/** One list's page body (the page owns the guard and the read): header, title, items, the New item line and the done bar. */
export function QuickListView({ list, viewer }: { list: ListDetail; viewer: ListViewer }) {
  const router = useRouter();
  const [meta, applyMeta] = useOptimistic<Meta, ListSheetFields>(
    {
      name: list.name,
      color: list.color,
      icon: list.icon,
      isPrivate: list.isPrivate,
    },
    (current, fields) => ({ ...current, ...fields }),
  );
  const [items, applyItems] = useOptimistic(list.items, applyItemChange);
  const [, startTransition] = useTransition();
  const { bar, showBar, closeBar } = useUndoBar();

  const [menuOpen, setMenuOpen] = useState(false);
  const [editingList, setEditingList] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  // Items checked during this visit stay in place, struck through, until the next
  // page load, so a slipped tap is one tap to undo. Plain state: a fresh visit starts empty.
  const [stay, setStay] = useState<ReadonlySet<string>>(new Set());
  const [draft, setDraft] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const tempCount = useRef(0);

  const { open: inPlace, done: pile } = splitItems(
    items.map((item) => ({
      item,
      sortOrder: item.sortOrder,
      createdAt: item.createdAt,
      checkedAt: stay.has(item.id) ? null : item.checkedAt,
    })),
  );
  const checkedTotal = items.filter((item) => item.checkedAt !== null).length;
  const editingItem = items.find((item) => item.id === editingItemId);

  function fail(message: string) {
    showBar({ message, tone: "warn" });
  }

  /** Runs a write; a refusal or a thrown error shows a warn bar and gives null. */
  async function attempt<T extends { error?: string }>(call: () => Promise<T>): Promise<T | null> {
    try {
      const result = await call();
      if (!result.error) return result;
      fail(result.error);
    } catch {
      fail(SAVE_FAILED);
    }
    return null;
  }

  function toggle(item: ListItemRow) {
    const checkedAt = item.checkedAt === null ? new Date() : null;
    if (checkedAt) setStay((current) => new Set(current).add(item.id));
    startTransition(async () => {
      applyItems({ type: "toggle", id: item.id, checkedAt });
      await attempt(() => setItemChecked(item.id, checkedAt !== null));
    });
  }

  function remove(item: ListItemRow) {
    startTransition(async () => {
      applyItems({ type: "delete", id: item.id });
      const snapshot = (await attempt(() => deleteItem(item.id)))?.snapshot;
      if (snapshot) {
        showListUndoBar({
          showBar,
          closeBar,
          message: ITEM_DELETED_MESSAGE,
          restore: () => restoreItems(list.id, [snapshot]),
        });
      }
    });
  }

  function clear() {
    setStay(new Set());
    startTransition(async () => {
      applyItems({ type: "clear" });
      const snapshots = (await attempt(() => clearDone(list.id)))?.snapshots;
      if (snapshots && snapshots.length > 0) {
        showListUndoBar({
          showBar,
          closeBar,
          message: DONE_CLEARED_MESSAGE,
          restore: () => restoreItems(list.id, snapshots),
        });
      }
    });
  }

  function submitDraft() {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    setAddError(null);
    tempCount.current += 1;
    const tempId = `${TEMP_PREFIX}${tempCount.current}`;
    startTransition(async () => {
      applyItems({
        type: "add",
        item: {
          id: tempId,
          text,
          note: null,
          checkedAt: null,
          checkedById: null,
          sortOrder: nextSortOrder(items),
          createdAt: new Date(),
        },
      });
      let problem: string | undefined;
      try {
        problem = (await addItem(list.id, { text })).error;
      } catch {
        problem = SAVE_FAILED;
      }
      if (problem) {
        setAddError(problem);
        // Give the words back so nothing typed is lost (unless the next item is already typing).
        setDraft((current) => (current === "" ? text : current));
      }
    });
  }

  function saveItem(id: string, fields: { text: string; note: string | null }): Promise<string | null> {
    return new Promise((resolve) => {
      startTransition(async () => {
        applyItems({ type: "edit", id, ...fields });
        try {
          resolve((await updateItem(id, fields)).error ?? null);
        } catch {
          resolve(SAVE_FAILED);
        }
      });
    });
  }

  function saveList(fields: ListSheetFields): Promise<string | null> {
    return new Promise((resolve) => {
      startTransition(async () => {
        applyMeta(fields);
        try {
          resolve((await updateList(list.id, fields)).error ?? null);
        } catch {
          resolve(SAVE_FAILED);
        }
      });
    });
  }

  function removeList() {
    setMenuOpen(false);
    // Lists home runs the delete and raises the Undo bar (listUndo.ts), so this
    // page is already gone when the list is and never flashes the 404.
    handOverListDelete(list.id);
    router.push("/lists");
  }

  function renderRow(entry: { item: ListItemRow }, checked: boolean) {
    const { item } = entry;
    return (
      <QuickListItemRow
        key={item.id}
        item={{ id: item.id, text: item.text, note: item.note, checked }}
        color={meta.color}
        saving={item.id.startsWith(TEMP_PREFIX)}
        onToggle={() => toggle(item)}
        onOpen={() => setEditingItemId(item.id)}
        onDelete={() => remove(item)}
      />
    );
  }

  const titleBody = (
    <>
      <span className="min-w-0 break-words">{meta.name}</span>
      {meta.isPrivate && <Lock role="img" aria-label={PRIVATE_ICON_LABEL} size={18} className="shrink-0 text-muted" />}
    </>
  );

  return (
    <div>
      <div className="flex items-start justify-between">
        {/* On a wide screen the lists beside this pane are the way back. */}
        <div className="@min-[52rem]:hidden">
          <BackLink href="/lists" label={LISTS_PAGE_TITLE} />
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label={LIST_OPTIONS_LABEL}
          className="ml-auto flex h-11 w-11 items-center justify-center text-accent active:opacity-70"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-current">
            <Ellipsis aria-hidden="true" size={18} />
          </span>
        </button>
      </div>

      {/* The page's h1 on one screen, an h2 under "Lists" when both panes show (display:none keeps the other out of the outline). */}
      <h1
        className="mb-3 flex items-center gap-2 text-3xl font-bold tracking-tight @min-[52rem]:hidden"
        style={{ color: listColorVar(meta.color) }}
      >
        {titleBody}
      </h1>
      <h2
        className="mb-3 hidden items-center gap-2 text-3xl font-bold tracking-tight @min-[52rem]:flex"
        style={{ color: listColorVar(meta.color) }}
      >
        {titleBody}
      </h2>

      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {inPlace.map((entry) => renderRow(entry, entry.item.checkedAt !== null))}
        <NewItemLine draft={draft} onDraft={setDraft} onSubmit={submitDraft} />
      </ul>

      {items.length === 0 && (
        <p className="mt-3 px-1 text-sm text-muted">
          {EMPTY_ITEMS_TITLE}. {EMPTY_ITEMS_BODY}
        </p>
      )}
      {addError && (
        <p role="alert" className="mt-3 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          {addError}
        </p>
      )}

      {checkedTotal > 0 && (
        <div className="mt-4 flex items-center justify-between px-1">
          <span className="text-sm text-muted">{doneCount(checkedTotal)}</span>
          <div className="flex gap-1">
            {pile.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDone((current) => !current)}
                aria-expanded={showDone}
                className="min-h-11 rounded-lg px-3 text-sm font-semibold text-accent active:opacity-70"
              >
                {showDone ? HIDE : SHOW}
              </button>
            )}
            <button
              type="button"
              onClick={clear}
              className="min-h-11 rounded-lg px-3 text-sm font-semibold text-accent active:opacity-70"
            >
              {CLEAR}
            </button>
          </div>
        </div>
      )}

      {showDone && pile.length > 0 && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {pile.map((entry) => renderRow(entry, true))}
        </ul>
      )}

      {(menuOpen || editingList || editingItem || bar) && (
        <ListsPortal>
          {menuOpen && (
            <ActionSheet
              title={LIST_OPTIONS_LABEL}
              onClose={() => setMenuOpen(false)}
              items={[
                {
                  label: EDIT_LIST_TITLE,
                  icon: <Pencil aria-hidden="true" size={20} />,
                  onClick: () => {
                    setMenuOpen(false);
                    setEditingList(true);
                  },
                },
                {
                  label: DELETE_LIST,
                  icon: <Trash2 aria-hidden="true" size={20} />,
                  onClick: removeList,
                  destructive: true,
                },
              ]}
            />
          )}
          {editingList && (
            <QuickListSheet
              list={{ ...meta, createdById: list.createdById }}
              viewer={viewer}
              onSubmit={saveList}
              onClose={() => setEditingList(false)}
            />
          )}
          {editingItem && (
            <QuickListItemSheet
              text={editingItem.text}
              note={editingItem.note}
              onSave={(fields) => saveItem(editingItem.id, fields)}
              onClose={() => setEditingItemId(null)}
            />
          )}

          {bar && <UndoBar key={bar.id} {...bar} onClose={closeBar} />}
        </ListsPortal>
      )}
    </div>
  );
}
