"use client";

import Link from "next/link";
import { ProgressBar } from "./ProgressBar";
import { WEEKLY_PLAN_SESSION_WORDS as WORDS, weeklyPlanFinishSummary, weeklyPlanOpenLabel, weeklyPlanRecommittedLine } from "@/lib/weeklyPlanSessionVocabulary";

/**
 * The Finish view: the week planned, how many topics were recommitted, the
 * ones that were not (each opens its step), and the way to the week's plan.
 */
export function WeeklyPlanSessionFinish({
  weekTitle,
  weekKey,
  done,
  total,
  open,
  onOpen,
}: {
  weekTitle: string;
  weekKey: string;
  done: number;
  total: number;
  open: { topicId: string; title: string }[];
  onOpen: (topicId: string) => void;
}) {
  return (
    <section className="flex flex-col gap-4" aria-labelledby="weekly-plan-finish-title">
      <div>
        <h2 id="weekly-plan-finish-title" className="text-2xl font-bold tracking-tight">
          {WORDS.finishedTitle}
        </h2>
        <p className="mt-1 text-sm text-muted">{weekTitle}</p>
      </div>

      {/* Every topic has Recommit off: there is nothing to count, so no bar, summary or list. */}
      {total > 0 && (
        <>
          <div>
            <ProgressBar fraction={done / total} label={weeklyPlanRecommittedLine(done, total)} />
            <p className="mt-2 text-base font-semibold">{weeklyPlanFinishSummary(done, total)}</p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            {open.length === 0 ? (
              <p className="text-base">{WORDS.everyTopicRecommitted}</p>
            ) : (
              <>
                <h3 className="text-sm font-semibold">{WORDS.notRecommittedYet}</h3>
                <ul className="mt-1 divide-y divide-line">
                  {open.map((topic) => (
                    <li key={topic.topicId} className="flex min-h-12 items-center justify-between gap-3">
                      <span className="text-base">{topic.title}</span>
                      <button
                        type="button"
                        onClick={() => onOpen(topic.topicId)}
                        aria-label={weeklyPlanOpenLabel(topic.title)}
                        className="min-h-12 shrink-0 rounded-xl px-4 text-base font-semibold text-accent transition-colors active:bg-surface-2"
                      >
                        {WORDS.openButton}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </>
      )}

      <Link
        href={`/weekly-planning?week=${weekKey}`}
        className="flex min-h-12 items-center justify-center rounded-xl bg-accent px-4 text-base font-semibold text-accent-fg transition-opacity active:opacity-80"
      >
        {WORDS.seePlanButton}
      </Link>
    </section>
  );
}
