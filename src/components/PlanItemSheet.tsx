"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { HoursFields, TrackField, initialWeeklyMinutes, type HoursInitial } from "./HabitHoursFields";
import { IdeaChips } from "./IdeaChips";
import { QuantityStepper } from "./QuantityStepper";
import { hoursInitialOf, toHabitTrack, toPaceDays, toTimeUnit, type HabitTrack, type PaceDays } from "@/lib/habitHoursVocabulary";
import { targetAfterUnitSwitch } from "@/lib/habitTarget";
import { PLAN_IDEAS } from "@/lib/goalPrompts";
import { GOAL_TITLE_MAX, HABIT_TIMES_MAX, type PlanItemView } from "@/lib/goals";
import {
  HABIT_PERIODS,
  PLAN_KINDS,
  PERIOD_LABELS,
  PLAN_KIND_LABELS,
  lifeAreaInfo,
  type HabitPeriod,
  type LifeArea,
  type PlanKind,
} from "@/lib/goalVocabulary";
import { createPlanItem, deletePlanItem, updatePlanItem } from "@/app/actions/planItems";

/**
 * Add one thing to a goal's plan, or edit one that is already there. A habit
 * repeats ("Every day", or "3 times a week"; one check a day at most), a step
 * is done once, a reminder is just text.
 * Edit mode adds a one-tap Delete (house rule: no confirmation). A habit can
 * also be tracked in hours toward a weekly goal; an edit sends no Track unless
 * the item is an hours item or the person touched it, so it never changes a
 * habit's Track by accident (decision 198).
 */
export function PlanItemSheet({
  goalId,
  goalTitle,
  goalArea,
  initial,
  header,
  title: titleOverride,
  onClose,
  onSaved,
}: {
  goalId: string;
  goalTitle: string;
  goalArea: LifeArea;
  initial?: PlanItemView;
  /** Drawn above the fields, under the heading (the step's "For" chips). */
  header?: ReactNode;
  /** Replaces the heading ("Add to the plan" or "Edit plan item"). */
  title?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  // An hours item opens as Hours with its own goal and pace; anything else opens as Checks (decision 198).
  const start: HoursInitial | undefined = initial && hoursInitialOf(initial.hours ? { weeklyMinutes: initial.hours.target, paceDays: initial.hours.paceDays, timeUnit: initial.hours.unit } : null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [kind, setKind] = useState<PlanKind>(initial?.kind ?? "habit");
  const [times, setTimes] = useState(initial?.timesPerPeriod ?? 3);
  const [period, setPeriod] = useState<HabitPeriod>(initial?.period ?? "week");
  const maxTimes = HABIT_TIMES_MAX[period];
  const [track, setTrack] = useState<HabitTrack>(toHabitTrack(start?.track));
  const [trackTouched, setTrackTouched] = useState(false);
  const [weeklyMinutes, setWeeklyMinutes] = useState(initialWeeklyMinutes(start));
  const [timeUnit, setTimeUnit] = useState(toTimeUnit(start?.timeUnit));
  // The goal is the person's own once a time item is stored with one, or the stepper has been tapped; until then a unit switch starts the new unit at its default.
  const [goalIsOwn, setGoalIsOwn] = useState(toHabitTrack(start?.track) === "hours" && !!start?.weeklyMinutes);
  const [paceDays, setPaceDays] = useState<PaceDays>(toPaceDays(start?.paceDays));
  const hours = kind === "habit" && track === "hours";
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Which button was tapped, so only that one changes its words while the call runs.
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleSubmit() {
    if (!title.trim()) return;
    const sendsTrack = kind === "habit" && (!initial || trackTouched || initial.hours);
    const raw = {
      title: title.trim(),
      kind,
      timesPerPeriod: kind === "habit" ? Math.min(times, maxTimes) : null,
      period: kind === "habit" ? period : null,
      ...(sendsTrack ? { track } : {}),
      ...(hours ? { weeklyMinutes, timeUnit, paceDays } : {}),
    };
    setError(null);
    startTransition(async () => {
      const result = initial
        ? await updatePlanItem(initial.id, raw)
        : await createPlanItem(goalId, raw);
      if (result.error) return setError(result.error);
      onSaved();
      onClose();
    });
  }

  function handleDelete() {
    if (!initial) return;
    setError(null);
    setDeleting(true);
    startTransition(async () => {
      const result = await deletePlanItem(initial.id);
      if (result.error) {
        setDeleting(false);
        return setError(result.error);
      }
      onSaved();
      onClose();
    });
  }

  const heading = titleOverride ?? (initial ? "Edit plan item" : "Add to the plan");

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="relative flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-2 flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{heading}</h2>
            <p className="truncate text-sm text-muted">for {goalTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xl text-muted transition-colors hover:bg-surface-2"
          >
            ×
          </button>
        </div>

        {header}

        <div className="flex flex-col gap-4">
          <label className="block text-sm text-muted">
            <span className="mb-1 block">What will you do?</span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") handleSubmit();
              }}
              maxLength={GOAL_TITLE_MAX}
              autoComplete="off"
              autoFocus
              className="min-h-12 w-full rounded-xl bg-surface-2 px-4 text-base text-fg outline-none placeholder:text-muted"
            />
          </label>

          <div role="group" aria-label="Kind">
            <span className="mb-2 block text-sm text-muted">Kind</span>
            <div className="grid grid-cols-3 gap-2">
              {PLAN_KINDS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setKind(option)}
                  aria-pressed={kind === option}
                  className={`min-h-16 rounded-xl border px-2 text-sm font-semibold transition-colors ${
                    kind === option
                      ? "border-accent bg-accent-soft text-fg"
                      : "border-line bg-surface-2 text-fg"
                  }`}
                >
                  {PLAN_KIND_LABELS[option].label}
                  <span className="block text-xs font-normal">{PLAN_KIND_LABELS[option].hint}</span>
                </button>
              ))}
            </div>
          </div>

          {kind === "habit" && (
            <TrackField
              value={track}
              onChange={(next) => {
                setTrack(next);
                setTrackTouched(true);
              }}
              unit={timeUnit}
              onUnit={(next) => {
                setTimeUnit(next);
                setWeeklyMinutes(targetAfterUnitSwitch(weeklyMinutes, next, goalIsOwn));
              }}
            />
          )}

          {hours && <HoursFields minutes={weeklyMinutes} unit={timeUnit} paceDays={paceDays} onMinutes={(next) => {
            setGoalIsOwn(true);
            setWeeklyMinutes(next);
          }} onPaceDays={setPaceDays} />}

          {kind === "habit" && !hours && (
            <div role="group" aria-label="How often">
              <span className="mb-2 block text-sm text-muted">How often</span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                {period !== "day" && (
                  <>
                    <QuantityStepper value={Math.min(times, maxTimes)} onChange={setTimes} min={1} max={maxTimes} label="Times" />
                    <span className="text-sm text-muted">times</span>
                  </>
                )}
                <div className="flex rounded-xl bg-surface-2 p-1">
                  {HABIT_PERIODS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setPeriod(option)}
                      aria-pressed={period === option}
                      className={`min-h-11 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${
                        period === option ? "bg-surface text-fg" : "text-muted-strong"
                      }`}
                    >
                      {PERIOD_LABELS[option]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!initial && (
            <IdeaChips
              label={`Ideas for ${lifeAreaInfo(goalArea).short}`}
              ideas={PLAN_IDEAS[goalArea]}
              onPick={setTitle}
            />
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={pending || !title.trim()}
            className="min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
          >
            {pending && !deleting ? "Saving…" : initial ? "Save" : "Add"}
          </button>
          {initial && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={pending}
              className="min-h-12 w-full rounded-xl text-base font-semibold text-danger transition-colors active:bg-surface-2 disabled:opacity-50"
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
