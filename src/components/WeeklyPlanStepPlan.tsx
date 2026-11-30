"use client";

import Link from "next/link";
import { CalendarDays, ChevronRight, Repeat, SquareCheck } from "lucide-react";
import { Removable, PlanBlock } from "./WeeklyPlanStepBits";
import { ScheduledItemIcon } from "./ScheduledItemIcon";
import type { WeeklyPlanScheduledItem } from "@/lib/weeklyPlanAddsRead";
import type { PlanLinkView } from "@/lib/weeklyPlanLinkRead";
import type { WeeklyPlanAddKind } from "@/lib/weeklyPlanSchedule";
import { WEEKLY_PLAN_SESSION_WORDS as WORDS, openScheduledLabel, scheduledByLine } from "@/lib/weeklyPlanSessionVocabulary";

const BUTTON_CLASSES =
  "flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-line bg-surface px-1 py-2 text-center text-[0.8125rem] leading-tight font-semibold transition-colors active:bg-surface-2";
const LINK_CLASSES = "flex min-h-12 items-center text-base font-semibold text-accent transition-colors active:bg-surface-2";

function KindTag({ label }: { label: string }) {
  return <span className="mb-1 inline-block rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-muted">{label}</span>;
}

/**
 * A step's Plan section (mission 103, C2a): ONE list of the linked habits and
 * chores and what the step scheduled this week (tasks and events, preps left
 * out), each row tagged with its kind; then the three add buttons and the two
 * links. Presentational: `WeeklyPlanStepLinks` owns the sheets these open.
 */
export function WeeklyPlanStepPlan({
  habits,
  items,
  calendarHref,
  onOpenHabit,
  onRemoveHabit,
  onAddHabit,
  onAddScheduled,
  onAddExisting,
}: {
  habits: PlanLinkView[];
  items: WeeklyPlanScheduledItem[];
  calendarHref: string;
  onOpenHabit: (plan: PlanLinkView) => void;
  onRemoveHabit: (plan: PlanLinkView) => void;
  onAddHabit: () => void;
  onAddScheduled: (kind: WeeklyPlanAddKind) => void;
  onAddExisting: () => void;
}) {
  const listed = items.filter((item) => !item.prep);
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{WORDS.planHeading}</h3>
      {habits.map((plan) => (
        <Removable key={plan.linkId ?? plan.habitId} title={plan.title} onRemove={() => onRemoveHabit(plan)}>
          <KindTag label={plan.kind === "chore" ? WORDS.kindChore : WORDS.kindHabit} />
          <PlanBlock plan={plan} onOpen={onOpenHabit} />
        </Removable>
      ))}
      {listed.map((item) => {
        const doneTask = item.kind === "task" && item.done;
        return (
          <Link
            key={item.addId}
            href={item.openHref}
            aria-label={openScheduledLabel(item.title)}
            className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-colors active:bg-surface-2"
          >
            <ScheduledItemIcon kind={item.kind} done={doneTask} size={20} />
            <span className="flex min-w-0 flex-1 flex-col items-start">
              <KindTag label={item.kind === "task" ? WORDS.kindTask : WORDS.kindEvent} />
              <span className={`break-words text-base ${doneTask ? "font-medium text-muted line-through" : "font-semibold"}`}>{item.title}</span>
              <span className="break-words text-sm text-muted">
                {item.whenLabel}
                {doneTask && ` · ${WORDS.taskDone}`}
              </span>
              {item.byName && <span className="break-words text-sm text-muted">{scheduledByLine(item.byName)}</span>}
            </span>
            <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
          </Link>
        );
      })}
      <div className="grid grid-cols-3 gap-2">
        <button type="button" aria-label={WORDS.addHabitLabel} onClick={onAddHabit} className={BUTTON_CLASSES}>
          <Repeat aria-hidden="true" size={20} className="shrink-0" />
          {WORDS.addHabitButton}
        </button>
        <button type="button" aria-label={WORDS.addTaskLabel} onClick={() => onAddScheduled("task")} className={BUTTON_CLASSES}>
          <SquareCheck aria-hidden="true" size={20} className="shrink-0" />
          {WORDS.addTaskButton}
        </button>
        <button type="button" aria-label={WORDS.addEventLabel} onClick={() => onAddScheduled("event")} className={BUTTON_CLASSES}>
          <CalendarDays aria-hidden="true" size={20} className="shrink-0" />
          {WORDS.addEventButton}
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <button type="button" onClick={onAddExisting} className={LINK_CLASSES}>
          {WORDS.addExisting}
        </button>
        <Link href={calendarHref} className={LINK_CLASSES}>
          {WORDS.viewCalendar}
        </Link>
      </div>
    </div>
  );
}
