"use client";

import { useEffect } from "react";
import { Check } from "lucide-react";
import type { LifeArea } from "@/lib/goalVocabulary";
import type { LinkDraft, LinkTarget } from "@/lib/useWeeklyPlanLinks";
import { WEEKLY_PLAN_LINK_WORDS as WORDS, pickerAreaLine, pickerSections } from "@/lib/weeklyPlanLinkVocabulary";
import { weeklyPlanAreaLabel } from "@/lib/weeklyPlanVocabulary";

type Choice = { id: string; title: string; area: LifeArea | null; detail: string };

/**
 * The "Add a goal" / "Add a plan" sheet (mission 97): the viewer's own choices,
 * the topic's area first, then "Other areas". A tap links or unlinks at once and
 * the tick follows; Done (or a tap outside) closes. It only calls `onToggle`;
 * the session's links hook does the saving. "+ New goal" / "+ New plan" stays
 * pinned at the bottom of the scroll (mission 100).
 */
export function WeeklyPlanLinkPicker({
  kind,
  topicArea,
  choices,
  linkedIds,
  onToggle,
  onNew,
  onClose,
}: {
  kind: "goal" | "plan";
  topicArea: LifeArea;
  choices: Choice[];
  /** The goal or habit ids already linked on this topic. */
  linkedIds: ReadonlySet<string>;
  onToggle: (target: LinkTarget, draft: LinkDraft) => void;
  /** "+ New goal" / "+ New plan": the step swaps this sheet for the form (never two overlays). */
  onNew: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const title = kind === "goal" ? WORDS.pickGoalTitle : WORDS.pickPlanTitle;
  const { topic, other } = pickerSections(topicArea, choices);

  function row(choice: Choice, showArea: boolean) {
    const linked = linkedIds.has(choice.id);
    const detail = showArea && choice.area ? pickerAreaLine(weeklyPlanAreaLabel(choice.area), choice.detail) : choice.detail;
    return (
      <button
        key={choice.id}
        type="button"
        role="checkbox"
        aria-checked={linked}
        onClick={() => onToggle(kind === "goal" ? { goalId: choice.id } : { habitId: choice.id }, { title: choice.title, detail: choice.detail })}
        className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors active:bg-surface-2"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center text-accent">{linked && <Check aria-hidden="true" size={20} strokeWidth={3} />}</span>
        <span className="flex min-w-0 flex-col">
          <span className="text-base font-medium">{choice.title}</span>
          <span className="text-sm text-muted">{detail}</span>
        </span>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[85vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface px-4 pt-4 shadow-lg md:max-w-md md:rounded-2xl"
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="flex min-h-11 items-center rounded-lg px-3 text-base font-semibold text-accent transition-colors active:bg-surface-2">
            {WORDS.done}
          </button>
        </div>

        {choices.length === 0 ? (
          <p className="px-1 py-6 text-center text-sm text-muted">{kind === "goal" ? WORDS.noGoals : WORDS.noHabits}</p>
        ) : (
          <div className="flex flex-col">
            {topic.length > 0 && (
              <>
                <h3 className="mt-2 mb-1 px-2 text-xs font-semibold tracking-wider text-muted uppercase">{weeklyPlanAreaLabel(topicArea)}</h3>
                {topic.map((choice) => row(choice, false))}
              </>
            )}
            {other.length > 0 && (
              <>
                <h3 className="mt-3 mb-1 px-2 text-xs font-semibold tracking-wider text-muted uppercase">{WORDS.otherAreas}</h3>
                {other.map((choice) => row(choice, true))}
              </>
            )}
          </div>
        )}

        <div className="sticky bottom-0 -mx-4 mt-2 border-t border-line bg-surface px-4 pt-3" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
          <button
            type="button"
            onClick={onNew}
            className="flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-dashed border-line-strong text-base font-semibold text-accent transition-colors active:bg-surface-2"
          >
            {kind === "goal" ? WORDS.newGoal : WORDS.newPlan}
          </button>
        </div>
      </div>
    </div>
  );
}
