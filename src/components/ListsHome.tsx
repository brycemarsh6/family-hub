"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useOptimistic, useState, useSyncExternalStore } from "react";
import { Plus } from "lucide-react";
import { EmptyState } from "./EmptyState";
import { ListsPortal } from "./ListsSplit";
import { TodoCards } from "./TodoCards";
import { QuickListRow } from "./QuickListRow";
import { QuickListSheet, type ListSheetFields } from "./QuickListSheet";
import { UndoBar } from "./UndoBar";
import { createList, deleteList, restoreList, updateList } from "@/app/actions/lists";
import { TEMP_PREFIX, isTempId } from "@/lib/lists/listItemChanges";
import type { ListSnapshot } from "@/lib/lists/listSnapshot";
import type { ListSummary } from "@/lib/listsRead";
import {
  handOverListDelete,
  peekListDelete,
  peekListDeleteOnServer,
  showListUndoBar,
  subscribeListUndo,
  takeListDelete,
} from "@/lib/listUndo";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import { useUndoBar } from "@/lib/useUndoBar";
import {
  ADD_LIST,
  EMPTY_LISTS_BODY,
  EMPTY_LISTS_TITLE,
  LISTS_SECTION_TITLE,
  LIST_DELETED_MESSAGE,
} from "@/lib/listVocabulary";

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

/** The Lists home body: the "My lists" card (or the empty state) and Add list. The page owns the h1. */
export function ListsHome({
  lists,
  canUsePrivate,
  activeId,
  currentId,
  todoCounts,
  todoActive = false,
}: {
  lists: ListSummary[];
  /** Whether this login may switch Private on for a new list (the page works it out; no role comes here). */
  canUsePrivate: boolean;
  /** The list the right pane shows (tints its row on a wide screen). */
  activeId?: string;
  /** The list whose own page this is (/lists/[id] only): aria-current, and deleting it leaves the page. */
  currentId?: string;
  /** The two numbers on the To-do cards (plain numbers; the page reads them with loadTodoCounts). */
  todoCounts: { open: number; todayAndOverdue: number };
  /** True on /lists/todo: the To-do card is marked open. */
  todoActive?: boolean;
}) {
  const [optimisticLists, applyOptimistic] = useOptimistic(lists, applyChange);
  const { run } = useOptimisticRun(applyOptimistic);
  const router = useRouter();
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

  function save(fields: ListSheetFields, id: string | null): Promise<string | null> {
    return new Promise((resolve) => {
      run(
        id
          ? { type: "edit", id, fields }
          : {
              type: "add",
              list: {
                id: `${TEMP_PREFIX}${Date.now()}`,
                name: fields.name,
                color: fields.color,
                icon: fields.icon,
                isPrivate: fields.isPrivate ?? false,
                canMakePrivate: canUsePrivate,
                itemsLeft: 0,
              },
            },
        () => (id ? updateList(id, fields) : createList(fields)),
        () => resolve(null),
        resolve,
      );
    });
  }

  function remove(id: string) {
    // The open list's own page would 404 once it is gone: leave it first, the way its own Delete does.
    if (id === currentId) {
      handOverListDelete(id);
      router.push("/lists");
      return;
    }
    let snapshot: ListSnapshot | undefined;
    run(
      { type: "delete", id },
      async () => {
        const result = await deleteList(id);
        snapshot = result.snapshot;
        return result;
      },
      () => {
        if (!snapshot) return;
        const saved = snapshot;
        showListUndoBar({ showBar, closeBar, message: LIST_DELETED_MESSAGE, restore: () => restoreList(saved) });
      },
      (message) => showBar({ message, tone: "warn" }),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <TodoCards open={todoCounts.open} todayAndOverdue={todoCounts.todayAndOverdue} active={todoActive} />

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
                saving={isTempId(list.id)}
                active={list.id === activeId}
                current={list.id === currentId}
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
              showPrivate={canUsePrivate}
              onSubmit={(fields) => save(fields, null)}
              onClose={() => setSheet(null)}
            />
          )}
          {editing && (
            <QuickListSheet
              list={editing}
              showPrivate={editing.canMakePrivate}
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
