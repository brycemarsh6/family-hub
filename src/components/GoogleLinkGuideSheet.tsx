"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { GoogleLinkGuidePicture } from "@/components/GoogleLinkGuidePictures";
import { GUIDE_STEP_COUNT, GUIDE_WORDS, guideStepOf, guideStepWords } from "@/lib/googleLinkGuide";

const PRIMARY = "min-h-12 w-full rounded-xl bg-accent px-4 text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50";
const GREY = "min-h-12 w-full rounded-xl bg-surface-2 px-4 text-base font-semibold text-fg transition-opacity active:opacity-80 disabled:opacity-50";

/**
 * "Linking Google, step by step": one sheet with an internal view (the intro,
 * then steps 1 to 4), never stacked modals. "Go to Google" on the intro or on
 * the last step hands off to `onGoToGoogle` (the caller starts the link).
 * The X, the backdrop and Escape close it, except while the hand-off is in flight.
 */
export function GoogleLinkGuideSheet({
  address,
  onClose,
  onGoToGoogle,
  pending,
  error,
}: {
  address: string;
  onClose: () => void;
  onGoToGoogle: () => void;
  pending: boolean;
  error: string | null;
}) {
  // Portaled to document.body, which only exists in the browser (NavDrawer's pattern).
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  // null is the intro; 0 to 3 are steps 1 to 4.
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, pending]);

  const steps = guideStepWords(address);
  const current = step === null ? null : steps[step];
  const heading = current ? current.title : GUIDE_WORDS.introTitle;

  const sheet = (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label={GUIDE_WORDS.closeLabel} disabled={pending} onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="relative flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            {step !== null && (
              <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-muted">
                {steps.map((_, index) => (
                  <span key={index} aria-hidden="true" className={`h-2 w-2 rounded-full ${index <= step ? "bg-accent" : "bg-line"}`} />
                ))}
                <span className="ml-1">{guideStepOf(step)}</span>
              </div>
            )}
            <h2 className="text-lg font-bold">{heading}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label={GUIDE_WORDS.closeLabel}
            className="-mr-1 -mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-muted active:bg-surface-2 disabled:opacity-50"
          >
            <X aria-hidden="true" size={22} />
          </button>
        </div>

        {current && step !== null ? (
          <>
            <p className="mb-3 text-base leading-snug">{current.body}</p>
            {current.action && <p className="mb-3 text-base font-semibold leading-snug">{current.action}</p>}
            <GoogleLinkGuidePicture step={step} address={address} />
            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => setStep(step === 0 ? null : step - 1)} className={GREY}>
                {GUIDE_WORDS.back}
              </button>
              {step < GUIDE_STEP_COUNT - 1 ? (
                <button type="button" onClick={() => setStep(step + 1)} className={PRIMARY}>
                  {GUIDE_WORDS.next}
                </button>
              ) : (
                <button type="button" onClick={onGoToGoogle} disabled={pending} className={PRIMARY}>
                  {GUIDE_WORDS.goToGoogle}
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="mb-2 text-base leading-snug">{GUIDE_WORDS.introBody}</p>
            <p className="mb-4 text-base text-muted">{GUIDE_WORDS.introTime}</p>
            <div className="flex flex-col gap-3">
              <button type="button" onClick={() => setStep(0)} className={PRIMARY}>
                {GUIDE_WORDS.showMe}
              </button>
              <button type="button" onClick={onGoToGoogle} disabled={pending} className={GREY}>
                {GUIDE_WORDS.skip}
              </button>
            </div>
          </>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-warn">
            {error}
          </p>
        )}
      </div>
    </div>
  );

  return mounted ? createPortal(sheet, document.body) : null;
}
