"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckInSheet } from "./CheckInSheet";
import { GoalForm } from "./GoalForm";
import { HabitForm } from "./HabitForm";
import { PlanItemSheet } from "./PlanItemSheet";
import { WeeklyPlanLinkPicker } from "./WeeklyPlanLinkPicker";
import { WeeklyPlanNewPlanSheet } from "./WeeklyPlanNewPlanSheet";
import { StepFormSheet, StepSheetLoader } from "./WeeklyPlanStepFormSheet";
import { WeeklyPlanTargetSheet } from "./WeeklyPlanTargetSheet";
import { loadHabitFormData } from "@/app/actions/habits";
import { loadGoalFormValues } from "@/app/actions/goals";
import { loadPlanItemForEdit } from "@/app/actions/planItems";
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
 * through the hook's queue (`onReload`; the links are state in the session, so a
 * page refresh alone would not show it), and what a sheet makes is linked the same
 * way (`onMade`). Either also refreshes the page, so the picker's lists
 * (`pickables`, props of the session) hold the new goal or habit; the session's
 * boxes and step are state and survive that.
 */
export function WeeklyPlanStepSheets({
  sheet,
  onSheet,
  area,
  together,
  togetherWith,
  links,
  pickables,
  onToggle,
  onMade,
  onReload,
  onNotice,
}: {
  sheet: StepSheet | null;
  onSheet: (next: StepSheet | null) => void;
  area: LifeArea;
  /** A Together topic: a new goal or habit made here is shared, never private. */
  together: boolean;
  /** A Together topic's other people (ids), empty otherwise: a plan made on its own starts on Together with them. */
  togetherWith: string[];
  links: WeeklyPlanTopicLinks;
  pickables: Pickables;
  onToggle: (target: LinkTarget, draft: LinkDraft) => void;
  /** A goal or habit was made here: link it to the topic. */
  onMade: (target: { goalId: string } | { habitId: string }) => void;
  /** Read the topic's links again. */
  onReload: () => void;
  /** A plan was made but something after it failed (filing it under the goal): the step shows this line. */
  onNotice: (text: string) => void;
}) {
  const router = useRouter();
  const [today] = useState(() => calendarDateInZone(new Date(), HOUSEHOLD_TIME_ZONE));
  const close = () => onSheet(null);

  /** Reads the topic's links again after a change made elsewhere (a goal, a number, a target, a plan). */
  function refresh() {
    router.refresh();
    onReload();
  }

  /** Links what a sheet just made to this topic. */
  function linkMade(target: { goalId: string } | { habitId: string }) {
    router.refresh();
    onMade(target);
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
            linkMade({ goalId });
          }}
        />
      </StepFormSheet>
    );
  }

  if (sheet.kind === "newPlan") {
    return (
      <WeeklyPlanNewPlanSheet
        goalId={sheet.goalId}
        goals={links.goals.filter((goal) => goal.editable).map((goal) => ({ id: goal.goalId, title: goal.title }))}
        area={area}
        together={together}
        togetherWith={togetherWith}
        onClose={close}
        onHabitMade={(habitId, notice) => {
          close();
          if (notice) onNotice(notice);
          linkMade({ habitId });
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
          refresh();
        }}
        onEditEverything={() => onSheet(plan.planItemId ? { kind: "editItem", planItemId: plan.planItemId } : { kind: "editHabit", habitId: plan.habitId })}
      />
    );
  }

  if (sheet.kind === "editGoal") {
    return (
      <StepSheetLoader key={sheet.goalId} title={WORDS.editGoalTitle} load={() => loadGoalFormValues(sheet.goalId)} onClose={close}>
        {(data) => (
          <StepFormSheet title={WORDS.editGoalTitle} onClose={close}>
            <GoalForm
              mode="edit"
              goalId={sheet.goalId}
              initial={data.values}
              today={data.today}
              onSaved={() => {
                close();
                refresh();
              }}
            />
          </StepFormSheet>
        )}
      </StepSheetLoader>
    );
  }

  if (sheet.kind === "checkIn") {
    const goal = links.goals.find((entry) => entry.goalId === sheet.goalId);
    if (!goal?.checkIn) return null;
    const { unit, start, target, current } = goal.checkIn;
    return <CheckInSheet goal={{ id: goal.goalId, measureUnit: unit, startValue: start, targetValue: target, currentValue: current }} onClose={close} onSaved={onReload} />;
  }

  if (sheet.kind === "editItem") {
    return (
      <StepSheetLoader key={sheet.planItemId} title={WORDS.editEverything} load={() => loadPlanItemForEdit(sheet.planItemId)} onClose={close}>
        {(data) => <PlanItemSheet goalId={data.goalId} goalTitle={data.goalTitle} goalArea={data.goalArea} initial={data.item} habitOnly onClose={close} onSaved={() => refresh()} />}
      </StepSheetLoader>
    );
  }

  return (
    <StepSheetLoader key={sheet.habitId} title={WORDS.editEverything} load={() => loadHabitFormData(sheet.habitId)} onClose={close}>
      {(data) => (
        <StepFormSheet title={WORDS.editEverything} onClose={close}>
          <HabitForm
            people={data.people}
            viewerId={data.viewerId}
            thisWeekStart={data.thisWeekStart}
            nextWeekStart={data.nextWeekStart}
            initial={data.initial}
            canSetStars={data.canSetStars}
            onSaved={() => {
              close();
              refresh();
            }}
          />
        </StepFormSheet>
      )}
    </StepSheetLoader>
  );
}
