"use client";

import { useOptimistic, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, Lock, Pencil, Trash2 } from "lucide-react";
import { ActionSheet } from "./ActionSheet";
import { BackLink } from "./BackLink";
import { ListsPortal } from "./ListsSplit";
import { NewItemLine, QuickListItemRow } from "./QuickListItemRow";
import { QuickListItemSheet } from "./QuickListItemSheet";
import { QuickListSheet, type ListSheetFields } from "./QuickListSheet";
import { UndoBar } from "./UndoBar";
import {
  addItem,
  clearDone,
  deleteItem,
  restoreItems,
  setItemChecked,
  updateItem,
  updateList,
} from "@/app/actions/lists";
import { applyItemChange, isTempId, TEMP_PREFIX, type ItemChange } from "@/lib/lists/listItemChanges";
import { listColorVar } from "@/lib/lists/listLook";
import { nextSortOrder, splitItems } from "@/lib/lists/listRules";
import type { ListDetail, ListItemRow } from "@/lib/listsRead";
import { handOverListDelete, showListUndoBar } from "@/lib/listUndo";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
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
  SHOW,
  doneCount,
} from "@/lib/listVocabulary";

type Meta = Pick<ListDetail, "name" | "color" | "icon" | "isPrivate">;

/** One list's page body (the page owns the guard and the read): header, title, items, the New item line and the done bar. */
export function QuickListView({ list }: { list: ListDetail }) {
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
  const [items, applyItems] = useOptimistic<ListItemRow[], ItemChange>(list.items, applyItemChange);
  // Every save below goes through these two: show now, ask the server, warn on a refusal.
  const itemRun = useOptimisticRun(applyItems).run;
  const metaRun = useOptimisticRun(applyMeta).run;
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

  function toggle(item: ListItemRow) {
    const checkedAt = item.checkedAt === null ? new Date() : null;
    if (checkedAt) setStay((current) => new Set(current).add(item.id));
    itemRun({ type: "toggle", id: item.id, checkedAt }, () => setItemChecked(item.id, checkedAt !== null), undefined, fail);
  }

  function remove(item: ListItemRow) {
    let snapshot: Awaited<ReturnType<typeof deleteItem>>["snapshot"];
    itemRun(
      { type: "delete", id: item.id },
      async () => {
        const result = await deleteItem(item.id);
        snapshot = result.snapshot;
        return result;
      },
      () => {
        if (!snapshot) return;
        const saved = snapshot;
        showListUndoBar({
          showBar,
          closeBar,
          message: ITEM_DELETED_MESSAGE,
          restore: () => restoreItems(list.id, [saved]),
        });
      },
      fail,
    );
  }

  function clear() {
    setStay(new Set());
    let snapshots: Awaited<ReturnType<typeof clearDone>>["snapshots"];
    itemRun(
      { type: "clear" },
      async () => {
        const result = await clearDone(list.id);
        snapshots = result.snapshots;
        return result;
      },
      () => {
        if (!snapshots || snapshots.length === 0) return;
        const saved = snapshots;
        showListUndoBar({
          showBar,
          closeBar,
          message: DONE_CLEARED_MESSAGE,
          restore: () => restoreItems(list.id, saved),
        });
      },
      fail,
    );
  }

  function submitDraft() {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    setAddError(null);
    tempCount.current += 1;
    itemRun(
      {
        type: "add",
        item: {
          id: `${TEMP_PREFIX}${tempCount.current}`,
          text,
          note: null,
          checkedAt: null,
          checkedById: null,
          sortOrder: nextSortOrder(items),
          createdAt: new Date(),
        },
      },
      () => addItem(list.id, { text }),
      undefined,
      (message) => {
        setAddError(message);
        // Give the words back so nothing typed is lost (unless the next item is already typing).
        setDraft((current) => (current === "" ? text : current));
      },
    );
  }

  function saveItem(id: string, fields: { text: string; note: string | null }): Promise<string | null> {
    return new Promise((resolve) => {
      itemRun({ type: "edit", id, ...fields }, () => updateItem(id, fields), () => resolve(null), resolve);
    });
  }

  function saveList(fields: ListSheetFields): Promise<string | null> {
    return new Promise((resolve) => {
      metaRun(fields, () => updateList(list.id, fields), () => resolve(null), resolve);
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
        saving={isTempId(item.id)}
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
              list={meta}
              showPrivate={list.canMakePrivate}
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
