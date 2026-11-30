"use client";

import { useLayoutEffect, useRef } from "react";
import { COLUMN_MIN_WIDTH_PX } from "@/lib/splitColumns";
import { useContainerWidth } from "@/lib/useContainerWidth";
import type { WeeklyPlanFeedbackStepData } from "@/lib/useWeeklyPlanFeedback";
import {
  WEEKLY_PLAN_FEEDBACK_WORDS as WORDS,
  weeklyPlanFeedbackAboutYouHeading,
  weeklyPlanFeedbackFilledLine,
  weeklyPlanFeedbackHeading,
  weeklyPlanFeedbackImproveBoxLabel,
  weeklyPlanFeedbackImproveLabel,
  weeklyPlanFeedbackNotShownHint,
  weeklyPlanFeedbackWaitingHint,
  weeklyPlanFeedbackWaitingTitle,
  weeklyPlanFeedbackWinBoxLabel,
  weeklyPlanFeedbackWinsLabel,
} from "@/lib/weeklyPlanFeedbackVocabulary";
import { feedbackFilledCount, isFeedbackComplete } from "@/lib/weeklyPlanAccess";
import { WEEKLY_PLAN_FEEDBACK_MAX } from "@/lib/weeklyPlanVocabulary";

/** One feedback box: a textarea that grows with its text, 48px tall at least, 16px text so iOS does not zoom. */
function FeedbackBox({ value, label, placeholder, unsaved, onChange, onBlur }: { value: string; label: string; placeholder?: string; unsaved: boolean; onChange: (text: string) => void; onBlur: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      rows={1}
      maxLength={WEEKLY_PLAN_FEEDBACK_MAX}
      aria-label={label}
      aria-invalid={unsaved}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      onFocus={(event) => {
        // Once the keyboard is up, bring the box into view above the bottom bar.
        const box = event.currentTarget;
        window.setTimeout(() => box.scrollIntoView({ block: "nearest", behavior: "smooth" }), 300);
      }}
      className={`min-h-12 w-full scroll-mb-40 resize-none overflow-hidden rounded-xl border bg-surface px-3 py-3 text-base text-fg placeholder:text-muted ${unsaved ? "border-warn" : "border-line"}`}
    />
  );
}

/** What the other person wrote, read only: five numbered things and the one to improve. */
function Revealed({ wins, improve }: { wins: string[]; improve: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-4">
      <h4 className="text-sm font-semibold text-muted-strong">{WORDS.aboutYouWins}</h4>
      <ol className="mt-1 list-decimal pl-6">
        {wins.map((win, at) => (
          <li key={at} className="mb-1 text-base whitespace-pre-wrap break-words">
            {win}
          </li>
        ))}
      </ol>
      <h4 className="mt-3 text-sm font-semibold text-muted-strong">{WORDS.aboutYouImprove}</h4>
      <p className="mt-1 text-base whitespace-pre-wrap break-words">{improve}</p>
    </div>
  );
}

/**
 * The spouse feedback section of a feedback step (mission 102): the viewer's
 * five wins and one thing to improve, a filled count, then what the other
 * person wrote about the viewer in its hidden, waiting or revealed state. Two
 * columns (yours left, theirs right) when this section's own measured width
 * fits two columns, else one.
 */
export function WeeklyPlanFeedback({ spouseName, draft, view, unsaved, onWin, onImprove, onLeave }: WeeklyPlanFeedbackStepData) {
  const ref = useRef<HTMLElement>(null);
  const wide = useContainerWidth(ref) >= COLUMN_MIN_WIDTH_PX[2];
  const filled = feedbackFilledCount(draft);

  const yours = (
    <div className="flex flex-col gap-4">
      <div>
        <h4 className="mb-2 text-sm font-semibold">{weeklyPlanFeedbackWinsLabel(spouseName)}</h4>
        <div className="flex flex-col gap-2">
          {draft.wins.map((win, at) => (
            <div key={at} className="flex items-start gap-2">
              <span aria-hidden="true" className="w-6 shrink-0 pt-3 text-right text-base font-semibold text-muted tabular-nums">
                {at + 1}
              </span>
              <FeedbackBox value={win} label={weeklyPlanFeedbackWinBoxLabel(spouseName, at + 1)} unsaved={unsaved} onChange={(value) => onWin(at, value)} onBlur={onLeave} />
            </div>
          ))}
        </div>
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold">{weeklyPlanFeedbackImproveLabel(spouseName)}</h4>
        <FeedbackBox
          value={draft.improve}
          label={weeklyPlanFeedbackImproveBoxLabel(spouseName)}
          placeholder={WORDS.improveHint}
          unsaved={unsaved}
          onChange={onImprove}
          onBlur={onLeave}
        />
      </div>
      <p className={`text-sm ${isFeedbackComplete(draft) ? "font-semibold text-accent" : "text-muted"}`}>{weeklyPlanFeedbackFilledLine(filled)}</p>
    </div>
  );

  const theirs = (
    <div>
      <h4 className="mb-2 text-sm font-semibold">{weeklyPlanFeedbackAboutYouHeading(spouseName)}</h4>
      {view.state === "revealed" ? (
        <Revealed wins={view.wins} improve={view.improve} />
      ) : (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface-2 p-4">
          <p className="text-base font-semibold">{view.state === "waiting" ? weeklyPlanFeedbackWaitingTitle(spouseName) : WORDS.notShownTitle}</p>
          <p className="mt-1 text-sm text-muted-strong">{view.state === "waiting" ? weeklyPlanFeedbackWaitingHint(spouseName) : weeklyPlanFeedbackNotShownHint(spouseName)}</p>
        </div>
      )}
    </div>
  );

  return (
    <section ref={ref} className="border-t border-line pt-4">
      <h3 className="mb-3 text-lg font-bold">{weeklyPlanFeedbackHeading(spouseName)}</h3>
      <div className={wide ? "grid grid-cols-2 items-start gap-5" : "flex flex-col gap-4"}>
        {yours}
        {theirs}
      </div>
    </section>
  );
}
