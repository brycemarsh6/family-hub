"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, X } from "lucide-react";
import { EventForm } from "./EventForm";
import type { SyncTarget } from "@/lib/linkedCalendarsRead";
import type { CalendarPersonView } from "@/lib/types";
import { parseDateParam } from "@/lib/householdDate";
import { PREP_START_HOUR, prepChoices, prepDefaultDay, prepTitle, type MealEntry } from "@/lib/weeklyPlanMeals";
import { WEEKLY_PLAN_MEALS_WORDS, prepChoiceDayLabel, prepRecordError, prepSetLine } from "@/lib/weeklyPlanMealsVocabulary";
import { recordWeeklyPlanPrep } from "@/app/actions/weeklyPlan";

/** What the prep's event form needs, the same three things the New event page loads. */
export type PrepEventForm = { syncTargets: SyncTarget[]; people: CalendarPersonView[]; currentUserId: string };

/**
 * "Plan when to prep": pick which of the week's meals (view 1), then the real
 * event form filled in (view 2). Saving makes a real calendar event, then this
 * records that the event belongs to this step and week, so the step lists it.
 * Once the event exists the form is gone (a second Save would make a second
 * event): a saving line while the step records it, or the error with only a
 * Close button. The sheet shape is SlotEditSheet's: a bottom sheet on a
 * phone, a centred card from `md`.
 */
export function WeeklyPlanPrepSheet({
  topicId,
  weekKey,
  mondayKey,
  entries,
  preps,
  eventForm,
  onClose,
}: {
  topicId: string;
  weekKey: string;
  mondayKey: string;
  /** The week's meals as they are now, `dayOffset` 0 = Monday. */
  entries: MealEntry[];
  preps: { mealKeys: string[]; whenLabel: string }[];
  eventForm: PrepEventForm;
  onClose: () => void;
}) {
  const router = useRouter();
  const [view, setView] = useState<"pick" | "when">("pick");
  const [pickedKeys, setPickedKeys] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Once the event exists there is nothing to go back to: plain heading, "Close".
  const recorded = recording || recordError !== null;
  const choices = prepChoices(entries, parseDateParam(mondayKey)!);
  // Week order, whatever order they were ticked in.
  const picked = choices.filter((choice) => pickedKeys.includes(choice.mealKey));
  const prepSetFor = (key: string) => preps.find((prep) => prep.mealKeys.includes(key))?.whenLabel ?? null;

  function toggle(key: string) {
    setPickedKeys((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  }

  function handleSaved(eventId: string) {
    setRecordError(null);
    setRecording(true);
    void recordWeeklyPlanPrep({ topicId, week: weekKey, eventId, mealKeys: picked.map((choice) => choice.mealKey) })
      .catch(() => ({ error: WEEKLY_PLAN_MEALS_WORDS.recordFailed }))
      .then((result) => {
        setRecording(false);
        if (result.error) return setRecordError(prepRecordError(result.error));
        onClose();
        router.refresh();
      });
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button
        type="button"
        aria-label={WEEKLY_PLAN_MEALS_WORDS.closeSheet}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={WEEKLY_PLAN_MEALS_WORDS.planPrepButton}
        className="relative flex max-h-[85vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-xl md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-2 flex items-center justify-between">
          {view === "when" && !recorded ? (
            <button
              type="button"
              onClick={() => setView("pick")}
              className="-ml-1 flex min-h-11 items-center gap-1 text-lg font-semibold"
            >
              <ChevronLeft aria-hidden="true" size={20} />
              {WEEKLY_PLAN_MEALS_WORDS.whichMeals}
            </button>
          ) : (
            <h2 className="text-lg font-semibold">{WEEKLY_PLAN_MEALS_WORDS.planPrepButton}</h2>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={recorded ? WEEKLY_PLAN_MEALS_WORDS.closeButton : WEEKLY_PLAN_MEALS_WORDS.closeSheet}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        {view === "pick" ? (
          <div className="flex flex-col">
            <p className="mb-1 text-sm text-muted">{WEEKLY_PLAN_MEALS_WORDS.whichMeals}</p>
            {choices.length === 0 ? (
              <p className="px-1 py-6 text-center text-sm text-muted">{WEEKLY_PLAN_MEALS_WORDS.noMeals}</p>
            ) : (
              choices.map((choice) => {
                const already = prepSetFor(choice.mealKey);
                return (
                  <label key={choice.mealKey} className="flex min-h-12 items-center gap-3 border-b border-line py-2 last:border-b-0">
                    <input
                      type="checkbox"
                      checked={pickedKeys.includes(choice.mealKey)}
                      onChange={() => toggle(choice.mealKey)}
                      className="h-6 w-6 shrink-0 accent-accent"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-base">{choice.title}</span>
                      {already && <span className="block text-sm text-muted">{prepSetLine(already)}</span>}
                    </span>
                    <span className="shrink-0 text-sm text-muted">
                      {prepChoiceDayLabel(choice.dateKey, choice.slot)}
                    </span>
                  </label>
                );
              })
            )}
            <button
              type="button"
              onClick={() => setView("when")}
              disabled={picked.length === 0}
              className="mt-4 min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-40"
            >
              {WEEKLY_PLAN_MEALS_WORDS.nextButton}
            </button>
          </div>
        ) : (
          <div>
            {recording || recordError ? (
              <div className="flex flex-col gap-3">
                {recording ? (
                  <p role="status" className="px-1 py-6 text-center text-base text-muted">
                    {WEEKLY_PLAN_MEALS_WORDS.savingPrep}
                  </p>
                ) : (
                  <>
                    <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
                      {recordError}
                    </p>
                    <button
                      type="button"
                      onClick={onClose}
                      className="min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80"
                    >
                      {WEEKLY_PLAN_MEALS_WORDS.closeButton}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <EventForm
                syncTargets={eventForm.syncTargets}
                people={eventForm.people}
                currentUserId={eventForm.currentUserId}
                initialTitle={prepTitle(picked.map((choice) => choice.title))}
                initialDateISO={prepDefaultDay(picked) ?? undefined}
                initialStartHour={PREP_START_HOUR}
                onSaved={handleSaved}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
