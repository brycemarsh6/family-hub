"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, CircleMinus } from "lucide-react";
import { ProgressBar } from "./ProgressBar";
import { SwipeActions } from "./SwipeActions";
import { WeeklyPlanStepSheets, type StepSheet } from "./WeeklyPlanStepSheets";
import type { LifeArea } from "@/lib/goalVocabulary";
import type { Pickables, PlanLinkView, WeeklyPlanTopicLinks } from "@/lib/weeklyPlanLinkRead";
import type { LinkDraft, LinkTarget } from "@/lib/useWeeklyPlanLinks";
import { WEEKLY_PLAN_LINK_WORDS as WORDS, linkProgressLabel, linkRemoveLabel } from "@/lib/weeklyPlanLinkVocabulary";

const EMPTY: WeeklyPlanTopicLinks = { goals: [], plans: [] };

/** A met result reads as done, the way the session's Recommit tick does: accent and a check. */
function Result({ line, fraction, met, label }: { line: string; fraction: number; met: boolean; label: string }) {
  return (
    <div className="mt-2">
      <ProgressBar fraction={fraction} label={label} />
      <p className={`mt-1 flex items-center gap-1 text-[0.8125rem] ${met ? "font-semibold text-accent" : "text-muted"}`}>
        {line}
        {met && <Check aria-hidden="true" size={14} strokeWidth={3} />}
      </p>
    </div>
  );
}

/** One plan (a habit): title, its target on the right, "New this week" for a plan made after last week, then last week's result, or the month so far for a monthly habit. Nothing known means the target alone. A plan whose target can be changed is a 48px button that opens its target sheet. */
function PlanBlock({ plan, onOpen }: { plan: PlanLinkView; onOpen: (plan: PlanLinkView) => void }) {
  const result = plan.lastWeek ?? plan.thisMonth;
  const body = (
    <>
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 text-base font-semibold">{plan.title}</span>
        {plan.targetText && <span className="shrink-0 text-[0.8125rem] text-muted">{plan.targetText}</span>}
      </div>
      {plan.isNew && <span className="mt-1 inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-fg">{WORDS.newThisWeek}</span>}
      {result && <Result {...result} label={linkProgressLabel(plan.title)} />}
    </>
  );
  if (!plan.target) return <div>{body}</div>;
  return (
    <button type="button" onClick={() => onOpen(plan)} className="block min-h-12 w-full text-left transition-colors active:bg-surface-2">
      {body}
    </button>
  );
}

function Removable({ title, onRemove, children }: { title: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <SwipeActions actions={[{ label: WORDS.remove, accessibleLabel: linkRemoveLabel(title), icon: <CircleMinus aria-hidden="true" size={18} />, onAction: onRemove, tone: "neutral" }]}>
      <div className="rounded-xl border border-line bg-surface p-3">{children}</div>
    </SwipeActions>
  );
}

function AddCard({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line-strong text-base font-semibold text-accent transition-colors active:bg-surface-2"
    >
      <Plus aria-hidden="true" size={18} />
      {label}
    </button>
  );
}

/**
 * A step's Goals and Plans sections (mission 97): the viewer's linked goals
 * (with the plans under each) and directly linked plans, the two add cards and
 * the sheets they open. A goal's name opens Edit goal, "Log" opens Check in,
 * "+ Plan for this goal" a new plan, and a plan opens its target sheet (build 4,
 * mission 100); `WeeklyPlanStepSheets` draws whichever sheet is open and reads
 * the links again after it saves.
 * `links` is what the session's hook holds (already ahead of the server while a
 * change is on its way); every change goes back up through the callbacks.
 */
export function WeeklyPlanStepLinks({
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

  return (
    <div className="contents" onClickCapture={(event) => sheet === null && (opener.current = (event.target as HTMLElement).closest("button"))}>
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{WORDS.goalsHeading}</h3>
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
            {goal.plans.length > 0 && (
              <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3">
                {goal.plans.map((plan) => (
                  <PlanBlock key={plan.habitId} plan={plan} onOpen={openTarget} />
                ))}
              </div>
            )}
            {goal.editable && (
              <button type="button" onClick={() => setSheet({ kind: "newPlan", goalId: goal.goalId })} className="mt-2 flex min-h-12 w-full items-center justify-start text-base font-semibold text-accent transition-colors active:bg-surface-2">
                {WORDS.planForGoal}
              </button>
            )}
          </Removable>
        ))}
        <AddCard label={WORDS.addGoal} onClick={() => setSheet({ kind: "picker", pick: "goal" })} />
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{WORDS.plansHeading}</h3>
        {links.plans.map((plan) => (
          <Removable key={plan.linkId ?? plan.habitId} title={plan.title} onRemove={() => onRemove({ habitId: plan.habitId })}>
            <PlanBlock plan={plan} onOpen={openTarget} />
          </Removable>
        ))}
        <AddCard label={WORDS.addPlan} onClick={() => setSheet({ kind: "picker", pick: "plan" })} />
      </div>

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
      />
    </div>
  );
}
