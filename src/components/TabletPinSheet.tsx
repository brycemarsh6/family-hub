"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { PinPad } from "./PinPad";
import { checkTabletPin } from "@/app/actions/tabletSettings";
import { PIN_NOT_SET_TITLE, PIN_TITLE, REWARD_CLOSE_LABEL } from "@/lib/rewardVocabulary";
import { TABLET_PERMISSIONS_WORDS } from "@/lib/tabletPermissions";
import { SAVE_FAILED } from "@/lib/useOptimisticRun";

/**
 * The wall tablet's parent PIN pad in a sheet (mission 113), used in front of
 * the Permissions card (`purpose` "permissions", Unlock) and in front of
 * Customize (`purpose` "customize"). The 4th digit calls `checkTabletPin`; the
 * right PIN calls `onUnlocked(pin)` and the caller holds it in memory. A wrong
 * PIN shows its line on the pad, a lock greys the keys, and "no PIN set yet"
 * swaps the pad for a Close button (`notSet` starts there when the page already
 * knows). The PIN is never stored. Backdrop and Escape do nothing while the
 * check is in flight.
 */
export function TabletPinSheet({
  prompt,
  purpose,
  notSet: startsNotSet = false,
  onUnlocked,
  onClose,
}: {
  prompt: string;
  purpose: "customize" | "permissions";
  /** The page already knows no PIN is set: open on the "set one first" message. */
  notSet?: boolean;
  onUnlocked: (pin: string) => void;
  onClose: () => void;
}) {
  // The sheet is portaled to document.body, which only exists in the browser (NavDrawer's pattern).
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [error, setError] = useState<string | null>(null);
  const [lockMs, setLockMs] = useState<number | null>(null);
  const [notSet, setNotSet] = useState(startsNotSet);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, pending]);

  function handleComplete(pin: string) {
    if (pending) return;
    startTransition(async () => {
      try {
        const result = await checkTabletPin(purpose, pin);
        if (!result.error) {
          setError(null);
          setLockMs(null);
          return onUnlocked(pin);
        }
        const refusal = "pin" in result ? result : null;
        if (refusal?.pin === "notSet") setNotSet(true);
        setLockMs(refusal?.pin === "locked" ? (refusal.lockMs ?? null) : null);
        // The pad speaks for a lock; a wrong PIN or a plain refusal needs its line.
        setError(refusal?.pin === "locked" ? null : result.error);
      } catch {
        setError(SAVE_FAILED);
      }
    });
  }

  const sheet = (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label={REWARD_CLOSE_LABEL} disabled={pending} onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={PIN_TITLE}
        className="relative flex max-h-[90vh] w-full flex-col items-center overflow-y-auto rounded-t-2xl bg-surface p-4 text-center shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        {notSet ? (
          <>
            <h2 className="mt-3 text-lg font-semibold">{PIN_NOT_SET_TITLE}</h2>
            <p className="mt-1 text-sm text-muted">{TABLET_PERMISSIONS_WORDS.noPinHintTablet}</p>
            <div className="mt-5 flex w-full flex-col gap-2">
              <button type="button" onClick={onClose} className="min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80">
                {REWARD_CLOSE_LABEL}
              </button>
            </div>
          </>
        ) : (
          <PinPad heading={PIN_TITLE} prompt={prompt} onComplete={handleComplete} onCancel={onClose} error={error} lockMs={lockMs} busy={pending} />
        )}
      </div>
    </div>
  );

  return mounted ? createPortal(sheet, document.body) : null;
}
