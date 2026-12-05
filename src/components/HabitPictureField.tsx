import { forwardRef } from "react";
import { Field } from "./HabitFormFields";
import { HabitPicture } from "./HabitPicture";
import { HABIT_NO_PICTURE, HABIT_PICTURES } from "@/lib/habits/habitPictures";
import { matchPicture, pictureFor } from "@/lib/habits/pictureFor";
import type { HabitKind } from "@/lib/habitVocabulary";

/** The why line under the current picture, by what the saved value is. */
function whyLine(picture: string | null, matched: boolean): string {
  if (picture === HABIT_NO_PICTURE) return "No picture: it keeps the outline icon.";
  if (picture !== null) return "You picked this. It stays if you rename it.";
  return matched ? "Matched from the name. Changes if you rename it." : "No picture matches the name yet. It shows the outline icon.";
}

/**
 * The form's "Picture" row: the habit's picture in a 72px square (the outline
 * icon when there is none), its label, why it is that one, and a Change
 * button that opens the picker. The ref is the Change button, so the picker
 * can hand focus back to it.
 */
export const HabitPictureField = forwardRef<
  HTMLButtonElement,
  { title: string; icon: string | null; kind: HabitKind; picture: string | null; onChange: () => void }
>(function HabitPictureField({ title, icon, kind, picture, onChange }, ref) {
  const shown = pictureFor({ picture, title });
  const label = shown === null ? "Outline icon" : (HABIT_PICTURES.find((p) => p.id === shown)?.label ?? "Outline icon");
  return (
    <Field label="Picture">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <HabitPicture picture={picture} title={title} icon={icon} kind={kind} size={48} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-base font-medium">{label}</span>
          <span className="text-[0.8125rem] text-muted">{whyLine(picture, matchPicture(title) !== null)}</span>
        </div>
        <button
          ref={ref}
          type="button"
          onClick={onChange}
          className="flex min-h-12 shrink-0 items-center justify-center rounded-full border border-line bg-surface px-4 text-sm font-semibold text-fg active:bg-surface-2"
        >
          Change
        </button>
      </div>
    </Field>
  );
});
