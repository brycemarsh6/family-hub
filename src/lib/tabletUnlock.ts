// A parent's PIN unlock on the wall tablet (mission 113), held in React memory
// only. It remembers the PIN and how many times the screensaver had come on
// (`screensaverSignal.ts`) when it was typed; it is good only while that count
// has not moved, so the screensaver coming on forgets it. Pure.

export type TabletUnlock = { pin: string; count: number };

/** The PIN still good for the current screensaver count, or null (no unlock, or the screensaver came on since). */
export function unlockedPin(unlock: TabletUnlock | null, count: number): string | null {
  return unlock !== null && unlock.count === count ? unlock.pin : null;
}
