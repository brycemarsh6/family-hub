import type { WeeklyPlanHistoryFeedback as HistoryFeedback } from "@/lib/weeklyPlanFeedbackRead";
import {
  WEEKLY_PLAN_FEEDBACK_WORDS as WORDS,
  weeklyPlanFeedbackAboutYouHeading,
  weeklyPlanFeedbackHeading,
  weeklyPlanFeedbackImproveLabelPast,
  weeklyPlanFeedbackWinsLabelPast,
} from "@/lib/weeklyPlanFeedbackVocabulary";

/** Five numbered things and one to improve, read only; boxes left empty are not drawn. */
function Words({ winsHeading, wins, improveHeading, improve }: { winsHeading: string; wins: string[]; improveHeading: string; improve: string }) {
  const written = wins.map((win, at) => ({ win, number: at + 1 })).filter(({ win }) => win.trim().length > 0);
  return (
    <>
      {written.length > 0 && (
        <>
          <h4 className="mt-3 text-sm font-semibold text-muted-strong">{winsHeading}</h4>
          <ol className="mt-1">
            {written.map(({ win, number }) => (
              <li key={number} className="flex gap-2 text-base">
                <span aria-hidden="true" className="w-5 shrink-0 text-right text-muted tabular-nums">
                  {number}
                </span>
                <span className="min-w-0 whitespace-pre-wrap break-words">{win}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {improve.trim() && (
        <>
          <h4 className="mt-3 text-sm font-semibold text-muted-strong">{improveHeading}</h4>
          <p className="mt-1 text-base whitespace-pre-wrap break-words">{improve}</p>
        </>
      )}
    </>
  );
}

/**
 * A past week's spouse feedback, read only (mission 102): one card per feedback
 * topic, with what the viewer wrote and, only when it was revealed that week,
 * what the other wrote about them. Nothing at all when there is none.
 */
export function WeeklyPlanHistoryFeedback({ entries }: { entries: HistoryFeedback[] }) {
  if (entries.length === 0) return null;
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 @min-[48rem]:grid-cols-2">
        {entries.map((entry) => (
          <section key={entry.topicId} className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{entry.title}</h2>
            <h3 className="mt-1 text-base font-semibold">{weeklyPlanFeedbackHeading(entry.spouseName)}</h3>
            <Words
              winsHeading={weeklyPlanFeedbackWinsLabelPast(entry.spouseName)}
              wins={entry.mine.wins}
              improveHeading={weeklyPlanFeedbackImproveLabelPast(entry.spouseName)}
              improve={entry.mine.improve}
            />
            {entry.about && (
              <div className="mt-4 border-t border-line pt-3">
                <h3 className="text-base font-semibold">{weeklyPlanFeedbackAboutYouHeading(entry.spouseName)}</h3>
                <Words winsHeading={WORDS.aboutYouWins} wins={entry.about.wins} improveHeading={WORDS.aboutYouImprove} improve={entry.about.improve} />
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
