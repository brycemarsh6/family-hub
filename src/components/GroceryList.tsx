"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { GroceryRow } from "./GroceryRow";
import {
  GroceryItemEditSheet,
  type GroceryItemEdits,
} from "./GroceryItemEditSheet";
import { EmptyState } from "./EmptyState";
import { UndoBar } from "./UndoBar";
import {
  categoryIcon,
  categoryOrder,
  STORE_ICON as StoreIcon,
} from "@/lib/constants";
import { ALL_FILTER, UNASSIGNED_FILTER, storeFilterOptions } from "@/lib/storeList";
import { columnCountFor, splitByWeight } from "@/lib/splitColumns";
import { useContainerWidth } from "@/lib/useContainerWidth";
import type { GroceryItemView } from "@/lib/types";
import { showListUndoBar } from "@/lib/listUndo";
import { ITEM_DELETED_MESSAGE } from "@/lib/listVocabulary";
import type { GrocerySnapshot } from "@/lib/grocerySnapshot";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import { useUndoBar } from "@/lib/useUndoBar";
import {
  toggleGroceryItem,
  setGroceryQuantity,
  editGroceryItem,
  deleteGroceryItem,
  restoreGroceryItem,
} from "@/app/actions/groceries";

// Every way the list can change on screen before the server has caught up.
type Change =
  | { type: "toggle"; id: string }
  | { type: "quantity"; id: string; quantity: number }
  | { type: "edit"; id: string; edits: GroceryItemEdits }
  | { type: "delete"; id: string };

function applyChange(
  items: GroceryItemView[],
  change: Change,
): GroceryItemView[] {
  switch (change.type) {
    case "toggle":
      return items.map((item) =>
        item.id === change.id ? { ...item, checked: !item.checked } : item,
      );
    case "quantity":
      return items.map((item) =>
        item.id === change.id ? { ...item, quantity: change.quantity } : item,
      );
    case "edit":
      return items.map((item) =>
        item.id === change.id ? { ...item, ...change.edits } : item,
      );
    case "delete":
      return items.filter((item) => item.id !== change.id);
  }
}

// Wide pages (STRUCTURE.md "Wide pages"): on a landscape iPad the groups sit
// in 2 columns. The split is made in JavaScript from the group order and row
// counts (splitColumns.ts), not with CSS `columns`, because CSS columns
// balance by measured height. The split stays put as groups open and close;
// checking off rows can still move a group, because the weights are the
// unchecked counts. The measured wrapper (gridRef) holds the list only: the
// edit sheet at the bottom is its sibling, never inside it (Wide pages rule 1).
const ALL = ALL_FILTER;
const UNASSIGNED = UNASSIGNED_FILTER;

export function GroceryList({
  items,
  stores,
}: {
  items: GroceryItemView[];
  /** The household's saved store list, in order. */
  stores: string[];
}) {
  // useOptimistic gives us a copy of the list we're allowed to fib about.
  // We update it the instant a button is tapped so the screen responds
  // immediately, then the real answer arrives from the server a moment later
  // and quietly replaces it. Without this, every tap would feel laggy.
  const [optimisticItems, applyOptimistic] = useOptimistic(items, applyChange);
  const [, startTransition] = useTransition();
  const [chosenFilter, setStoreFilter] = useState<string>(ALL);
  // Which item (if any) has its edit sheet open. Just an id, not the item
  // itself, so the sheet always reads the latest optimistic data for it —
  // same reasoning as PantryList.
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingItem = optimisticItems.find((item) => item.id === editingId);

  const gridRef = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(gridRef);
  const columns = columnCountFor(width, 2);
  const gridStyle = {
    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
  };

  // Deletes go through the house wrapper so a failed one brings the row back
  // with a warn bar; a good one raises "Item deleted" with Undo.
  const deleteRun = useOptimisticRun(applyOptimistic).run;
  const { bar, showBar, closeBar } = useUndoBar();

  function remove(id: string) {
    let snapshot: GrocerySnapshot | undefined;
    deleteRun(
      { type: "delete", id },
      async () => {
        const result = await deleteGroceryItem(id);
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
          restore: () => restoreGroceryItem(saved),
        });
      },
      (message) => showBar({ message, tone: "warn" }),
    );
  }

  function run(change: Change, serverAction: () => Promise<void>) {
    startTransition(async () => {
      applyOptimistic(change);
      await serverAction();
    });
  }

  // If the chosen store's chip is gone (its last item was bought or removed),
  // fall back to All instead of showing an empty list with no chip lit.
  const filterOptions = [ALL, UNASSIGNED, ...storeFilterOptions(stores, optimisticItems.map((i) => i.store))];
  const storeFilter = filterOptions.includes(chosenFilter) ? chosenFilter : ALL;
  // The chosen chip vanished, so we fell back to All: scroll the chip row back
  // to its start so All is in view (only when that happens, not every render).
  const fellBack = storeFilter !== chosenFilter;
  const chipRow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (fellBack) chipRow.current?.scrollTo({ left: 0 });
  }, [fellBack]);

  const filteredByStore =
    storeFilter === ALL
      ? optimisticItems
      : storeFilter === UNASSIGNED
        ? optimisticItems.filter((item) => !item.store)
        : optimisticItems.filter((item) => item.store === storeFilter);

  const unchecked = filteredByStore.filter((item) => !item.checked);
  const checked = filteredByStore.filter((item) => item.checked);

  // Group the still-to-buy items by category, ordered roughly the way you walk
  // a supermarket, so the list matches the route rather than the alphabet.
  const groups = new Map<string, GroceryItemView[]>();
  for (const item of unchecked) {
    const existing = groups.get(item.category);
    if (existing) existing.push(item);
    else groups.set(item.category, [item]);
  }
  const sortedGroups = [...groups.entries()].sort(
    ([a], [b]) => categoryOrder(a) - categoryOrder(b),
  );

  const emptyTitle =
    storeFilter === ALL
      ? "The list is empty"
      : storeFilter === UNASSIGNED
        ? "Nothing without a store yet"
        : `Nothing from ${storeFilter}`;

  function renderRow(item: GroceryItemView) {
    return (
      <GroceryRow
        key={item.id}
        item={item}
        onToggle={() =>
          run({ type: "toggle", id: item.id }, () => toggleGroceryItem(item.id))
        }
        onQuantityChange={(quantity) =>
          run({ type: "quantity", id: item.id, quantity }, () =>
            setGroceryQuantity(item.id, quantity),
          )
        }
        onEdit={() => setEditingId(item.id)}
        onDelete={() => remove(item.id)}
      />
    );
  }

  return (
    <div>
      {/*
        Store filter chips — same pattern as Inventory's location chips.
        There's no per-store icon (Lucide has no Walmart or Costco logo), so
        every chip but "All" shares one generic storefront icon.
      */}
      <div ref={chipRow} className="-mx-4 mb-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max gap-2">
          {filterOptions.map((option) => {
            const active = storeFilter === option;
            const count =
              option === ALL
                ? optimisticItems.length
                : option === UNASSIGNED
                  ? optimisticItems.filter((item) => !item.store).length
                  : optimisticItems.filter((item) => item.store === option)
                      .length;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setStoreFilter(option)}
                aria-pressed={active}
                className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors ${
                  active
                    ? "border-accent bg-accent text-accent-fg"
                    : "border-line bg-surface text-muted"
                }`}
              >
                {option !== ALL && <StoreIcon aria-hidden="true" size={16} />}
                {option} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* One wrapper for every state (list or empty), so the measured element
          never changes under the observer. */}
      <div ref={gridRef}>
        {filteredByStore.length === 0 ? (
          <EmptyState
            emoji="🛒"
            title={emptyTitle}
            hint="Add something below, or pull in what's running low from the inventory."
          />
        ) : (
          <div className="space-y-6">
            {sortedGroups.length > 0 && (
            <div className="grid items-start gap-x-4" style={gridStyle}>
              {splitByWeight(
                sortedGroups,
                columns,
                ([, categoryItems]) => categoryItems.length + 1,
              ).map((column, c) => (
                <div key={c} className="space-y-6">
                  {column.map(([category, categoryItems]) => {
                    const CategoryIcon = categoryIcon(category);
                    return (
                      <section key={category}>
                        <h2 className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold uppercase tracking-wide text-muted">
                          <CategoryIcon aria-hidden="true" size={16} />
                          {category}
                          <span className="font-normal normal-case">
                            ({categoryItems.length})
                          </span>
                        </h2>
                        <ul className="space-y-2">
                          {categoryItems.map((item) => renderRow(item))}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              ))}
            </div>
            )}

            {unchecked.length === 0 && (
              <p className="max-w-[35rem] rounded-xl bg-accent-soft px-4 py-3 text-base font-medium text-accent">
                Everything on the list is in the trolley. 🎉
              </p>
            )}

            {checked.length > 0 && (
              <section>
                <h2 className="mb-2 px-1 text-sm font-semibold uppercase tracking-wide text-muted">
                  In the trolley ({checked.length})
                </h2>
                <div className="grid items-start gap-x-4" style={gridStyle}>
                  {splitByWeight(checked, columns, () => 1).map((column, c) => (
                    <ul key={c} className="space-y-2 opacity-60">
                      {column.map((item) => renderRow(item))}
                    </ul>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {bar && <UndoBar key={bar.id} {...bar} onClose={closeBar} abovePinnedBar />}

      {editingItem && (
        <GroceryItemEditSheet
          item={editingItem}
          stores={stores}
          onClose={() => setEditingId(null)}
          onSave={(edits) => {
            run({ type: "edit", id: editingItem.id, edits }, () =>
              editGroceryItem(editingItem.id, edits),
            );
            setEditingId(null);
          }}
          onDelete={() => {
            remove(editingItem.id);
            setEditingId(null);
          }}
        />
      )}
    </div>
  );
}
