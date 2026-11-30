"use client";

import { useState } from "react";
import { Check, Plus, CircleMinus } from "lucide-react";
import { ProgressBar } from "./ProgressBar";
import { SwipeActions } from "./SwipeActions";
import { WeeklyPlanLinkPicker } from "./WeeklyPlanLinkPicker";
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

/** One plan (a habit): title, its target on the right, then last week's result, or the month so far for a monthly habit. Nothing known means the target alone. */
function PlanBlock({ plan }: { plan: PlanLinkView }) {
  const result = plan.lastWeek ?? plan.thisMonth;
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 text-base font-semibold">{plan.title}</span>
        {plan.targetText && <span className="shrink-0 text-[0.8125rem] text-muted">{plan.targetText}</span>}
      </div>
      {result && <Result {...result} label={linkProgressLabel(plan.title)} />}
    </div>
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
 * the picker they open. Read only: nothing here changes a goal or a habit.
 * `links` is what the session's hook holds (already ahead of the server while a
 * change is on its way); every change goes back up through the two callbacks.
 */
export function WeeklyPlanStepLinks({
  area,
  links = EMPTY,
  pickables,
  onToggle,
  onRemove,
}: {
  area: LifeArea;
  links?: WeeklyPlanTopicLinks;
  /** The goals and habits this viewer may pick on this topic (its sharing already applied). */
  pickables: Pickables;
  onToggle: (target: LinkTarget, draft: LinkDraft) => void;
  onRemove: (target: LinkTarget) => void;
}) {
  const [picking, setPicking] = useState<"goal" | "plan" | null>(null);

  return (
    <>
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{WORDS.goalsHeading}</h3>
        {links.goals.map((goal) => (
          <Removable key={goal.linkId} title={goal.title} onRemove={() => onRemove({ goalId: goal.goalId })}>
            <div className="flex items-baseline gap-2">
              <span className="min-w-0 flex-1 text-base font-semibold">{goal.title}</span>
              <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-muted">{goal.dateLabel}</span>
            </div>
            {goal.number && <Result {...goal.number} met={false} label={linkProgressLabel(goal.title)} />}
            {goal.plans.length > 0 && (
              <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3">
                {goal.plans.map((plan) => (
                  <PlanBlock key={plan.habitId} plan={plan} />
                ))}
              </div>
            )}
          </Removable>
        ))}
        <AddCard label={WORDS.addGoal} onClick={() => setPicking("goal")} />
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{WORDS.plansHeading}</h3>
        {links.plans.map((plan) => (
          <Removable key={plan.linkId ?? plan.habitId} title={plan.title} onRemove={() => onRemove({ habitId: plan.habitId })}>
            <PlanBlock plan={plan} />
          </Removable>
        ))}
        <AddCard label={WORDS.addPlan} onClick={() => setPicking("plan")} />
      </div>

      {picking && (
        <WeeklyPlanLinkPicker
          kind={picking}
          topicArea={area}
          choices={picking === "goal" ? pickables.goals : pickables.habits}
          linkedIds={new Set(picking === "goal" ? links.goals.map((goal) => goal.goalId) : links.plans.map((plan) => plan.habitId))}
          onToggle={onToggle}
          onClose={() => setPicking(null)}
        />
      )}
    </>
  );
}
