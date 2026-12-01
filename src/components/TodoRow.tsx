"use client";

import { RoundCheck } from "./RoundCheck";
import { todoRowParts } from "@/lib/lists/todoGroups";
import type { CalendarDate } from "@/lib/householdDate";
import type { CalendarTaskView } from "@/lib/types";

/**
 * One task on the To-do list: a round check (a 24px circle inside a 48px
 * target), then the title with one line under it (the people, the "Do it on"
 * day, the "Due Fri" tag). A checked task is struck through AND shows a tick.
 * `canCheck` false draws the circle disabled and dimmed (the server still
 * guards the real write). Tapping the title opens the task sheet.
 */
export function TodoRow({
  task,
  today,
  checked,
  canCheck,
  onToggle,
  onOpen,
}: {
  task: CalendarTaskView;
  today: CalendarDate;
  checked: boolean;
  canCheck: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const parts = todoRowParts(task, today);
  // A checked task is finished, so nothing on it reads as late.
  const doItOnWarn = !checked && parts.doItOnLate ? "text-warn" : "";
  const dueWarn = !checked && parts.dueLate ? "text-warn" : "";
  const hasLine = parts.names !== "" || parts.doItOn !== null || parts.due !== null;

  return (
    <li className="flex min-h-14 items-center pr-4">
      <button
        type="button"
        onClick={onToggle}
        disabled={!canCheck}
        aria-pressed={checked}
        aria-label={task.title}
        className={`flex h-12 w-12 shrink-0 items-center justify-center ${canCheck ? "" : "opacity-40"}`}
      >
        <RoundCheck checked={checked} color="sage" />
      </button>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-14 min-w-0 flex-1 flex-col justify-center py-2 text-left"
      >
        <span className={`block break-words text-base ${checked ? "text-muted line-through" : ""}`}>{task.title}</span>
        {hasLine && (
          <span className="block text-sm text-muted">
            {parts.names}
            {parts.doItOn && (
              <>
                {parts.names && " · "}
                <span className={doItOnWarn}>{parts.doItOn}</span>
              </>
            )}
            {parts.due && (
              <>
                {(parts.names || parts.doItOn) && " · "}
                <span className={`font-semibold ${dueWarn}`}>{parts.due}</span>
              </>
            )}
          </span>
        )}
      </button>
    </li>
  );
}
