"use client";

import { useState, useTransition } from "react";
import { QuantityStepper } from "./QuantityStepper";
import { StepFormSheet } from "./WeeklyPlanStepFormSheet";
import { setHabitTarget } from "@/app/actions/habits";
import { PERIOD_LABELS } from "@/lib/goalVocabulary";
import { HABIT_TIMES_LIMITS } from "@/lib/habitVocabulary";
import { startingTarget, stepTarget, targetStepperValue, weeklyTargetRange, type HabitTargetView } from "@/lib/habitTarget";
import { formatTime } from "@/lib/habitsHours";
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
  const unit = target.track === "hours" ? target.timeUnit : "hours";
  // What is stored (a 6½ hours habit is 6.5); a time habit's stepper starts at the nearest step of its unit. `value` is minutes for a time habit, the count for a checks habit.
  const stored = target.track === "hours" ? target.weeklyMinutes : target.times;
  const [value, setValue] = useState(target.track === "hours" ? startingTarget(target.weeklyMinutes, unit) : target.times);
  const shown = hours ? targetStepperValue(value, unit) : value;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const daily = target.track === "checks" && target.period === "day";
  const was = target.track === "hours" ? formatTime(target.weeklyMinutes, unit) : String(target.times);

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await setHabitTarget(habitId, hours ? { weeklyMinutes: value } : { times: value });
        if (result.error) return setError(result.error);
        onSaved();
      } catch {
        setError(WORDS.saveError);
      }
    });
  }

  const range = weeklyTargetRange(unit);
  const max = hours ? targetStepperValue(range.max, unit) : target.track === "checks" && target.period === "month" ? HABIT_TIMES_LIMITS.monthly : HABIT_TIMES_LIMITS.weekly;
  const min = hours ? targetStepperValue(range.min, unit) : 1;

  return (
    <StepFormSheet title={title} onClose={onClose}>
      {daily ? (
        <p className="text-base font-medium">{PERIOD_LABELS.day}</p>
      ) : (
        <>
          <span className="mb-2 block text-sm text-muted">{targetFieldLabel(target)}</span>
          <QuantityStepper value={shown} unit={targetStepperUnit(shown, target)} min={min} max={max} onChange={(next) => setValue(hours ? stepTarget(value, next > shown ? 1 : -1, unit) : next)} label={title} />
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
