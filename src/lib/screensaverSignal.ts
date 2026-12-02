// "The screensaver came on", as a tiny browser-only store (mission 113). The
// wall tablet's ScreensaverHost calls `noteScreensaverShown()` each time the
// screen goes from nothing showing to a slideshow or the sleep overlay; any
// component can read the running count with `useScreensaverCount()` and treat
// a value it remembered as stale once the count has moved on (the parent PIN
// unlock does; Build 4's face lens will too). The count lives in module memory
// only: it is never stored, and a reload starts it again at 0.

import { useSyncExternalStore } from "react";

let count = 0;
const listeners = new Set<() => void>();

/** Called by the screensaver host when it comes on. */
export function noteScreensaverShown(): void {
  count += 1;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** How many times the screensaver has come on since this page loaded (0 on the server). */
export function useScreensaverCount(): number {
  return useSyncExternalStore(
    subscribe,
    () => count,
    () => 0,
  );
}
