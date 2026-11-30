"use client";

import { chipClass } from "./ParticipantPicker";
import { HABIT_GOAL_WORDS as WORDS } from "@/lib/habitGoalFiling";

/** The habit form's optional "Goal" row (a Weekly Planning step passes its linked goals): one chip per goal, then None. One choice; `value` null is None. */
export function HabitGoalField({ goals, value, onChange }: { goals: { id: string; title: string }[]; value: string | null; onChange: (next: string | null) => void }) {
  return (
    <div role="group" aria-label={WORDS.goalLabel} className="flex flex-col gap-2">
      <span className="text-sm font-semibold">
        {WORDS.goalLabel} <span className="ml-1 text-xs font-normal text-muted">{WORDS.optional}</span>
      </span>
      <div className="flex flex-wrap gap-2">
        {goals.map((goal) => (
          <button key={goal.id} type="button" aria-pressed={value === goal.id} onClick={() => onChange(goal.id)} className={chipClass(value === goal.id)}>
            {goal.title}
          </button>
        ))}
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={chipClass(value === null)}>
          {WORDS.none}
        </button>
      </div>
      <p className="text-xs text-muted">{WORDS.helper}</p>
    </div>
  );
}
