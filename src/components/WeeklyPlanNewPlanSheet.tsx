"use client";

import { HabitForm } from "./HabitForm";
import { StepFormSheet, StepSheetLoader } from "./WeeklyPlanStepFormSheet";
import { loadHabitFormData } from "@/app/actions/habits";
import type { LifeArea } from "@/lib/goalVocabulary";
import { WEEKLY_PLAN_LINK_WORDS } from "@/lib/weeklyPlanLinkVocabulary";

/**
 * "Habit or chore" on the step: always the full habit form, made not private on a Together topic. The form's optional Goal row offers
 * the step's linked goals (`goals`, those the viewer may edit) with `goalId` picked first; a goal picked files the habit under it.
 * The parent links what was made to the step and closes.
 */
export function WeeklyPlanNewPlanSheet({
  goalId,
  goals,
  area,
  together,
  togetherWith,
  onClose,
  onHabitMade,
}: {
  /** The goal that starts picked, if any. */
  goalId: string | null;
  /** The step's linked goals the viewer may edit. */
  goals: { id: string; title: string }[];
  area: LifeArea;
  together: boolean;
  /** A Together topic's other people (ids); the habit form starts on Together with them. Empty otherwise. */
  togetherWith: string[];
  onClose: () => void;
  /** A habit was made (and filed under the goal, if one was picked): link it to the topic. */
  onHabitMade: (habitId: string, notice?: string) => void;
}) {
  const title = WEEKLY_PLAN_LINK_WORDS.newPlanTitle;
  return (
    <StepSheetLoader title={title} load={() => loadHabitFormData()} onClose={onClose}>
      {(data) => (
        <StepFormSheet title={title} onClose={onClose}>
          <HabitForm
            people={data.people}
            viewerId={data.viewerId}
            thisWeekStart={data.thisWeekStart}
            nextWeekStart={data.nextWeekStart}
            canSetStars={data.canSetStars}
            defaultLifeArea={area}
            privateHidden={together}
            startTogetherWith={togetherWith}
            goalChoices={goals}
            defaultGoalId={goalId}
            onSaved={onHabitMade}
          />
        </StepFormSheet>
      )}
    </StepSheetLoader>
  );
}
