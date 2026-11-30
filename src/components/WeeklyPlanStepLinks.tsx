"use client";

import { useEffect, useRef, useState } from "react";
import { AddCard, Removable, Result } from "./WeeklyPlanStepBits";
import { WeeklyPlanScheduleSheet } from "./WeeklyPlanScheduleSheet";
import type { PrepEventForm } from "./WeeklyPlanPrepSheet";
import { WeeklyPlanStepPlan } from "./WeeklyPlanStepPlan";
import { WeeklyPlanStepSheets, type StepSheet } from "./WeeklyPlanStepSheets";
import type { LifeArea } from "@/lib/goalVocabulary";
import type { WeeklyPlanScheduledItem } from "@/lib/weeklyPlanAddsRead";
import type { Pickables, PlanLinkView, WeeklyPlanTopicLinks } from "@/lib/weeklyPlanLinkRead";
import type { LinkDraft, LinkTarget } from "@/lib/useWeeklyPlanLinks";
import { WEEKLY_PLAN_LINK_WORDS as WORDS, linkProgressLabel } from "@/lib/weeklyPlanLinkVocabulary";
import { stepCalendarHref, type ScheduleSeed, type WeeklyPlanAddKind } from "@/lib/weeklyPlanSchedule";
import { WEEKLY_PLAN_SESSION_WORDS as SESSION_WORDS } from "@/lib/weeklyPlanSessionVocabulary";

const EMPTY: WeeklyPlanTopicLinks = { goals: [], plans: [] };

/** What the step's Task and Event forms need (mission 101). */
export type StepScheduleInput = {
  topicId: string;
  seedPeople: string[];
  seed: ScheduleSeed;
  eventForm: PrepEventForm;
  /** What the step scheduled this week. */
  items: WeeklyPlanScheduledItem[];
};

/**
 * A step's Goal and Plan sections (missions 97 and 103): the viewer's linked
 * goals (no plans under them; a goal's name opens Edit goal, "Log" opens Check
 * in), then ONE Plan list of the linked habits plus what the step scheduled,
 * the Habit or chore / Task / Event buttons and the sheets they open.
 * `WeeklyPlanStepSheets` draws whichever link sheet is open and reads the links
 * again after it saves; the Task and Event forms are `WeeklyPlanScheduleSheet`.
 * Each section shows only when its switch is on.
 * `links` is what the session's hook holds (already ahead of the server while a
 * change is on its way); every change goes back up through the callbacks.
 */
export function WeeklyPlanStepLinks({
  weekKey,
  showGoal,
  showPlan,
  schedule,
  together,
  togetherWith,
  area,
  links = EMPTY,
  pickables,
  onToggle,
  onRemove,
  onMade,
  onReload,
}: {
  /** The session week (its Monday): View calendar opens there and comes back to this step. */
  weekKey: string;
  showGoal: boolean;
  showPlan: boolean;
  schedule: StepScheduleInput;
  /** A Together topic: what is made here is shared, never private. */
  together: boolean;
  /** The topic's other people (ids) on a Together topic, empty otherwise. */
  togetherWith: string[];
  area: LifeArea;
  links?: WeeklyPlanTopicLinks;
  /** The goals and habits this viewer may pick on this topic (its sharing already applied). */
  pickables: Pickables;
  onToggle: (target: LinkTarget, draft: LinkDraft) => void;
  onRemove: (target: LinkTarget) => void;
  /** A goal or habit was made in a sheet: link it to this topic. */
  onMade: (target: LinkTarget) => void;
  /** A sheet changed something: read this topic's links again. */
  onReload: () => void;
}) {
  const [sheet, setSheet] = useState<StepSheet | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [addKind, setAddKind] = useState<WeeklyPlanAddKind | null>(null);
  // The control that opened the sheet, so closing puts focus back on it. Taken from the tap (a button tapped in Safari is never "focused"), only while no sheet is open.
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const back = opener.current;
    if (sheet === null && back) {
      opener.current = null;
      if (back.isConnected) back.focus();
    }
  }, [sheet]);
  const openTarget = (plan: PlanLinkView) => setSheet({ kind: "target", plan });
  // "Habit or chore" starts on the first linked goal the viewer may edit, else on no goal.
  const editableGoals = links.goals.filter((goal) => goal.editable);

  return (
    <div className="contents" onClickCapture={(event) => sheet === null && (opener.current = (event.target as HTMLElement).closest("button"))}>
      {showGoal && (
        <div className="flex flex-col gap-2">
          <h3 className="flex items-baseline gap-2 text-sm font-semibold">
            {SESSION_WORDS.goalHeading}
            <span className="text-xs font-normal text-muted">{SESSION_WORDS.optionalTag}</span>
          </h3>
          {links.goals.map((goal) => (
            <Removable key={goal.linkId} title={goal.title} onRemove={() => onRemove({ goalId: goal.goalId })}>
              <div className="flex items-baseline gap-2">
                {goal.editable ? (
                  <button type="button" onClick={() => setSheet({ kind: "editGoal", goalId: goal.goalId })} className="-my-1 flex min-h-12 min-w-0 flex-1 items-center text-left text-base font-semibold text-accent transition-colors active:bg-surface-2">
                    {goal.title}
                  </button>
                ) : (
                  <span className="min-w-0 flex-1 text-base font-semibold">{goal.title}</span>
                )}
                <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-muted">{goal.dateLabel}</span>
              </div>
              {goal.number && (
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Result {...goal.number} met={false} label={linkProgressLabel(goal.title)} />
                  </div>
                  {goal.checkIn && (
                    <button type="button" onClick={() => setSheet({ kind: "checkIn", goalId: goal.goalId })} className="flex min-h-12 shrink-0 items-center rounded-xl px-3 text-base font-semibold text-accent transition-colors active:bg-surface-2">
                      {WORDS.log}
                    </button>
                  )}
                </div>
              )}
            </Removable>
          ))}
          <AddCard label={WORDS.addGoal} onClick={() => setSheet({ kind: "picker", pick: "goal" })} />
        </div>
      )}

      {showPlan && (
        <WeeklyPlanStepPlan
          habits={links.plans}
          items={schedule.items}
          calendarHref={stepCalendarHref(weekKey, schedule.topicId)}
          onOpenHabit={openTarget}
          onRemoveHabit={(plan) => onRemove({ habitId: plan.habitId })}
          onAddHabit={() => {
            setNotice(null);
            setSheet({ kind: "newPlan", goalId: editableGoals[0]?.goalId ?? null });
          }}
          onAddScheduled={setAddKind}
          onAddExisting={() => setSheet({ kind: "picker", pick: "plan" })}
        />
      )}
      {notice && (
        <p role="status" className="text-sm text-danger">
          {notice}
        </p>
      )}

      <WeeklyPlanStepSheets
        sheet={sheet}
        onSheet={setSheet}
        area={area}
        together={together}
        togetherWith={togetherWith}
        links={links}
        pickables={pickables}
        onToggle={onToggle}
        onMade={onMade}
        onReload={onReload}
        onNotice={setNotice}
      />
      {addKind && (
        <WeeklyPlanScheduleSheet
          topicId={schedule.topicId}
          weekKey={weekKey}
          area={area}
          startKind={addKind}
          seed={schedule.seed}
          seedPeople={schedule.seedPeople}
          eventForm={schedule.eventForm}
          onClose={() => setAddKind(null)}
        />
      )}
    </div>
  );
}
