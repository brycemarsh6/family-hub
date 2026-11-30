"use client";

import type { ReactNode } from "react";
import { Check, CircleMinus, Plus } from "lucide-react";
import { ProgressBar } from "./ProgressBar";
import { SwipeActions } from "./SwipeActions";
import type { PlanLinkView } from "@/lib/weeklyPlanLinkRead";
import { WEEKLY_PLAN_LINK_WORDS as WORDS, linkProgressLabel, linkRemoveLabel } from "@/lib/weeklyPlanLinkVocabulary";

// The small pieces the step's Goal and Plan sections share (split out of
// WeeklyPlanStepLinks.tsx by mission 103, C2a).

/** A met result reads as done, the way the session's Recommit tick does: accent and a check. */
export function Result({ line, fraction, met, label }: { line: string; fraction: number; met: boolean; label: string }) {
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
export function PlanBlock({ plan, onOpen }: { plan: PlanLinkView; onOpen: (plan: PlanLinkView) => void }) {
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

export function Removable({ title, onRemove, children }: { title: string; onRemove: () => void; children: ReactNode }) {
  return (
    <SwipeActions actions={[{ label: WORDS.remove, accessibleLabel: linkRemoveLabel(title), icon: <CircleMinus aria-hidden="true" size={18} />, onAction: onRemove, tone: "neutral" }]}>
      <div className="rounded-xl border border-line bg-surface p-3">{children}</div>
    </SwipeActions>
  );
}

export function AddCard({ label, onClick }: { label: string; onClick: () => void }) {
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
