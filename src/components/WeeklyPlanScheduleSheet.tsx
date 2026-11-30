"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { EventForm } from "./EventForm";
import { TaskForm } from "./TaskForm";
import type { PrepEventForm } from "./WeeklyPlanPrepSheet";
import type { LifeArea } from "@/lib/goalVocabulary";
import type { WeeklyPlanAddKind } from "@/lib/weeklyPlanSchedule";
import { WEEKLY_PLAN_SESSION_WORDS as WORDS, quickPicksFor, scheduleRecordError } from "@/lib/weeklyPlanSessionVocabulary";
import { recordWeeklyPlanScheduled } from "@/app/actions/weeklyPlanAdds";

/** Where the forms start: a day and an hour, or null for "today" (Calendar's own start). */
export type ScheduleSeed = { dateISO: string | null; startHour: number | null };

/**
 * "Add to this week": Calendar's real event form or task form in one sheet,
 * with an Event / Task switch and, on Fun and Relationships topics, quick
 * picks. Saving makes the real event or task (so a ticked Google calendar gets
 * its copy), then this records that it belongs to this step and week. Once it
 * exists the form is gone (a second Save would make a second one): a saving
 * line while the step records it, or the error with only a Close button. The
 * sheet shape is WeeklyPlanPrepSheet's: a bottom sheet on a phone, a centred
 * card from `md`.
 */
export function WeeklyPlanScheduleSheet({
  topicId,
  weekKey,
  area,
  startKind,
  seed,
  seedPeople,
  eventForm,
  onClose,
}: {
  topicId: string;
  weekKey: string;
  area: LifeArea;
  /** The button that opened the sheet. */
  startKind: WeeklyPlanAddKind;
  seed: ScheduleSeed;
  seedPeople: string[];
  eventForm: PrepEventForm;
  onClose: () => void;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<WeeklyPlanAddKind>(startKind);
  const [pick, setPick] = useState<{ key: string; title: string } | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);
  const picks = quickPicksFor(area);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Once the item exists there is nothing to go back to: no switch, no picks, "Close".
  const recorded = recording || recordError !== null;

  function handleSaved(kind: WeeklyPlanAddKind, refId: string) {
    setRecordError(null);
    setRecording(true);
    void recordWeeklyPlanScheduled({ topicId, week: weekKey, kind, refId })
      .catch(() => ({ error: WORDS.scheduleRecordFailed }))
      .then((result) => {
        setRecording(false);
        if (result.error) return setRecordError(scheduleRecordError(result.error));
        onClose();
        router.refresh();
      });
  }

  function switchTo(next: WeeklyPlanAddKind) {
    setMode(next);
    setPick(null);
  }

  // The form remounts on a new mode or pick, so it starts from that seed.
  const formKey = `${mode}:${pick?.key ?? ""}`;
  const dateISO = seed.dateISO ?? undefined;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button type="button" aria-label={WORDS.scheduleCancel} onClick={onClose} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={WORDS.scheduleSheetTitle}
        className="relative flex max-h-[85vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-xl md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{WORDS.scheduleSheetTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={recorded ? WORDS.scheduleClose : WORDS.scheduleCancel}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        {recording ? (
          <p role="status" className="px-1 py-6 text-center text-base text-muted">
            {WORDS.scheduleSaving}
          </p>
        ) : recordError ? (
          <div className="flex flex-col gap-3">
            <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
              {recordError}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80"
            >
              {WORDS.scheduleClose}
            </button>
          </div>
        ) : (
          <>
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1">
              {(["event", "task"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={mode === kind}
                  onClick={() => switchTo(kind)}
                  className={`min-h-12 rounded-lg text-base font-semibold transition-colors ${mode === kind ? "bg-surface text-fg shadow-sm" : "text-muted"}`}
                >
                  {kind === "event" ? WORDS.scheduleEventTab : WORDS.scheduleTaskTab}
                </button>
              ))}
            </div>

            {picks.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-sm text-muted">{WORDS.quickAddHeading}</p>
                <div className="flex flex-wrap gap-2">
                  {picks.map((quick) => (
                    <button
                      key={quick.key}
                      type="button"
                      aria-pressed={pick?.key === quick.key}
                      onClick={() => {
                        setMode(quick.kind);
                        setPick({ key: quick.key, title: quick.title });
                      }}
                      className={`min-h-12 rounded-full border px-4 text-base font-semibold transition-colors ${
                        pick?.key === quick.key ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface active:bg-surface-2"
                      }`}
                    >
                      {quick.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === "event" ? (
              <EventForm
                key={formKey}
                syncTargets={eventForm.syncTargets}
                people={eventForm.people}
                currentUserId={eventForm.currentUserId}
                initialDateISO={dateISO}
                initialStartHour={seed.startHour ?? undefined}
                initialUserIds={seedPeople}
                initialTitle={pick?.title}
                onSaved={(id) => handleSaved("event", id)}
              />
            ) : (
              <TaskForm
                key={formKey}
                people={eventForm.people}
                currentUserId={eventForm.currentUserId}
                initialDateISO={dateISO}
                initialUserIds={seedPeople}
                initialTitle={pick?.title}
                onSaved={({ id }) => handleSaved("task", id)}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
