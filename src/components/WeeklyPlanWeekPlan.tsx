import Link from "next/link";
import { CalendarDays, Square, SquareCheck } from "lucide-react";
import type { LifeArea } from "@/lib/goalVocabulary";
import { WEEKLY_PLAN_AREA_ORDER } from "@/lib/weeklyPlanVocabulary";
import type { WeeklyPlanScheduledItem } from "@/lib/weeklyPlanAddsRead";
import { summaryScheduled } from "@/lib/weeklyPlanSchedule";
import { WEEKLY_PLAN_SESSION_WORDS, scheduledMore, scheduledSummaryLine, weeklyPlanGroupRuns } from "@/lib/weeklyPlanSessionVocabulary";
import { WeeklyPlanSubHeading, WeeklyPlanTickMark } from "./WeeklyPlanWeekGroups";

type PlanTopic = { topicId: string; title: string; group: string | null; plan: string; recommitted: boolean; reviewPlan: boolean; area: LifeArea; areaLabel: string; progress: string[]; scheduled: WeeklyPlanScheduledItem[] };

/**
 * This week's plan: the viewer's topics by area in order, a tick or circle,
 * the title and the plan text (plain text, never HTML) or "No plan written.",
 * then one muted line per linked plan with its live progress, then up to
 * three scheduled items (events, tasks, preps) and "+ N more".
 * Each row links to that topic's step in the session.
 */
export function WeeklyPlanWeekPlan({ week, topics }: { week: string; topics: readonly PlanTopic[] }) {
  return (
    <div className="@container mt-4">
      <div className="grid grid-cols-1 gap-4 @min-[48rem]:grid-cols-2">
        {WEEKLY_PLAN_AREA_ORDER.map((area) => {
          const inArea = topics.filter((topic) => topic.area === area);
          if (inArea.length === 0) return null;
          return (
            <section key={area} className="rounded-2xl border border-line bg-surface p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{inArea[0].areaLabel}</h2>
              {weeklyPlanGroupRuns(area, inArea).map((run) => (
                <div key={run.heading ?? "none"}>
                  {run.heading && <WeeklyPlanSubHeading>{run.heading}</WeeklyPlanSubHeading>}
                  <ul>
                    {run.topics.map((topic) => (
                      <li key={topic.topicId} className="border-b border-line last:border-b-0">
                        <Link
                          href={`/weekly-planning/session?week=${week}&topic=${topic.topicId}`}
                          className="flex min-h-12 items-start gap-3 py-2 transition-colors active:bg-surface-2"
                        >
                          <WeeklyPlanTickMark done={topic.recommitted} />
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="text-base">
                              {topic.title}
                              <span className="sr-only"> {topic.recommitted ? WEEKLY_PLAN_SESSION_WORDS.recommittedPill : WEEKLY_PLAN_SESSION_WORDS.notRecommittedPill}</span>
                            </span>
                            {(topic.plan.trim() || topic.reviewPlan) && (
                              <span className="whitespace-pre-wrap break-words text-sm text-muted">{topic.plan.trim() || WEEKLY_PLAN_SESSION_WORDS.noPlanWritten}</span>
                            )}
                            {topic.progress.map((line, at) => (
                              <span key={at} className="break-words text-sm text-muted">
                                {line}
                              </span>
                            ))}
                            <ScheduledLines items={topic.scheduled} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ScheduledLines({ items }: { items: readonly WeeklyPlanScheduledItem[] }) {
  const { shown, more } = summaryScheduled(items);
  if (shown.length === 0) return null;
  return (
    <>
      {shown.map((item) => {
        const doneTask = item.kind === "task" && item.done;
        const Icon = item.kind === "event" ? CalendarDays : doneTask ? SquareCheck : Square;
        return (
          <span key={item.addId} className="flex items-start gap-1.5 text-sm text-muted">
            <Icon aria-hidden="true" size={14} className="mt-1 shrink-0" />
            <span className={`min-w-0 break-words ${doneTask ? "line-through" : ""}`}>
              {scheduledSummaryLine(item.title, item.whenLabel)}
              {doneTask && ` · ${WEEKLY_PLAN_SESSION_WORDS.taskDone}`}
            </span>
          </span>
        );
      })}
      {more > 0 && <span className="text-sm text-muted">{scheduledMore(more)}</span>}
    </>
  );
}
