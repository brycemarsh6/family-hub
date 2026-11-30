import { Check, Circle } from "lucide-react";

// Shared by the plan list and History: the tick mark and the sub-heading.
// The grouping rule itself is `weeklyPlanGroupRuns` in the session vocabulary.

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
