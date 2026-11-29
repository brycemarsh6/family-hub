import Link from "next/link";
import type { WeeklyPlanTopicsView } from "@/lib/weeklyPlanRead";
import { WEEKLY_PLAN_SHARING_LABELS, WEEKLY_PLAN_WORDS } from "@/lib/weeklyPlanVocabulary";

/**
 * The topics, read only, grouped by life area in Bryce's order: a title, who
 * is on it under the title, and the Together/Separate pill (or "Nobody yet").
 * "Edit topics" goes to the manage page. Build 2 turns these rows into the
 * session's entry points.
 */
export function WeeklyPlanOverview({ data }: { data: WeeklyPlanTopicsView }) {
  return (
    <div className="@container">
      <div className="mb-3 flex justify-end">
        <Link
          href="/weekly-planning/topics"
          className="flex min-h-12 items-center rounded-xl border border-line px-4 text-base font-medium transition-colors active:bg-surface-2"
        >
          {WEEKLY_PLAN_WORDS.editTopicsLink}
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 @min-[48rem]:grid-cols-2">
        {data.areas.map((area) => (
          <section key={area.area} className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{area.label}</h2>
            <ul className="mt-1">
              {area.topics.map((topic) => (
                <li key={topic.id} className="flex min-h-12 items-center gap-2 border-b border-line py-2 last:border-b-0">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-base">{topic.title}</span>
                    {topic.people.length > 0 && <span className="text-sm text-muted">{topic.people.map((person) => person.displayName).join(", ")}</span>}
                  </span>
                  {topic.people.length === 0 ? (
                    <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn">{WEEKLY_PLAN_WORDS.nobodyYet}</span>
                  ) : (
                    <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-muted-strong">{WEEKLY_PLAN_SHARING_LABELS[topic.sharing]}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
