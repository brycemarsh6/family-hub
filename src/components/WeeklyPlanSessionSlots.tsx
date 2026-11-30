"use client";

import { WeeklyPlanSchedule } from "./WeeklyPlanSchedule";
import type { PrepEventForm } from "./WeeklyPlanPrepSheet";
import { WeeklyPlanStepLinks } from "./WeeklyPlanStepLinks";
import type { useWeeklyPlanLinks } from "@/lib/useWeeklyPlanLinks";
import type { WeeklyPlanScheduledItem } from "@/lib/weeklyPlanAddsRead";
import type { Pickables } from "@/lib/weeklyPlanLinkRead";
import { scheduleSeedPeople, type ScheduleSeed } from "@/lib/weeklyPlanSchedule";
import type { WeeklyPlanStep } from "@/lib/weeklyPlanSessionRead";

// The step's two slots, built from the session's data (moved out of
// WeeklyPlanSession.tsx by mission 103, C2a, to keep it under its cap).

type Common = {
  step: WeeklyPlanStep;
  weekKey: string;
  eventForm: PrepEventForm;
  seed: ScheduleSeed;
  /** What each step scheduled this week, by topic id. */
  scheduled: Record<string, WeeklyPlanScheduledItem[]>;
};

/** The Goal and Plan sections of a notes or feedback step. */
export function WeeklyPlanLinksSlot({
  step,
  weekKey,
  eventForm,
  seed,
  scheduled,
  linkState,
  pickables,
}: Common & {
  linkState: ReturnType<typeof useWeeklyPlanLinks>;
  /** What the picker offers: one list for Together topics, one for the rest. */
  pickables: { together: Pickables; each: Pickables };
}) {
  const together = step.sharing === "together";
  return (
    <WeeklyPlanStepLinks
      weekKey={weekKey}
      showGoal={step.showGoal}
      showPlan={step.showPlan}
      schedule={{
        topicId: step.topicId,
        seedPeople: scheduleSeedPeople(step, eventForm.currentUserId, eventForm.people.map((person) => person.userId)),
        seed,
        eventForm,
        items: scheduled[step.topicId] ?? [],
      }}
      together={together}
      togetherWith={together ? step.others.map((other) => other.id) : []}
      area={step.area}
      links={linkState.links[step.topicId]}
      pickables={together ? pickables.together : pickables.each}
      onToggle={(target, draft) => linkState.toggle(step.topicId, target, draft)}
      onRemove={(target) => linkState.unlink(step.topicId, target)}
      onMade={(target) => linkState.made(step.topicId, target)}
      onReload={() => linkState.reload(step.topicId)}
    />
  );
}

/** The meals step's "+ Event" / "+ Task" block (the other steps schedule from their Plan section). */
export function WeeklyPlanScheduleSlot({ step, weekKey, eventForm, seed, scheduled }: Common) {
  return (
    <WeeklyPlanSchedule
      topicId={step.topicId}
      weekKey={weekKey}
      area={step.area}
      seedPeople={scheduleSeedPeople(step, eventForm.currentUserId, eventForm.people.map((person) => person.userId))}
      seed={seed}
      eventForm={eventForm}
      items={scheduled[step.topicId] ?? []}
    />
  );
}
