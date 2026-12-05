import { Check, Plus, SkipForward } from "lucide-react";
import { SKIPPED_TODAY_LABEL } from "@/lib/habitVocabulary";

/** The 24px check circle drawn inside every 48px tap, so the circles match (Bryce 2026-12-04, mission 119). */
export const CHECK_CIRCLE_CLASS = "flex h-6 w-6 items-center justify-center rounded-full";

const CIRCLE_LOOKS = {
  open: "border-2 border-accent bg-surface text-accent",
  done: "bg-accent text-accent-fg",
  skipped: "border-2 border-dashed border-line-strong text-muted",
  plain: "border-2 border-line-strong",
} as const;

/**
 * The one decorative 24px check circle (`aria-hidden`; the control around it
 * carries the name): `open` is the live accent ring, `done` a filled accent
 * check, `skipped` the dashed marker, `plain` the not-done look of a circle
 * that is not a button. `plus` draws a Plus in an open circle (an hours habit).
 */
export function CheckCircle({ state, plus = false }: { state: keyof typeof CIRCLE_LOOKS; plus?: boolean }) {
  return (
    <span aria-hidden="true" className={`${CHECK_CIRCLE_CLASS} shrink-0 transition-colors ${CIRCLE_LOOKS[state]}`}>
      {state === "done" ? <Check size={14} /> : state === "skipped" ? <SkipForward size={14} /> : state === "open" && plus && <Plus size={14} />}
    </span>
  );
}

/**
 * The read-only check circle (a row the viewer may not tick, or a done mark
 * with nothing to tap): a 24px circle inside the same 48px box as the button,
 * filled with a check when done. The screen reader hears `srText`.
 */
export function CheckMarker({ done, srText }: { done: boolean; srText: string }) {
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center">
      <CheckCircle state={done ? "done" : "plain"} />
      <span className="sr-only">{srText}</span>
    </span>
  );
}

/**
 * The round tap that logs a habit: an outlined "+" until today has its
 * check, then a filled check that taps back to undo. It is a 48px tap target
 * drawing a 24px circle.
 * `label` names the habit ("Run"), so the button reads "Log Run" / "Undo Run".
 * `idle="empty"` draws the open state as an empty ring (the Today list) and
 * reads "Mark Run done". `forName` names whose check it is on a shared screen
 * ("Mark Run done for Emily"). `skipped` swaps the tap for a dashed, switched-off
 * marker: a skipped day is left alone until the skip is undone.
 * `skippedLabel` is what that marker says to a screen reader (default "Skipped today").
 */
export function LogButton({
  done,
  label,
  forName,
  disabled = false,
  idle = "plus",
  skipped = false,
  skippedLabel = SKIPPED_TODAY_LABEL,
  onClick,
}: {
  done: boolean;
  label: string;
  forName?: string;
  disabled?: boolean;
  idle?: "plus" | "empty";
  skipped?: boolean;
  skippedLabel?: string;
  /** Gets the button itself, so a star flight can start from it. */
  onClick: (button: HTMLElement) => void;
}) {
  if (skipped) {
    return (
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center">
        <CheckCircle state="skipped" />
        <span className="sr-only">{skippedLabel}</span>
      </span>
    );
  }
  const open = idle === "empty" ? `Mark ${label} done` : `Log ${label}`;
  const suffix = forName ? ` for ${forName}` : "";
  return (
    <button
      type="button"
      onClick={(event) => onClick(event.currentTarget)}
      disabled={disabled}
      aria-pressed={done}
      aria-label={`${done ? `Undo ${label}` : open}${suffix}`}
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
    >
      <CheckCircle state={done ? "done" : "open"} plus={idle === "plus"} />
    </button>
  );
}
