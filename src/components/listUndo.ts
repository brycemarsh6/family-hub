// The one Undo bar line for Quick Lists (C2), and the tiny store that carries a
// list's pending delete from its own page to Lists home. Not a component: the
// bar itself is useUndoBar() + one <UndoBar> per screen, as CalendarViews mounts
// it. The restoring action comes in as an argument, so this file never imports
// from app/ (the same shape as showTaskCompleted in useUndoBar.ts).

import type { ShowBar } from "@/lib/useUndoBar";
import { UNDO, UNDO_FAILED } from "@/lib/listVocabulary";

/** Shows "<message>" with Undo. Undo closes the bar and calls `restore`; a refusal or a thrown error shows a warn bar. The action's own revalidate redraws the page. */
export function showListUndoBar({
  showBar,
  closeBar,
  message,
  restore,
}: {
  showBar: ShowBar;
  closeBar: () => void;
  message: string;
  restore: () => Promise<{ error?: string }>;
}) {
  showBar({
    message,
    tone: "neutral",
    actionLabel: UNDO,
    onAction: () => {
      closeBar();
      restore().then(
        (result) => {
          if (result.error) showBar({ message: result.error, tone: "warn" });
        },
        () => showBar({ message: UNDO_FAILED, tone: "warn" }),
      );
    },
  });
}

// A list deleted from its own page: the page routes to /lists and Lists home
// runs the delete there, so the open page is gone before the list is (no 404
// flash). The list id waits here until Lists home sees it on /lists. Read with
// useSyncExternalStore (DESIGN.md: browser-only reads), never with state set in an effect.
let pending: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function handOverListDelete(id: string) {
  pending = id;
  emit();
}

/** Takes the waiting list id (and empties the store), or null. */
export function takeListDelete(): string | null {
  const id = pending;
  pending = null;
  if (id) emit();
  return id;
}

export function subscribeListUndo(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function peekListDelete(): string | null {
  return pending;
}

export function peekListDeleteOnServer(): string | null {
  return null;
}
