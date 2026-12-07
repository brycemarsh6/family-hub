"use client";

import { Field, Segmented } from "./HabitFormFields";
import { QuantityStepper } from "./QuantityStepper";
import { HABIT_TRACKS, PACE_DAYS, PACE_LABELS, TIME_UNITS, TIME_UNIT_LABELS, TRACK_LABELS, toHabitTrack, toTimeUnit, unitFor, type HabitTrack, type PaceDays, type TimeUnit } from "@/lib/habitHoursVocabulary";
import { startingTarget, stepTarget, targetStepperValue, weeklyTargetRange } from "@/lib/habitTarget";
import type { HabitWho } from "@/lib/habitVocabulary";

/**
 * What an editor needs to know about a habit's Track to start from it. A
 * habit that says nothing about its Track opens as Checks.
 */
export type HoursInitial = { track?: string; weeklyMinutes?: number | null; paceDays?: string | null; timeUnit?: string | null };

/** Who the form starts on for a habit: Together has no hours form, so a habit switched to Hours starts side by side. */
export function initialWho(initial: { participantIds: string[]; sharing: string; track?: string } | undefined): HabitWho {
  if (!initial || initial.participantIds.length <= 1) return "me";
  return initial.sharing === "together" && toHabitTrack(initial.track) !== "hours" ? "together" : "each";
}

/** The starting goal in minutes: the habit's own, else the unit's default (`startingTarget`). */
export function initialWeeklyMinutes(initial: HoursInitial | undefined): number {
  return startingTarget(initial?.weeklyMinutes, toTimeUnit(initial?.timeUnit));
}

/** "Track": Checks or Time, one lit, with the words for the lit one under the label (decision 193). With Time lit, "Count in" (Hours or Minutes) sits right under it. */
export function TrackField({
  value,
  onChange,
  unit,
  onUnit,
}: {
  value: HabitTrack;
  onChange: (next: HabitTrack) => void;
  unit: TimeUnit;
  onUnit: (next: TimeUnit) => void;
}) {
  return (
    <>
      <Field label="Track" hint={TRACK_LABELS[value].hint}>
        <Segmented
          label="Track"
          value={value}
          options={HABIT_TRACKS.map((key) => ({ key, label: TRACK_LABELS[key].label }))}
          onChange={onChange}
        />
      </Field>
      {value === "hours" && (
        <Field label="Count in">
          <Segmented
            label="Count in"
            value={unit}
            options={TIME_UNITS.map((key) => ({ key, label: TIME_UNIT_LABELS[key] }))}
            onChange={onUnit}
          />
        </Field>
      )}
    </>
  );
}

/** "Hours a week" (whole hours) or "Minutes a week" (15 at a time), by tapping, and "Count days left as", shared by the habit form and the plan sheet. */
export function HoursFields({
  minutes,
  unit,
  paceDays,
  onMinutes,
  onPaceDays,
}: {
  minutes: number;
  unit: TimeUnit;
  paceDays: PaceDays;
  onMinutes: (next: number) => void;
  onPaceDays: (next: PaceDays) => void;
}) {
  const { min, max } = weeklyTargetRange(unit);
  const label = unit === "minutes" ? "Minutes a week" : "Hours a week";
  return (
    <>
      <Field label={label}>
        <div className="self-start">
          {/* The stepper steps by one; a tap up or down becomes one step of the unit (an hour, or 15 minutes). */}
          <QuantityStepper
            value={targetStepperValue(minutes, unit)}
            unit={unit === "minutes" ? "min" : unitFor(minutes)}
            min={targetStepperValue(min, unit)}
            max={targetStepperValue(max, unit)}
            onChange={(next) => onMinutes(stepTarget(minutes, next > targetStepperValue(minutes, unit) ? 1 : -1, unit))}
            label={label}
          />
        </div>
      </Field>
      <Field label="Count days left as" hint={PACE_LABELS[paceDays].hint}>
        <Segmented
          label="Count days left as"
          value={paceDays}
          options={PACE_DAYS.map((key) => ({ key, label: PACE_LABELS[key].label }))}
          onChange={onPaceDays}
        />
      </Field>
    </>
  );
}
