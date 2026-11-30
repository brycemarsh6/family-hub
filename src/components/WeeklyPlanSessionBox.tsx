"use client";

import { useLayoutEffect, useRef } from "react";
import { WEEKLY_PLAN_NOTE_MAX } from "@/lib/weeklyPlanVocabulary";

/**
 * One note box on the step: a label, then a textarea that grows with its text.
 * The text is the parent's state (it is never reset from props while typing).
 * `unsaved` outlines the box in the warn color after a failed save. rem text,
 * 16px minimum on the box itself so iOS does not zoom in on focus.
 */
export function WeeklyPlanSessionBox({
  label,
  placeholder,
  value,
  unsaved,
  onChange,
  onBlur,
}: {
  label: string;
  placeholder: string;
  value: string;
  unsaved: boolean;
  onChange: (text: string) => void;
  onBlur: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow to fit the text; shrink first so deleting lines shrinks it too.
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [value]);

  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <textarea
        ref={ref}
        value={value}
        rows={3}
        maxLength={WEEKLY_PLAN_NOTE_MAX}
        placeholder={placeholder}
        aria-invalid={unsaved}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        onFocus={(event) => {
          // Once the keyboard is up, bring the box into view above the bottom bar.
          const box = event.currentTarget;
          window.setTimeout(() => box.scrollIntoView({ block: "nearest", behavior: "smooth" }), 300);
        }}
        className={`min-h-28 w-full scroll-mb-40 resize-none overflow-hidden rounded-xl border bg-surface px-3 py-3 text-base text-fg placeholder:text-muted ${
          unsaved ? "border-warn" : "border-line"
        }`}
      />
    </label>
  );
}
