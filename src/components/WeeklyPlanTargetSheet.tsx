"use client";

import { useState, useTransition } from "react";
import { QuantityStepper } from "./QuantityStepper";
import { StepFormSheet } from "./WeeklyPlanStepFormSheet";
import { setHabitTarget } from "@/app/actions/habits";
import { PERIOD_LABELS } from "@/lib/goalVocabulary";
import { HOURS_LIMITS } from "@/lib/habitHoursVocabulary";
import { HABIT_TIMES_LIMITS } from "@/lib/habitVocabulary";
import type { HabitTargetView } from "@/lib/habitTarget";
import { formatHours } from "@/lib/habitsHours";
import { WEEKLY_PLAN_LINK_WORDS as WORDS, targetFieldLabel, targetStepperUnit, targetWas } from "@/lib/weeklyPlanLinkVocabulary";

/**
 * A plan's weekly target on its own, from a tap on the plan in a step: the habit's
 * name, a label ("Times a week"), a stepper whose unit is the whole phrase ("3 times
 * a week"), what it was ("This stays the target every week until you change it."),
 * Save, and "Edit everything" for the rest. A daily habit has no number to change
 * here, so it shows only its words and Edit everything. It saves through
 * `setHabitTarget` (one write, so Habits & Chores and the goal agree) and tells the
 * step; the step reads the links again. It wears the step's shared frame.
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
  // What is stored (a 6½ hours habit is 6.5); the stepper shows whole hours, so it starts at the nearest one.
  const stored = target.track === "hours" ? target.weeklyMinutes / 60 : target.times;
  const [value, setValue] = useState(target.track === "hours" ? Math.min(Math.max(Math.round(stored), HOURS_LIMITS.targetMinHours), HOURS_LIMITS.targetMaxHours) : stored);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const daily = target.track === "checks" && target.period === "day";
  const was = target.track === "hours" ? formatHours(target.weeklyMinutes) : String(target.times);

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await setHabitTarget(habitId, hours ? { weeklyMinutes: value * 60 } : { times: value });
        if (result.error) return setError(result.error);
        onSaved();
      } catch {
        setError(WORDS.saveError);
      }
    });
  }

  const max = hours ? HOURS_LIMITS.targetMaxHours : target.track === "checks" && target.period === "month" ? HABIT_TIMES_LIMITS.monthly : HABIT_TIMES_LIMITS.weekly;
  const min = hours ? HOURS_LIMITS.targetMinHours : 1;

  return (
    <StepFormSheet title={title} onClose={onClose}>
      {daily ? (
        <p className="text-base font-medium">{PERIOD_LABELS.day}</p>
      ) : (
        <>
          <span className="mb-2 block text-sm text-muted">{targetFieldLabel(target)}</span>
          <QuantityStepper value={value} unit={targetStepperUnit(value, target)} min={min} max={max} onChange={setValue} label={title} />
          <p className="mt-3 text-sm text-muted">{targetWas(was, target.track === "checks" ? target.period : "week")}</p>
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
            disabled={pending || value === stored}
            className="min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
          >
            {pending ? WORDS.saving : WORDS.save}
          </button>
        )}
        <button type="button" onClick={onEditEverything} disabled={pending} className="min-h-12 w-full rounded-xl text-base font-semibold text-accent transition-colors active:bg-surface-2 disabled:opacity-50">
          {WORDS.editEverything}
        </button>
      </div>
    </StepFormSheet>
  );
}
