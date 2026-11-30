"use client";

import { useEffect } from "react";
import { TaskForm } from "./TaskForm";
import { CLOSE, NEW_TASK } from "@/lib/listVocabulary";
import type { CalendarPersonView } from "@/lib/types";

/** The New task sheet on the To-do list: L2's TaskForm with "Do it on" starting OFF. Same bottom-sheet shape as QuickListItemSheet. */
export function TodoNewTaskSheet({
  people,
  currentUserId,
  onSaved,
  onClose,
}: {
  /** Active people only: a new task is never for a deactivated person. */
  people: CalendarPersonView[];
  currentUserId: string;
  onSaved: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label={CLOSE} onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={NEW_TASK}
        className="relative flex max-h-[90dvh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{NEW_TASK}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={CLOSE}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-xl text-muted transition-colors hover:bg-surface-2"
          >
            ×
          </button>
        </div>
        <TaskForm people={people} currentUserId={currentUserId} startWithNoDay onSaved={onSaved} />
      </div>
    </div>
  );
}
