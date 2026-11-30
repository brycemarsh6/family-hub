"use client";

import { Check } from "lucide-react";
import { WeeklyPlanSessionBox } from "./WeeklyPlanSessionBox";
import type { WeeklyPlanStep } from "@/lib/weeklyPlanSessionRead";
import {
  WEEKLY_PLAN_SESSION_WORDS as WORDS,
  weeklyPlanPlanHint,
  weeklyPlanRecommitHint,
  weeklyPlanWithTag,
} from "@/lib/weeklyPlanSessionVocabulary";

export type WeeklyPlanNoteField = "review" | "plan";

/**
 * One step, drawn by the topic's kind. Only "notes" exists today; a new kind
 * is a new case here (the `never` default makes the compiler list the gap).
 */
export function WeeklyPlanSessionStep({
  step,
  text,
  unsaved,
  onText,
  onLeaveBox,
  onToggleRecommit,
  links,
}: {
  step: WeeklyPlanStep;
  text: { review: string; plan: string };
  /** Which of this step's boxes failed their last save. */
  unsaved: { review: boolean; plan: boolean };
  onText: (field: WeeklyPlanNoteField, value: string) => void;
  onLeaveBox: (field: WeeklyPlanNoteField) => void;
  onToggleRecommit: () => void;
  /** The Goals and Plans sections (mission 97), drawn between the heading and last week's plan. */
  links?: React.ReactNode;
}) {
  switch (step.kind) {
    case "notes": {
      const together = step.sharing === "together";
      const otherNames = step.others.map((other) => other.displayName);
      return (
        <section className="flex flex-col gap-4" aria-labelledby="weekly-plan-step-title">
          <div>
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">{step.areaLabel}</p>
            <h2 id="weekly-plan-step-title" className="text-2xl font-bold tracking-tight">
              {step.title}
            </h2>
            {together && otherNames.length > 0 && (
              <p className="mt-2 inline-block rounded-full bg-accent-soft px-3 py-1 text-[0.8125rem] font-semibold text-accent">{weeklyPlanWithTag(otherNames)}</p>
            )}
          </div>

          {links}

          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold">{WORDS.lastWeekHeading}</h3>
              {step.lastWeek && (
                <span className={`inline-flex items-center gap-1 text-[0.8125rem] font-semibold ${step.lastWeek.recommitted ? "text-accent" : "text-muted"}`}>
                  {step.lastWeek.recommitted && <Check aria-hidden="true" size={14} strokeWidth={3} />}
                  {step.lastWeek.recommitted ? WORDS.recommittedPill : WORDS.notRecommittedPill}
                </span>
              )}
            </div>
            <p className={`mt-1.5 text-base whitespace-pre-wrap ${step.lastWeek?.plan.trim() ? "" : "text-muted"}`}>
              {step.lastWeek?.plan.trim() ? step.lastWeek.plan : WORDS.noPlanLastWeek}
            </p>
          </div>

          {step.reviewPlan && (
            <>
              <WeeklyPlanSessionBox
                label={WORDS.reviewLabel}
                placeholder={WORDS.reviewHint}
                value={text.review}
                unsaved={unsaved.review}
                onChange={(value) => onText("review", value)}
                onBlur={() => onLeaveBox("review")}
              />
              <WeeklyPlanSessionBox
                label={WORDS.planLabel}
                placeholder={weeklyPlanPlanHint(together)}
                value={text.plan}
                unsaved={unsaved.plan}
                onChange={(value) => onText("plan", value)}
                onBlur={() => onLeaveBox("plan")}
              />
            </>
          )}

          <button
            type="button"
            role="checkbox"
            aria-checked={step.recommitted}
            onClick={onToggleRecommit}
            className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
              step.recommitted ? "border-accent bg-accent-soft" : "border-line bg-surface active:bg-surface-2"
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 ${
                step.recommitted ? "border-accent bg-accent text-accent-fg" : "border-line-strong"
              }`}
            >
              {step.recommitted && <Check size={18} strokeWidth={3} />}
            </span>
            <span className="flex flex-col">
              <span className="text-base font-semibold">{WORDS.recommitLabel}</span>
              <span className={`text-sm ${step.recommitted ? "text-muted-strong" : "text-muted"}`}>{weeklyPlanRecommitHint(otherNames, together)}</span>
            </span>
          </button>
        </section>
      );
    }
    default: {
      const unreachable: never = step.kind;
      return unreachable;
    }
  }
}
