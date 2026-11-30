"use client";

import { useState } from "react";
import { HabitForm } from "./HabitForm";
import { PlanItemSheet } from "./PlanItemSheet";
import { StepFormSheet, StepSheetLoader } from "./WeeklyPlanStepFormSheet";
import { loadHabitFormData } from "@/app/actions/habits";
import type { LifeArea } from "@/lib/goalVocabulary";
import { WEEKLY_PLAN_LINK_WORDS as WORDS } from "@/lib/weeklyPlanLinkVocabulary";

const CHIP = "flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors";

/** "For": the topic's goals you can change, then "On its own". `value` is a goal id, or null for on its own. */
function ForChips({ goals, value, onChange }: { goals: { goalId: string; title: string }[]; value: string | null; onChange: (next: string | null) => void }) {
  return (
    <div role="group" aria-label={WORDS.forLabel} className="mb-4">
      <span className="mb-2 block text-sm text-muted">{WORDS.forLabel}</span>
      <div className="flex flex-wrap gap-2">
        {goals.map((goal) => (
          <button key={goal.goalId} type="button" aria-pressed={value === goal.goalId} onClick={() => onChange(goal.goalId)} className={`${CHIP} ${value === goal.goalId ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-fg"}`}>
            {goal.title}
          </button>
        ))}
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={`${CHIP} ${value === null ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-fg"}`}>
          {WORDS.onItsOwn}
        </button>
      </div>
    </div>
  );
}

/**
 * "+ New plan" on the step: pick what it is For (this topic's goals you can change, else On its own), then fill in the plan.
 * Under a goal it is the plan item sheet (habits only); on its own it is the full habit form, made not private on a Together topic.
 * Switching the chip starts the other form fresh (a typed name is not carried over). The parent links what was made and closes.
 * Both paths read "New plan" with a close control, and the chips stay drawn while the habit form loads. `PlanItemSheet` keeps what is its
 * own and is not on the step's frame: a "for <goal>" line under the title and a × (not Cancel) as its close.
 */
export function WeeklyPlanNewPlanSheet({
  goals,
  startGoalId,
  area,
  together,
  togetherWith,
  onClose,
  onItemSaved,
  onHabitMade,
}: {
  /** This topic's linked goals the viewer may edit. */
  goals: { goalId: string; title: string }[];
  /** The goal the sheet was opened from, if any. */
  startGoalId: string | null;
  area: LifeArea;
  together: boolean;
  /** A Together topic's other people (ids); the habit form starts on Together with them. Empty otherwise. */
  togetherWith: string[];
  onClose: () => void;
  /** A plan was added under a goal: the links need a fresh read. */
  onItemSaved: () => void;
  /** A habit was made on its own: link it to the topic. */
  onHabitMade: (habitId: string) => void;
}) {
  const [choice, setChoice] = useState<string | null>(startGoalId ?? goals[0]?.goalId ?? null);
  const chips = <ForChips goals={goals} value={choice} onChange={setChoice} />;
  const goal = goals.find((entry) => entry.goalId === choice);

  if (goal) {
    return <PlanItemSheet key={goal.goalId} goalId={goal.goalId} goalTitle={goal.title} goalArea={area} habitOnly header={chips} title={WORDS.newPlanTitle} onClose={onClose} onSaved={onItemSaved} />;
  }
  return (
    <StepSheetLoader key="own" title={WORDS.newPlanTitle} load={() => loadHabitFormData()} onClose={onClose} lead={chips}>
      {(data) => (
        <StepFormSheet title={WORDS.newPlanTitle} onClose={onClose}>
          {chips}
          <HabitForm
            people={data.people}
            viewerId={data.viewerId}
            thisWeekStart={data.thisWeekStart}
            nextWeekStart={data.nextWeekStart}
            canSetStars={data.canSetStars}
            defaultLifeArea={area}
            privateHidden={together}
            startTogetherWith={togetherWith}
            onSaved={onHabitMade}
          />
        </StepFormSheet>
      )}
    </StepSheetLoader>
  );
}
