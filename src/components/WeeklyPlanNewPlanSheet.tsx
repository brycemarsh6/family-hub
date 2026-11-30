"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { HabitForm } from "./HabitForm";
import { PlanItemSheet } from "./PlanItemSheet";
import { SkeletonBlock } from "./Skeleton";
import { loadHabitFormData } from "@/app/actions/habits";
import type { LifeArea } from "@/lib/goalVocabulary";
import { WEEKLY_PLAN_LINK_WORDS as WORDS } from "@/lib/weeklyPlanLinkVocabulary";

/** The frame every form sheet on the step wears: title, Cancel, a scrolling body. One sheet at a time, so one Escape listener. */
export function StepFormSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-lg md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="flex min-h-11 items-center rounded-lg px-3 text-base font-semibold text-accent transition-colors active:bg-surface-2">
            {WORDS.cancel}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

type LoadState<T> = { status: "loading" } | { status: "failed"; message: string } | { status: "ready"; data: T };

/**
 * Asks a "load" action for a sheet's data. While it is on its way the frame shows the app's grey loading blocks; a refusal or a failed
 * call shows its words and a Close. Once ready the children draw the real sheet (which brings its own frame).
 */
export function Loaded<R>({ title, load, onClose, children }: { title: string; load: () => Promise<R>; onClose: () => void; children: (data: Exclude<R, { error: string }>) => ReactNode }) {
  const [state, setState] = useState<LoadState<Exclude<R, { error: string }>>>({ status: "loading" });
  const loadRef = useRef(load);

  useEffect(() => {
    let live = true;
    loadRef
      .current()
      .then((result) => {
        if (!live) return;
        if (typeof result === "object" && result !== null && "error" in result) setState({ status: "failed", message: String((result as { error: string }).error) });
        else setState({ status: "ready", data: result as Exclude<R, { error: string }> });
      })
      .catch(() => live && setState({ status: "failed", message: WORDS.saveError }));
    return () => {
      live = false;
    };
  }, []);

  if (state.status === "ready") return <>{children(state.data)}</>;
  return (
    <StepFormSheet title={title} onClose={onClose}>
      {state.status === "loading" ? (
        <div role="status" aria-label="Loading" className="flex flex-col gap-3 py-2">
          <SkeletonBlock className="h-12 w-full rounded-xl" />
          <SkeletonBlock className="h-12 w-full rounded-xl" />
          <SkeletonBlock className="h-24 w-full rounded-xl" />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
            {state.message}
          </p>
          <button type="button" onClick={onClose} className="min-h-12 w-full rounded-xl bg-surface-2 text-base font-semibold transition-colors active:bg-line">
            Close
          </button>
        </div>
      )}
    </StepFormSheet>
  );
}

const CHIP = "flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors";

/** "For": the topic's goals you can change, then "On its own". `value` is a goal id, or null for on its own. */
function ForChips({ goals, value, onChange }: { goals: { goalId: string; title: string }[]; value: string | null; onChange: (next: string | null) => void }) {
  return (
    <div role="group" aria-label={WORDS.forLabel} className="mb-4">
      <span className="mb-2 block text-sm text-muted">{WORDS.forLabel}</span>
      <div className="flex flex-wrap gap-2">
        {goals.map((goal) => (
          <button key={goal.goalId} type="button" aria-pressed={value === goal.goalId} onClick={() => onChange(goal.goalId)} className={`${CHIP} ${value === goal.goalId ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-fg"}`}>
            {goal.title}
          </button>
        ))}
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={`${CHIP} ${value === null ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-fg"}`}>
          {WORDS.onItsOwn}
        </button>
      </div>
    </div>
  );
}

/**
 * "+ New plan" on the step: pick what it is For (this topic's goals you can change, else On its own), then fill in the plan.
 * Under a goal it is the plan item sheet (habits only); on its own it is the full habit form, made not private on a Together topic.
 * Switching the chip starts the other form fresh (a typed name is not carried over). The parent links what was made and closes.
 */
export function WeeklyPlanNewPlanSheet({
  goals,
  startGoalId,
  area,
  together,
  onClose,
  onItemSaved,
  onHabitMade,
}: {
  /** This topic's linked goals the viewer may edit. */
  goals: { goalId: string; title: string }[];
  /** The goal the sheet was opened from, if any. */
  startGoalId: string | null;
  area: LifeArea;
  together: boolean;
  onClose: () => void;
  /** A plan was added under a goal: the links need a fresh read. */
  onItemSaved: () => void;
  /** A habit was made on its own: link it to the topic. */
  onHabitMade: (habitId: string) => void;
}) {
  const [choice, setChoice] = useState<string | null>(startGoalId ?? goals[0]?.goalId ?? null);
  const chips = <ForChips goals={goals} value={choice} onChange={setChoice} />;
  const goal = goals.find((entry) => entry.goalId === choice);

  if (goal) {
    return <PlanItemSheet key={goal.goalId} goalId={goal.goalId} goalTitle={goal.title} goalArea={area} habitOnly header={chips} title={WORDS.newPlanTitle} onClose={onClose} onSaved={onItemSaved} />;
  }
  return (
    <Loaded key="own" title={WORDS.newPlanTitle} load={() => loadHabitFormData()} onClose={onClose}>
      {(data) => (
        <StepFormSheet title={WORDS.newPlanTitle} onClose={onClose}>
          {chips}
          <HabitForm
            people={data.people}
            viewerId={data.viewerId}
            thisSunday={data.thisSunday}
            nextSunday={data.nextSunday}
            canSetStars={data.canSetStars}
            defaultLifeArea={area}
            privateHidden={together}
            onSaved={onHabitMade}
          />
        </StepFormSheet>
      )}
    </Loaded>
  );
}
