"use client";

import { Field, Segmented } from "./HabitFormFields";
import { QuantityStepper } from "./QuantityStepper";
import { HABIT_TRACKS, PACE_DAYS, PACE_LABELS, TIME_LIMITS, TIME_UNITS, TIME_UNIT_LABELS, TRACK_LABELS, toHabitTrack, toTimeUnit, unitFor, type HabitTrack, type PaceDays, type TimeUnit } from "@/lib/habitHoursVocabulary";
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

/** The starting goal in minutes: the habit's own (an hours habit's to the nearest whole hour, a minutes habit's exactly, so 75 stays 75), else the unit's default. */
export function initialWeeklyMinutes(initial: HoursInitial | undefined): number {
  const unit = toTimeUnit(initial?.timeUnit);
  const { targetMin, targetMax, targetDefault } = TIME_LIMITS[unit];
  const stored = initial?.weeklyMinutes;
  const minutes = !stored ? targetDefault : unit === "hours" ? Math.round(stored / 60) * 60 : stored;
  return Math.min(Math.max(minutes, targetMin), targetMax);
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
  const { targetMin, targetMax, targetStep } = TIME_LIMITS[unit];
  const label = unit === "minutes" ? "Minutes a week" : "Hours a week";
  return (
    <>
      <Field label={label}>
        <div className="self-start">
          {unit === "minutes" ? (
            // The stepper steps by one; a tap up or down becomes one 15-minute step.
            <QuantityStepper
              value={minutes}
              unit="min"
              min={targetMin}
              max={targetMax}
              onChange={(next) => onMinutes(Math.min(Math.max(minutes + (next > minutes ? targetStep : -targetStep), targetMin), targetMax))}
              label={label}
            />
          ) : (
            <QuantityStepper
              value={minutes / 60}
              unit={unitFor(minutes)}
              min={targetMin / 60}
              max={targetMax / 60}
              onChange={(next) => onMinutes(next * 60)}
              label={label}
            />
          )}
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
