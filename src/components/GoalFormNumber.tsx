"use client";

import { ToggleSwitch } from "./ToggleSwitch";
import { MEASURE_UNIT_MAX } from "@/lib/goals";
import type { GoalFormValues } from "@/lib/goalFormValues";

export const INPUT_CLASSES = "min-h-12 w-full rounded-xl bg-surface-2 px-4 text-base text-fg outline-none placeholder:text-muted";

/**
 * GoalForm's "Track a number" switch and the unit, start and target boxes
 * under it. Split out of GoalForm to keep that file small; it holds no state
 * of its own, the form passes the measure down and takes the new one back.
 */
export function GoalFormNumber({
  measure,
  onChange,
}: {
  measure: GoalFormValues["measure"];
  onChange: (measure: GoalFormValues["measure"]) => void;
}) {
  function setField(field: "unit" | "start" | "target", text: string) {
    if (measure) onChange({ ...measure, [field]: text });
  }

  return (
    <>
      <div className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-surface-2 pl-4 pr-1">
        <p className="text-base font-medium text-fg">Track a number</p>
        <ToggleSwitch
          checked={measure !== null}
          onChange={(next) => onChange(next ? { unit: "", start: "", target: "" } : null)}
          label="Track a number"
        />
      </div>

      {measure && (
        <div className="flex flex-col gap-4">
          <Field label="Unit">
            <input
              type="text"
              value={measure.unit}
              onChange={(event) => setField("unit", event.target.value)}
              maxLength={MEASURE_UNIT_MAX}
              placeholder="lb, $, pages"
              autoComplete="off"
              className={INPUT_CLASSES}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starting at">
              <input
                type="text"
                inputMode="decimal"
                value={measure.start}
                onChange={(event) => setField("start", event.target.value)}
                autoComplete="off"
                className={INPUT_CLASSES}
              />
            </Field>
            <Field label="Target">
              <input
                type="text"
                inputMode="decimal"
                value={measure.target}
                onChange={(event) => setField("target", event.target.value)}
                autoComplete="off"
                className={INPUT_CLASSES}
              />
            </Field>
          </div>
        </div>
      )}
    </>
  );
}

/** A labelled field. `group` is for chips and other buttons, where a wrapping <label> would forward taps to the first button. */
export function Field({ label, group = false, children }: { label: string; group?: boolean; children: React.ReactNode }) {
  if (group) {
    return (
      <div role="group" aria-label={label} className="text-sm text-muted">
        <span className="mb-2 block">{label}</span>
        {children}
      </div>
    );
  }
  return (
    <label className="block text-sm text-muted">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}
