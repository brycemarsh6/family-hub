import { Check, Circle } from "lucide-react";
import type { LifeArea } from "@/lib/goalVocabulary";
import { WEEKLY_PLAN_SESSION_WORDS } from "@/lib/weeklyPlanVocabulary";

/**
 * Shared by the plan list and History: Work & Money topics sit under "Work"
 * and "Money" sub-headings by `group` (topics with no group come first, with
 * no sub-heading); every other area is one run with no sub-heading.
 */
export function weeklyPlanGroupRuns<T extends { group: string | null }>(area: LifeArea, topics: readonly T[]): { heading: string | null; topics: T[] }[] {
  if (area !== "financial") return [{ heading: null, topics: [...topics] }];
  const runs: { heading: string | null; topics: T[] }[] = [
    { heading: null, topics: topics.filter((topic) => topic.group !== "Work" && topic.group !== "Money") },
    { heading: WEEKLY_PLAN_SESSION_WORDS.workHeading, topics: topics.filter((topic) => topic.group === "Work") },
    { heading: WEEKLY_PLAN_SESSION_WORDS.moneyHeading, topics: topics.filter((topic) => topic.group === "Money") },
  ];
  return runs.filter((run) => run.topics.length > 0);
}

/** The tick (recommitted) or empty circle at the start of a topic row. Decoration: the row's text says the rest. */
export function WeeklyPlanTickMark({ done }: { done: boolean }) {
  return done ? (
    <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg">
      <Check size={14} strokeWidth={3} />
    </span>
  ) : (
    <Circle aria-hidden="true" size={24} className="mt-0.5 shrink-0 text-muted" />
  );
}

/** A sub-heading ("Work", "Money") inside an area. */
export function WeeklyPlanSubHeading({ children }: { children: string }) {
  return <h3 className="mt-3 text-sm font-semibold text-muted-strong first:mt-1">{children}</h3>;
}
