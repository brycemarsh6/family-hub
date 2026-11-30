"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { ChevronRight, Lock, Pencil, Trash2 } from "lucide-react";
import { ListIconCircle } from "./ListIcon";
import { SwipeActions } from "./SwipeActions";
import { listColorVar } from "@/lib/lists/listLook";
import type { ListSummary } from "@/lib/listsRead";
import { DELETE, EDIT, LEFT_SUFFIX, PRIVATE_ICON_LABEL, deleteListLabel, editListLabel } from "@/lib/listVocabulary";

/** One row of the "My lists" card: icon circle, name, a lock on a private list, items left, chevron. Swipe for Edit then Delete. */
export function QuickListRow({
  list,
  saving,
  active = false,
  current = false,
  onEdit,
  onDelete,
}: {
  list: ListSummary;
  /** True for a list the server has not confirmed yet: no page to open, no swipe actions. */
  saving: boolean;
  /** True for the list shown in the right pane: a soft tint of its color, drawn only on a wide screen (one screen shows no tint). */
  active?: boolean;
  /** True only for the list whose own page this is (/lists/[id]): aria-current. /lists marks no row. */
  current?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const body = (
    <>
      <ListIconCircle icon={list.icon} color={list.color} />
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className="truncate text-base">{list.name}</span>
        {list.isPrivate && (
          <Lock role="img" aria-label={PRIVATE_ICON_LABEL} size={14} className="shrink-0 text-muted" />
        )}
      </span>
      <span className={`flex shrink-0 items-center gap-1.5 text-base ${active ? "text-muted-strong" : "text-muted"}`}>
        <span>
          {list.itemsLeft}
          <span className="sr-only"> {LEFT_SUFFIX}</span>
        </span>
        <ChevronRight aria-hidden="true" size={18} />
      </span>
    </>
  );
  const rowClass = "flex min-h-14 items-center gap-3 px-4";

  return (
    <li>
      {saving ? (
        <div aria-busy="true" className={`${rowClass} opacity-60`}>
          {body}
        </div>
      ) : (
        <SwipeActions
          actions={[
            {
              label: EDIT,
              accessibleLabel: editListLabel(list.name),
              icon: <Pencil aria-hidden="true" size={18} />,
              onAction: onEdit,
              tone: "neutral",
            },
            {
              label: DELETE,
              accessibleLabel: deleteListLabel(list.name),
              icon: <Trash2 aria-hidden="true" size={18} />,
              onAction: onDelete,
              tone: "danger",
            },
          ]}
        >
          <Link
            href={`/lists/${list.id}`}
            aria-current={current ? "page" : undefined}
            style={
              active
                ? ({ "--row-tint": `color-mix(in srgb, ${listColorVar(list.color)} 14%, var(--surface))` } as CSSProperties)
                : undefined
            }
            className={`${rowClass} transition-colors active:bg-surface-2 ${active ? "@min-[52rem]:bg-[var(--row-tint)]" : ""}`}
          >
            {body}
          </Link>
        </SwipeActions>
      )}
    </li>
  );
}
