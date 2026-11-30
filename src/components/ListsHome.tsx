"use client";

import { usePathname } from "next/navigation";
import { useEffect, useOptimistic, useState, useSyncExternalStore, useTransition } from "react";
import { Plus } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { ListsPortal } from "./ListsSplit";
import { QuickListRow } from "./QuickListRow";
import { QuickListSheet, type ListSheetFields } from "./QuickListSheet";
import { UndoBar } from "./UndoBar";
import { createList, deleteList, restoreList, updateList } from "@/app/actions/lists";
import type { ListViewer } from "@/lib/lists/access";
import type { ListSummary } from "@/lib/listsRead";
import type { ListSnapshot } from "@/lib/listWrites";
import { useUndoBar } from "@/lib/useUndoBar";
import {
  ADD_LIST,
  EMPTY_LISTS_BODY,
  EMPTY_LISTS_TITLE,
  LISTS_SECTION_TITLE,
  LIST_DELETED_MESSAGE,
  SAVE_FAILED,
} from "@/lib/listVocabulary";
import { peekListDelete, peekListDeleteOnServer, showListUndoBar, subscribeListUndo, takeListDelete } from "./listUndo";

type Change =
  | { type: "add"; list: ListSummary }
  | { type: "edit"; id: string; fields: ListSheetFields }
  | { type: "delete"; id: string };

function applyChange(lists: ListSummary[], change: Change): ListSummary[] {
  switch (change.type) {
    case "add":
      return [...lists, change.list];
    case "edit":
      return lists.map((list) => (list.id === change.id ? { ...list, ...change.fields } : list));
    case "delete":
      return lists.filter((list) => list.id !== change.id);
  }
}

const TEMP_PREFIX = "temp-";

/** The Lists home body: the "My lists" card (or the empty state) and Add list. The page owns the h1. */
export function ListsHome({
  lists,
  viewer,
  activeId,
}: {
  lists: ListSummary[];
  viewer: ListViewer;
  activeId?: string;
}) {
  const [optimisticLists, applyOptimistic] = useOptimistic(lists, applyChange);
  const [, startTransition] = useTransition();
  // null = closed, "new" = the New list sheet, else the id being edited.
  const [sheet, setSheet] = useState<"new" | string | null>(null);
  const { bar, showBar, closeBar } = useUndoBar();
  const editing = sheet && sheet !== "new" ? optimisticLists.find((list) => list.id === sheet) : undefined;

  // A list deleted from its own page leaves its delete for us (listUndo.ts). Only
  // the copy on /lists takes it: on /lists/[id] this one is still beside the open page.
  const onListsPage = usePathname() === "/lists";
  const handedOver = useSyncExternalStore(subscribeListUndo, peekListDelete, peekListDeleteOnServer);
  useEffect(() => {
    if (!handedOver || !onListsPage) return;
    const id = takeListDelete();
    if (id) remove(id);
    // remove only reads stable values from this render's closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handedOver, onListsPage]);

  function showUndoFor(snapshot: ListSnapshot) {
    showListUndoBar({
      showBar,
      closeBar,
      message: LIST_DELETED_MESSAGE,
      restore: () => restoreList(snapshot),
    });
  }

  function save(fields: ListSheetFields, id: string | null): Promise<string | null> {
    return new Promise((resolve) => {
      startTransition(async () => {
        if (id) {
          applyOptimistic({ type: "edit", id, fields });
        } else {
          applyOptimistic({
            type: "add",
            list: {
              id: `${TEMP_PREFIX}${Date.now()}`,
              name: fields.name,
              color: fields.color,
              icon: fields.icon,
              isPrivate: fields.isPrivate ?? false,
              createdById: viewer.userId,
              itemsLeft: 0,
            },
          });
        }
        try {
          const result = id ? await updateList(id, fields) : await createList(fields);
          resolve(result.error ?? null);
        } catch {
          resolve(SAVE_FAILED);
        }
      });
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      applyOptimistic({ type: "delete", id });
      try {
        const result = await deleteList(id);
        if (result.error) showBar({ message: result.error, tone: "warn" });
        else if (result.snapshot) showUndoFor(result.snapshot);
      } catch {
        showBar({ message: SAVE_FAILED, tone: "warn" });
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* L3: the To-do card and the "Today and overdue" card go here, above "My lists". */}

      {optimisticLists.length === 0 ? (
        <EmptyState emoji="📝" title={EMPTY_LISTS_TITLE} hint={EMPTY_LISTS_BODY} />
      ) : (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-xl font-bold">{LISTS_SECTION_TITLE}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {optimisticLists.map((list) => (
              <QuickListRow
                key={list.id}
                list={list}
                saving={list.id.startsWith(TEMP_PREFIX)}
                active={list.id === activeId}
                onEdit={() => setSheet(list.id)}
                onDelete={() => remove(list.id)}
              />
            ))}
          </ul>
        </section>
      )}

      <button
        type="button"
        onClick={() => setSheet("new")}
        className="flex min-h-12 items-center gap-1.5 self-end rounded-xl px-2 text-base font-semibold text-accent active:opacity-70"
      >
        <Plus aria-hidden="true" size={22} />
        {ADD_LIST}
      </button>

      {(sheet || bar) && (
        <ListsPortal>
          {sheet === "new" && (
            <QuickListSheet
              list={null}
              viewer={viewer}
              onSubmit={(fields) => save(fields, null)}
              onClose={() => setSheet(null)}
            />
          )}
          {editing && (
            <QuickListSheet
              list={editing}
              viewer={viewer}
              onSubmit={(fields) => save(fields, editing.id)}
              onClose={() => setSheet(null)}
            />
          )}
          {bar && <UndoBar key={bar.id} {...bar} onClose={closeBar} />}
        </ListsPortal>
      )}
    </div>
  );
}
