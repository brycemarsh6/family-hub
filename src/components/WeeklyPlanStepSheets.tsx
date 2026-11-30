"use client";

import { useState } from "react";
import { CheckInSheet } from "./CheckInSheet";
import { GoalForm } from "./GoalForm";
import { HabitForm } from "./HabitForm";
import { PlanItemSheet } from "./PlanItemSheet";
import { WeeklyPlanLinkPicker } from "./WeeklyPlanLinkPicker";
import { Loaded, StepFormSheet, WeeklyPlanNewPlanSheet } from "./WeeklyPlanNewPlanSheet";
import { WeeklyPlanTargetSheet } from "./WeeklyPlanTargetSheet";
import { loadHabitFormData } from "@/app/actions/habits";
import { loadGoalFormValues } from "@/app/actions/goals";
import { loadPlanItemForEdit } from "@/app/actions/planItems";
import { linkWeeklyPlanItem, refreshWeeklyPlanLinks } from "@/app/actions/weeklyPlanLinks";
import { HOUSEHOLD_TIME_ZONE } from "@/lib/constants";
import type { LifeArea } from "@/lib/goalVocabulary";
import { calendarDateInZone } from "@/lib/householdDate";
import type { LinkDraft, LinkTarget } from "@/lib/useWeeklyPlanLinks";
import type { Pickables, PlanLinkView, WeeklyPlanTopicLinks } from "@/lib/weeklyPlanLinkRead";
import { WEEKLY_PLAN_LINK_WORDS as WORDS } from "@/lib/weeklyPlanLinkVocabulary";

/** The one sheet open on a step, or none. A new sheet replaces the one before it (never two overlays). */
export type StepSheet =
  | { kind: "picker"; pick: "goal" | "plan" }
  | { kind: "newGoal" }
  | { kind: "newPlan"; goalId: string | null }
  | { kind: "target"; plan: PlanLinkView }
  | { kind: "editGoal"; goalId: string }
  | { kind: "checkIn"; goalId: string }
  | { kind: "editItem"; planItemId: string }
  | { kind: "editHabit"; habitId: string };

/**
 * Every sheet a step opens (mission 100): the picker, a new goal, a new plan, a
 * plan's target, Edit goal, Check in, and Edit everything for a plan. `sheet` is
 * the step's one open sheet; this draws it. What a sheet changes is read again
 * with `refreshWeeklyPlanLinks` (the links are state in the session, so a page
 * refresh would not show it) and handed up through `onFresh`.
 */
export function WeeklyPlanStepSheets({
  sheet,
  onSheet,
  topicId,
  week,
  area,
  together,
  links,
  pickables,
  onToggle,
  onFresh,
  onFail,
}: {
  sheet: StepSheet | null;
  onSheet: (next: StepSheet | null) => void;
  topicId: string;
  week: string;
  area: LifeArea;
  /** A Together topic: a new goal or habit made here is shared, never private. */
  together: boolean;
  links: WeeklyPlanTopicLinks;
  pickables: Pickables;
  onToggle: (target: LinkTarget, draft: LinkDraft) => void;
  onFresh: (links: WeeklyPlanTopicLinks) => void;
  onFail: (message: string) => void;
}) {
  const [today] = useState(() => calendarDateInZone(new Date(), HOUSEHOLD_TIME_ZONE));
  const close = () => onSheet(null);

  /** Reads the topic's links again after a change made elsewhere (a goal, a number, a target, a plan). */
  async function refresh() {
    try {
      const result = await refreshWeeklyPlanLinks({ topicId, week });
      if (result.links) onFresh(result.links);
      else if (result.error) onFail(result.error);
    } catch {
      onFail(WORDS.saveError);
    }
  }

  /** Links what a sheet just made to this topic. The make worked, so a failed link says so and points at the list. */
  async function linkMade(target: { goalId: string } | { habitId: string }) {
    try {
      const result = await linkWeeklyPlanItem({ topicId, week, ...target });
      if (result.links) onFresh(result.links);
      else onFail(WORDS.linkedButFailed);
    } catch {
      onFail(WORDS.linkedButFailed);
    }
  }

  if (!sheet) return null;

  if (sheet.kind === "picker") {
    const goal = sheet.pick === "goal";
    return (
      <WeeklyPlanLinkPicker
        kind={sheet.pick}
        topicArea={area}
        choices={goal ? pickables.goals : pickables.habits}
        linkedIds={new Set(goal ? links.goals.map((entry) => entry.goalId) : links.plans.map((entry) => entry.habitId))}
        onToggle={onToggle}
        onNew={() => onSheet(goal ? { kind: "newGoal" } : { kind: "newPlan", goalId: null })}
        onClose={close}
      />
    );
  }

  if (sheet.kind === "newGoal") {
    return (
      <StepFormSheet title={WORDS.newGoalTitle} onClose={close}>
        <GoalForm
          mode="create"
          today={today}
          defaultArea={area}
          defaultOwnership={together ? "together" : "mine"}
          privateHidden={together}
          onSaved={(goalId) => {
            close();
            void linkMade({ goalId });
          }}
        />
      </StepFormSheet>
    );
  }

  if (sheet.kind === "newPlan") {
    return (
      <WeeklyPlanNewPlanSheet
        goals={links.goals.filter((goal) => goal.editable).map((goal) => ({ goalId: goal.goalId, title: goal.title }))}
        startGoalId={sheet.goalId}
        area={area}
        together={together}
        onClose={close}
        onItemSaved={() => void refresh()}
        onHabitMade={(habitId) => {
          close();
          void linkMade({ habitId });
        }}
      />
    );
  }

  if (sheet.kind === "target") {
    const { plan } = sheet;
    if (!plan.target) return null;
    return (
      <WeeklyPlanTargetSheet
        habitId={plan.habitId}
        title={plan.title}
        target={plan.target}
        onClose={close}
        onSaved={() => {
          close();
          void refresh();
        }}
        onEditEverything={() => onSheet(plan.planItemId ? { kind: "editItem", planItemId: plan.planItemId } : { kind: "editHabit", habitId: plan.habitId })}
      />
    );
  }

  if (sheet.kind === "editGoal") {
    return (
      <Loaded key={sheet.goalId} title={WORDS.editGoalTitle} load={() => loadGoalFormValues(sheet.goalId)} onClose={close}>
        {(data) => (
          <StepFormSheet title={WORDS.editGoalTitle} onClose={close}>
            <GoalForm
              mode="edit"
              goalId={sheet.goalId}
              initial={data.values}
              today={data.today}
              onSaved={() => {
                close();
                void refresh();
              }}
            />
          </StepFormSheet>
        )}
      </Loaded>
    );
  }

  if (sheet.kind === "checkIn") {
    const goal = links.goals.find((entry) => entry.goalId === sheet.goalId);
    if (!goal?.checkIn) return null;
    const { unit, start, target, current } = goal.checkIn;
    return <CheckInSheet goal={{ id: goal.goalId, measureUnit: unit, startValue: start, targetValue: target, currentValue: current }} onClose={close} onSaved={() => void refresh()} />;
  }

  if (sheet.kind === "editItem") {
    return (
      <Loaded key={sheet.planItemId} title={WORDS.editEverything} load={() => loadPlanItemForEdit(sheet.planItemId)} onClose={close}>
        {(data) => <PlanItemSheet goalId={data.goalId} goalTitle={data.goalTitle} goalArea={data.goalArea} initial={data.item} habitOnly onClose={close} onSaved={() => void refresh()} />}
      </Loaded>
    );
  }

  return (
    <Loaded key={sheet.habitId} title={WORDS.editEverything} load={() => loadHabitFormData(sheet.habitId)} onClose={close}>
      {(data) => (
        <StepFormSheet title={WORDS.editEverything} onClose={close}>
          <HabitForm
            people={data.people}
            viewerId={data.viewerId}
            thisSunday={data.thisSunday}
            nextSunday={data.nextSunday}
            initial={data.initial}
            canSetStars={data.canSetStars}
            privateHidden={together}
            onSaved={() => {
              close();
              void refresh();
            }}
          />
        </StepFormSheet>
      )}
    </Loaded>
  );
}
