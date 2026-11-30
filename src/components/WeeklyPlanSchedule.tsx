"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronRight, Plus, Square, SquareCheck } from "lucide-react";
import { WeeklyPlanScheduleSheet, type ScheduleSeed } from "./WeeklyPlanScheduleSheet";
import type { PrepEventForm } from "./WeeklyPlanPrepSheet";
import type { LifeArea } from "@/lib/goalVocabulary";
import type { WeeklyPlanScheduledItem } from "@/lib/weeklyPlanAddsRead";
import type { WeeklyPlanAddKind } from "@/lib/weeklyPlanSchedule";
import { WEEKLY_PLAN_SESSION_WORDS as WORDS, openScheduledLabel, scheduledByLine } from "@/lib/weeklyPlanSessionVocabulary";

const BUTTON_CLASSES =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3 text-base font-semibold transition-colors active:bg-surface-2";

/**
 * "+ Event" and "+ Task" on a step, and what the step already scheduled
 * (mission 101). The buttons open the schedule sheet; the list leaves preps
 * out (the Meals step lists those itself). Each row opens the item in Calendar.
 */
export function WeeklyPlanSchedule({
  topicId,
  weekKey,
  area,
  seedPeople,
  seed,
  eventForm,
  items,
}: {
  topicId: string;
  weekKey: string;
  area: LifeArea;
  seedPeople: string[];
  seed: ScheduleSeed;
  eventForm: PrepEventForm;
  items: WeeklyPlanScheduledItem[];
}) {
  const [open, setOpen] = useState<WeeklyPlanAddKind | null>(null);
  const listed = items.filter((item) => !item.prep);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" aria-label={WORDS.addEventLabel} onClick={() => setOpen("event")} className={BUTTON_CLASSES}>
          <Plus aria-hidden="true" size={18} />
          {WORDS.addEventButton}
        </button>
        <button type="button" aria-label={WORDS.addTaskLabel} onClick={() => setOpen("task")} className={BUTTON_CLASSES}>
          <Plus aria-hidden="true" size={18} />
          {WORDS.addTaskButton}
        </button>
      </div>

      {listed.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface px-4 py-2">
          <h3 className="pt-1 text-sm font-semibold">{WORDS.scheduledHeading}</h3>
          <ul>
            {listed.map((item) => {
              const doneTask = item.kind === "task" && item.done;
              return (
                <li key={item.addId} className="border-b border-line last:border-b-0">
                  <Link
                    href={item.openHref}
                    aria-label={openScheduledLabel(item.title)}
                    className="flex min-h-12 items-center gap-3 py-2 transition-colors active:bg-surface-2"
                  >
                    {item.kind === "event" ? (
                      <CalendarDays aria-hidden="true" size={20} className="shrink-0 text-muted" />
                    ) : doneTask ? (
                      <SquareCheck aria-hidden="true" size={20} className="shrink-0 text-accent" />
                    ) : (
                      <Square aria-hidden="true" size={20} className="shrink-0 text-muted" />
                    )}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={`break-words text-base font-semibold ${doneTask ? "line-through" : ""}`}>{item.title}</span>
                      <span className="break-words text-sm text-muted">
                        {item.whenLabel}
                        {doneTask && ` · ${WORDS.taskDone}`}
                      </span>
                      {item.byName && <span className="break-words text-sm text-muted">{scheduledByLine(item.byName)}</span>}
                    </span>
                    <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {open && (
        <WeeklyPlanScheduleSheet
          topicId={topicId}
          weekKey={weekKey}
          area={area}
          startKind={open}
          seed={seed}
          seedPeople={seedPeople}
          eventForm={eventForm}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
