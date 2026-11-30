import type { WeeklyPlanHistoryWeekView } from "@/lib/weeklyPlanSessionRead";
import { weeklyPlanGroupRuns, weeklyPlanHistoryPlanLine, weeklyPlanHistoryReviewLine } from "@/lib/weeklyPlanSessionVocabulary";
import { WeeklyPlanSubHeading, WeeklyPlanTickMark } from "./WeeklyPlanWeekGroups";

/** One past week, read only: areas with Work and Money sub-headings, each topic with its tick and the Review and Plan lines that have text. */
export function WeeklyPlanHistoryWeekTopics({ areas }: { areas: WeeklyPlanHistoryWeekView["areas"] }) {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 @min-[48rem]:grid-cols-2">
        {areas.map((entry) => (
          <section key={entry.area} className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{entry.label}</h2>
            {weeklyPlanGroupRuns(entry.area, entry.topics).map((run) => (
              <div key={run.heading ?? "none"}>
                {run.heading && <WeeklyPlanSubHeading>{run.heading}</WeeklyPlanSubHeading>}
                <ul>
                  {run.topics.map((topic) => (
                    <li key={topic.topicId} className="flex min-h-12 items-start gap-3 border-b border-line py-2 last:border-b-0">
                      <WeeklyPlanTickMark done={topic.recommitted} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-base">{topic.title}</span>
                        {topic.review.trim() && <span className="whitespace-pre-wrap break-words text-sm text-muted">{weeklyPlanHistoryReviewLine(topic.review)}</span>}
                        {topic.plan.trim() && <span className="whitespace-pre-wrap break-words text-sm text-muted">{weeklyPlanHistoryPlanLine(topic.plan)}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
