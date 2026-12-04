"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { Check, Clock, type LucideIcon } from "lucide-react";
import { ListColorCircle } from "./ListIcon";
import { useTabletViewing } from "./TabletViewingProvider";
import { listColorVar, type ListColor } from "@/lib/lists/listLook";
import { filteredTodoCounts } from "@/lib/lists/todoFilter";
import { TODAY_AND_OVERDUE, TODO_TITLE, todoCardLabel } from "@/lib/listVocabulary";
import type { TodoCardsData } from "@/lib/todoRead";
import { useTodoFilter } from "@/lib/useTodoFilter";

function TodoCard({
  label,
  count,
  Icon,
  color,
  active,
}: {
  label: string;
  count: number;
  Icon: LucideIcon;
  color: ListColor;
  active: boolean;
}) {
  return (
    <li className="h-full">
      <Link
        href="/lists/todo"
        aria-label={todoCardLabel(label, count)}
        aria-current={active ? "page" : undefined}
        style={
          active
            ? ({ "--row-tint": `color-mix(in srgb, ${listColorVar(color)} 14%, var(--surface))` } as CSSProperties)
            : undefined
        }
        className={`flex h-full min-h-24 flex-col justify-between gap-2 rounded-2xl border border-line bg-surface p-3 transition-colors active:bg-surface-2 ${active ? "@min-[52rem]:bg-[var(--row-tint)]" : ""}`}
      >
        <span className="flex items-start justify-between gap-2">
          <ListColorCircle color={color} Glyph={Icon} />
          <span aria-hidden="true" className="text-3xl font-bold leading-none">
            {count}
          </span>
        </span>
        <span aria-hidden="true" className="text-base">
          {label}
        </span>
      </Link>
    </li>
  );
}

/**
 * The two cards above "My lists": every open task, and the ones due today or late. Both numbers
 * follow the viewer's To-do People filter (mission 117), counted here with the page's own rule.
 */
export function TodoCards({ data, active }: { data: TodoCardsData; active: boolean }) {
  const viewingId = useTabletViewing()?.viewingId ?? null;
  const { hidden } = useTodoFilter(data.viewerId, viewingId, data.personIds);
  const { open, todayAndOverdue } = filteredTodoCounts(data.tasks, data.today, hidden);
  return (
    <ul className="grid grid-cols-2 gap-3">
      <TodoCard label={TODO_TITLE} count={open} Icon={Check} color="sage" active={active} />
      <TodoCard label={TODAY_AND_OVERDUE} count={todayAndOverdue} Icon={Clock} color="brick" active={false} />
    </ul>
  );
}
