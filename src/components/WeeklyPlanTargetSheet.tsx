"use client";

import { useEffect, useState, useTransition } from "react";
import { QuantityStepper } from "./QuantityStepper";
import { setHabitTarget } from "@/app/actions/habits";
import { PERIOD_LABELS } from "@/lib/goalVocabulary";
import { HABIT_TIMES_LIMITS } from "@/lib/habitVocabulary";
import { WEEKLY_HOURS_RANGE, type HabitTargetView } from "@/lib/habitTarget";
import { formatHours } from "@/lib/habitsHours";
import { WEEKLY_PLAN_LINK_WORDS as WORDS, targetWas } from "@/lib/weeklyPlanLinkVocabulary";

/**
 * A plan's weekly target on its own, from a tap on the plan in a step: the habit's
 * name, a stepper, what it was ("This stays the target every week until you change
 * it."), Save, and "Edit everything" for the rest. A daily habit has no number to
 * change here, so it shows only its words and Edit everything. It saves through
 * `setHabitTarget` (one write, so Habits & Chores and the goal agree) and tells the
 * step; the step reads the links again.
 */
export function WeeklyPlanTargetSheet({
  habitId,
  title,
  target,
  onClose,
  onSaved,
  onEditEverything,
}: {
  habitId: string;
  title: string;
  target: HabitTargetView;
  onClose: () => void;
  onSaved: () => void;
  onEditEverything: () => void;
}) {
  const hours = target.track === "hours";
  const start = target.track === "hours" ? Math.min(Math.max(Math.round(target.weeklyHours), WEEKLY_HOURS_RANGE.min), WEEKLY_HOURS_RANGE.max) : target.times;
  const [value, setValue] = useState(start);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const daily = target.track === "checks" && target.period === "day";
  const was = target.track === "hours" ? formatHours(target.weeklyHours * 60) : String(target.times);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await setHabitTarget(habitId, hours ? { weeklyHours: value } : { times: value });
        if (result.error) return setError(result.error);
        onSaved();
      } catch {
        setError(WORDS.saveError);
      }
    });
  }

  const max = hours ? WEEKLY_HOURS_RANGE.max : target.track === "checks" && target.period === "month" ? HABIT_TIMES_LIMITS.monthly : HABIT_TIMES_LIMITS.weekly;
  const min = hours ? WEEKLY_HOURS_RANGE.min : 1;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="min-w-0 flex-1 text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="flex min-h-11 items-center rounded-lg px-3 text-base font-semibold text-accent transition-colors active:bg-surface-2">
            {WORDS.cancel}
          </button>
        </div>

        {daily ? (
          <p className="text-base font-medium">{PERIOD_LABELS.day}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <QuantityStepper
                value={value}
                unit={hours ? (value === 1 ? "hour" : "hours") : value === 1 ? "time" : "times"}
                min={min}
                max={max}
                onChange={setValue}
                label={title}
              />
              <span className="text-base text-muted">{target.track === "checks" ? PERIOD_LABELS[target.period] : PERIOD_LABELS.week}</span>
            </div>
            <p className="mt-3 text-sm text-muted">{targetWas(was)}</p>
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 border-t border-line pt-4">
          {!daily && (
            <button
              type="button"
              onClick={save}
              disabled={pending || value === start}
              className="min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
            >
              {pending ? "Saving…" : WORDS.save}
            </button>
          )}
          <button type="button" onClick={onEditEverything} disabled={pending} className="min-h-12 w-full rounded-xl text-base font-semibold text-accent transition-colors active:bg-surface-2 disabled:opacity-50">
            {WORDS.editEverything}
          </button>
        </div>
      </div>
    </div>
  );
}
