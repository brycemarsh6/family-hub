"use client";

import { Check } from "lucide-react";
import { ProgressBar } from "./ProgressBar";
import type { LifeArea } from "@/lib/goalVocabulary";
import { WEEKLY_PLAN_AREA_ORDER } from "@/lib/weeklyPlanVocabulary";
import { WEEKLY_PLAN_SESSION_WORDS, weeklyPlanAreaButtonLabel, weeklyPlanAreaShortLabel } from "@/lib/weeklyPlanSessionVocabulary";

/**
 * The area sections above the step: one button per area that has the viewer's
 * topics, in area order. Each fills as its topics are recommitted and turns
 * to the accent color with a tick when all are; the current area is
 * highlighted. Tapping one asks the parent to open that area.
 */
export function WeeklyPlanSessionAreas({
  steps,
  currentArea,
  onJump,
}: {
  steps: { area: LifeArea; recommitted: boolean }[];
  currentArea: LifeArea;
  onJump: (area: LifeArea) => void;
}) {
  const areas = WEEKLY_PLAN_AREA_ORDER.flatMap((area) => {
    const inArea = steps.filter((step) => step.area === area);
    return inArea.length === 0 ? [] : [{ area, total: inArea.length, done: inArea.filter((step) => step.recommitted).length }];
  });

  return (
    <div role="group" aria-label={WEEKLY_PLAN_SESSION_WORDS.jumpGroupLabel} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {areas.map(({ area, total, done }) => {
        const complete = done === total;
        const label = weeklyPlanAreaShortLabel(area);
        return (
          <button
            key={area}
            type="button"
            onClick={() => onJump(area)}
            aria-label={weeklyPlanAreaButtonLabel(label, done, total)}
            aria-current={area === currentArea ? "step" : undefined}
            className={`flex min-h-12 flex-col justify-center gap-1.5 rounded-xl border px-2 py-2 text-left transition-colors active:bg-surface-2 ${
              area === currentArea ? "border-accent bg-accent-soft" : "border-line bg-surface"
            }`}
          >
            <span className={`flex items-center gap-1 text-[0.8125rem] font-semibold ${complete ? "text-accent" : "text-fg"}`}>
              {complete && <Check aria-hidden="true" size={14} strokeWidth={3} />}
              {label}
            </span>
            <span aria-hidden="true">
              <ProgressBar fraction={done / total} label={weeklyPlanAreaButtonLabel(label, done, total)} size="thick" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
