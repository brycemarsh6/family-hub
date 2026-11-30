"use client";

import { Check, Trash2 } from "lucide-react";
import { SwipeActions } from "./SwipeActions";
import { listColorVar, type ListColor } from "@/lib/lists/listLook";
import { ITEM_TEXT_MAX } from "@/lib/lists/listRules";
import { DELETE, NEW_ITEM_PLACEHOLDER, deleteItemLabel, editItemLabel } from "@/lib/listVocabulary";

export type ItemRowData = { id: string; text: string; note: string | null; checked: boolean };

/**
 * One item: a round check (a 24px circle inside a 44px target), the text with
 * its note under it (tap opens the item sheet), and a swipe for Delete. A
 * checked item is struck through AND shows a tick, so done never rides on the
 * line alone (DESIGN.md). `saving` is an item the server has not confirmed:
 * drawn, but not tappable yet and with no swipe actions.
 */
export function QuickListItemRow({
  item,
  color,
  saving,
  onToggle,
  onOpen,
  onDelete,
}: {
  item: ItemRowData;
  color: ListColor;
  saving: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const content = (
    <div className={`flex min-h-14 items-center pr-4 ${saving ? "opacity-60" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        disabled={saving}
        aria-pressed={item.checked}
        aria-label={item.text}
        className="flex h-12 w-12 shrink-0 items-center justify-center"
      >
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
            item.checked ? "border-transparent text-list-ink" : "border-muted"
          }`}
          style={item.checked ? { background: listColorVar(color) } : undefined}
        >
          {item.checked && <Check size={16} strokeWidth={3} />}
        </span>
      </button>
      <button
        type="button"
        onClick={onOpen}
        disabled={saving}
        aria-label={editItemLabel(item.text)}
        className="flex min-h-14 min-w-0 flex-1 flex-col justify-center py-2 text-left"
      >
        <span className={`block text-base ${item.checked ? "text-muted line-through" : ""}`}>{item.text}</span>
        {item.note && <span className="block text-sm text-muted">{item.note}</span>}
      </button>
    </div>
  );

  return (
    <li>
      {saving ? (
        content
      ) : (
        <SwipeActions
          actions={[
            {
              label: DELETE,
              accessibleLabel: deleteItemLabel(item.text),
              icon: <Trash2 aria-hidden="true" size={18} />,
              onAction: onDelete,
              tone: "danger",
            },
          ]}
        >
          {content}
        </SwipeActions>
      )}
    </li>
  );
}

/**
 * The "New item" line that ends the card: a dashed circle and an input. Enter
 * saves (the caller clears `draft` and the input keeps focus for the next
 * one); an empty Enter does nothing; leaving the field with text saves too.
 */
export function NewItemLine({
  draft,
  onDraft,
  onSubmit,
}: {
  draft: string;
  onDraft: (next: string) => void;
  onSubmit: () => void;
}) {
  return (
    <li>
      <div className="flex min-h-14 items-center pr-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center" aria-hidden="true">
          <span className="h-6 w-6 rounded-full border-2 border-dashed border-line-strong" />
        </span>
        <label className="flex-1">
          <span className="sr-only">{NEW_ITEM_PLACEHOLDER}</span>
          <input
            type="text"
            value={draft}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                onSubmit();
              }
            }}
            onBlur={onSubmit}
            maxLength={ITEM_TEXT_MAX}
            enterKeyHint="done"
            autoComplete="off"
            placeholder={NEW_ITEM_PLACEHOLDER}
            className="min-h-14 w-full bg-transparent text-base outline-none focus-visible:outline-offset-[-2px]! placeholder:text-muted"
          />
        </label>
      </div>
    </li>
  );
}
