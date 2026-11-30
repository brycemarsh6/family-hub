"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { setUpWeeklyPlan } from "@/app/actions/weeklyPlan";
import { WEEKLY_PLAN_WORDS, weeklyPlanSetupCount } from "@/lib/weeklyPlanVocabulary";

/**
 * The first-visit card: the intro, "Set up with the suggested list" and
 * "Start with an empty list" (a link to Topics, which makes nothing). Setup is
 * a real write, so the button waits for the server and shows a refusal inline.
 */
export function WeeklyPlanSetup() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSetUp() {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await setUpWeeklyPlan();
        if (result.error) setError(result.error);
      } catch {
        setError(WEEKLY_PLAN_WORDS.offlineError);
      }
    });
  }

  return (
    <div className="max-w-xl rounded-2xl border border-line bg-surface p-4">
      <p className="text-sm text-muted">{WEEKLY_PLAN_WORDS.intro}</p>
      <button
        type="button"
        onClick={handleSetUp}
        disabled={pending}
        className="mt-4 min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
      >
        {WEEKLY_PLAN_WORDS.setUpButton}
      </button>
      <p className="mt-2 text-sm text-muted">{weeklyPlanSetupCount()}</p>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}
      <Link
        href="/weekly-planning/topics"
        className="mt-3 flex min-h-12 w-full items-center justify-center rounded-xl border border-line text-base font-medium transition-colors active:bg-surface-2"
      >
        {WEEKLY_PLAN_WORDS.emptyListButton}
      </Link>
    </div>
  );
}
