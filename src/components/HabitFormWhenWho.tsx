"use client";

import { Field, Segmented, TimeOfDayField } from "./HabitFormFields";
import { HoursFields } from "./HabitHoursFields";
import { HabitScheduleField } from "./HabitScheduleField";
import { ParticipantPicker, type Person } from "./ParticipantPicker";
import { ToggleSwitch } from "./ToggleSwitch";
import type { HabitFormState } from "./useHabitFormState";

/**
 * The right-hand column of HabitForm, "When and who": build or quit, who it is
 * for, how often (or the hours goal), time of day, carry over and private.
 * Save, the error line and Edit actions stay in HabitForm under it.
 */
export function HabitFormWhenWho({
  f,
  people,
  thisWeekStart,
  nextWeekStart,
}: {
  f: HabitFormState;
  people: Person[];
  thisWeekStart: string;
  nextWeekStart: string;
}) {
  const { hours, who } = f;
  return (
    <>
      {!hours && (
        <Field label="Kind" hint="Quit means a check is “I avoided it today”">
          <Segmented
            label="Build or quit"
            value={f.mode}
            options={[
              { key: "build", label: "Build" },
              { key: "quit", label: "Quit" },
            ]}
            onChange={f.setMode}
          />
        </Field>
      )}

      <Field label="Who" hint={f.whoChoices.find((choice) => choice.key === who)?.hint}>
        <Segmented
          label="Who it is for"
          value={who}
          options={f.whoChoices.filter(({ key }) => !hours || key !== "together").map(({ key, label }) => ({ key, label }))}
          onChange={f.pickWho}
        />
      </Field>

      {who !== "me" && (
        <ParticipantPicker
          people={people}
          selectedIds={f.selectedIds}
          everyone={f.everyone}
          onChange={(next) => {
            f.setSelectedIds(next.selectedIds);
            f.setEveryone(next.everyone);
          }}
        />
      )}

      {hours ? (
        <HoursFields minutes={f.weeklyMinutes} unit={f.timeUnit} paceDays={f.paceDays} onMinutes={f.setWeeklyMinutes} onPaceDays={f.setPaceDays} />
      ) : (
        <Field label="How often">
          <HabitScheduleField value={f.schedule} onChange={f.setSchedule} thisWeekStart={thisWeekStart} nextWeekStart={nextWeekStart} />
        </Field>
      )}

      <TimeOfDayField value={f.timeOfDay} onChange={f.setTimeOfDay} />

      {f.canCarry && (
        <div className="flex items-center gap-3">
          <div className="flex flex-1 flex-col gap-0.5">
            <span className="text-sm font-semibold">Carry over if unfinished</span>
            <span className="text-[0.8125rem] text-muted">Shows once on the next day, counted as done late</span>
          </div>
          <ToggleSwitch checked={f.carryOver} onChange={f.setCarryOver} label="Carry over if unfinished" />
        </div>
      )}

      {f.canBePrivate && (
        <div className="flex items-center gap-3">
          <div className="flex flex-1 flex-col gap-0.5">
            <span className="text-sm font-semibold">Private</span>
            <span className="text-[0.8125rem] text-muted">
              Only you see it: not on the family tablet, other screens or nudges
            </span>
          </div>
          <ToggleSwitch checked={f.isPrivate} onChange={f.setIsPrivate} label="Private" />
        </div>
      )}
    </>
  );
}
