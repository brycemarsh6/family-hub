"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { WEEKLY_PLAN_SESSION_WORDS as WORDS } from "@/lib/weeklyPlanSessionVocabulary";

/**
 * The session's bottom bar (moved out of WeeklyPlanSession.tsx by mission 103):
 * sticky so it stays above the home bar, the errors sit over Back and Next, and
 * Next becomes Finish when no later topic is left to open.
 */
export function WeeklyPlanSessionBar({
  errors,
  canGoBack,
  hasNext,
  finishing,
  onBack,
  onNext,
  onFinish,
}: {
  errors: string[];
  canGoBack: boolean;
  hasNext: boolean;
  finishing: boolean;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
}) {
  return (
    <div
      className="sticky bottom-0 z-20 mt-6 -mx-4 border-t border-line bg-bg px-4 pt-3"
      style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
    >
      {errors.length > 0 && (
        <div role="alert" className="mb-3 flex flex-col gap-1 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          {[...new Set(errors)].map((message, at) => (
            <p key={at}>{message}</p>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onBack}
          disabled={!canGoBack}
          className="flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl border border-line bg-surface text-base font-semibold transition-colors active:bg-surface-2 disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" size={18} />
          {WORDS.backButton}
        </button>
        {hasNext ? (
          <button
            type="button"
            onClick={onNext}
            className="flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80"
          >
            {WORDS.nextButton}
            <ChevronRight aria-hidden="true" size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onFinish}
            disabled={finishing}
            className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-60"
          >
            {WORDS.finishButton}
          </button>
        )}
      </div>
    </div>
  );
}
