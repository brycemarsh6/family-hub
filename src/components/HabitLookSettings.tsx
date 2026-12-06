"use client";

import { useRef, useState, useTransition } from "react";
import { saveHabitLook } from "@/app/actions/habitLook";
import { AvatarBadge } from "@/components/AvatarBadge";
import { HabitPictureSquare } from "@/components/HabitPicture";
import {
  CELEBRATION_HELP,
  CELEBRATION_SIZES,
  CELEBRATION_SIZE_LABELS,
  HABIT_LAYOUTS,
  HABIT_LAYOUT_LABELS,
  HABIT_LOOK_WORDS,
  HABIT_PICTURE_SIZES,
  HABIT_PICTURE_SIZE_LABELS,
  type HabitLook,
} from "@/lib/habits/habitLook";
import type { HouseholdLook } from "@/lib/householdPeople";

const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wide text-muted";

/** A track of equal options, one picked: the app's segmented look. */
function Segmented<T extends string>({
  label,
  options,
  labels,
  value,
  onPick,
}: {
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onPick: (next: T) => void;
}) {
  return (
    <div className="mt-5">
      <p className={LABEL_CLASS}>{label}</p>
      <div role="radiogroup" aria-label={label} className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === value}
            onClick={() => onPick(option)}
            className={`min-h-12 rounded-xl text-base font-semibold transition-colors ${option === value ? "bg-fg text-bg" : "text-fg active:bg-surface"}`}
          >
            {labels[option]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A sample habit drawn the way the picked look draws it (decorative, except the heading). */
function Preview({ look }: { look: HabitLook }) {
  const square = <HabitPictureSquare picture="make-bed" title="Make Bed" icon={null} kind="chore" size={look.pictureSize} fill={look.layout === "tiles"} />;
  return (
    <div className="mt-5">
      <h2 className={LABEL_CLASS}>{HABIT_LOOK_WORDS.preview}</h2>
      <div aria-hidden="true" className="mt-2 flex flex-col rounded-2xl bg-surface-2 p-3">
        {look.layout === "tiles" ? (
          <div className="flex w-48 flex-col items-center gap-2 self-center rounded-3xl bg-surface px-2 pb-3 pt-4 text-center">
            {square}
            <span className="text-lg font-bold">Make Bed</span>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-3xl bg-surface p-3">
            {square}
            <span className={look.layout === "bigList" ? "text-xl font-bold" : "text-base font-semibold"}>Make Bed</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The Habits look page's controls: pick a person (only when there is more than
 * one), then Layout, Picture size and Celebration, with a Preview. A tap shows at once and
 * saves in the background; a failed save puts the last saved look back and
 * says so under the controls.
 */
export function HabitLookSettings({ people, startId }: { people: Pick<HouseholdLook, "id" | "displayName" | "avatarColor" | "look">[]; startId: string }) {
  const [looks, setLooks] = useState<Record<string, HabitLook>>(() => Object.fromEntries(people.map((p) => [p.id, p.look])));
  // The last look the server confirmed per person: what a failed save goes back to, even after later quick taps.
  const confirmed = useRef<Record<string, HabitLook>>(Object.fromEntries(people.map((p) => [p.id, p.look])));
  // Each person's save count: a reply that is not the latest save for that person never changes what is shown.
  const saves = useRef<Record<string, number>>({});
  const [personId, setPersonId] = useState(startId);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const look = looks[personId];

  function choose(next: HabitLook) {
    const id = personId;
    const mine = (saves.current[id] ?? 0) + 1;
    saves.current[id] = mine;
    setError(null);
    setLooks((all) => ({ ...all, [id]: next }));
    startTransition(async () => {
      const latest = () => saves.current[id] === mine;
      try {
        const result = await saveHabitLook(id, next.layout, next.pictureSize, next.celebration);
        if ("error" in result) {
          if (!latest()) return;
          setLooks((all) => ({ ...all, [id]: confirmed.current[id] }));
          setError(result.error);
        } else {
          confirmed.current[id] = next;
        }
      } catch {
        if (!latest()) return;
        setLooks((all) => ({ ...all, [id]: confirmed.current[id] }));
        setError(HABIT_LOOK_WORDS.failed);
      }
    });
  }

  return (
    <div className="mt-2">
      {people.length > 1 && (
        <div className="mt-5">
          <p className={LABEL_CLASS}>{HABIT_LOOK_WORDS.person}</p>
          <div role="radiogroup" aria-label={HABIT_LOOK_WORDS.person} className="mt-2 flex flex-wrap gap-2">
            {people.map((person) => (
              <button
                key={person.id}
                type="button"
                role="radio"
                aria-checked={person.id === personId}
                onClick={() => setPersonId(person.id)}
                className={`flex min-h-14 items-center gap-2 rounded-full bg-surface-2 pr-4 text-base font-semibold ${person.id === personId ? "ring-3 ring-inset ring-fg" : ""}`}
              >
                <AvatarBadge displayName={person.displayName} avatarColor={person.avatarColor} size={40} className="ml-2" />
                {person.displayName}
              </button>
            ))}
          </div>
        </div>
      )}

      <Segmented
        label={HABIT_LOOK_WORDS.layout}
        options={HABIT_LAYOUTS}
        labels={HABIT_LAYOUT_LABELS}
        value={look.layout}
        onPick={(layout) => choose({ ...look, layout })}
      />
      <Segmented
        label={HABIT_LOOK_WORDS.pictureSize}
        options={HABIT_PICTURE_SIZES}
        labels={HABIT_PICTURE_SIZE_LABELS}
        value={look.pictureSize}
        onPick={(pictureSize) => choose({ ...look, pictureSize })}
      />
      <Segmented
        label={HABIT_LOOK_WORDS.celebration}
        options={CELEBRATION_SIZES}
        labels={CELEBRATION_SIZE_LABELS}
        value={look.celebration}
        onPick={(celebration) => choose({ ...look, celebration })}
      />
      <p className="mt-2 text-sm text-muted">{CELEBRATION_HELP[look.celebration]}</p>

      {error && (
        <p role="alert" className="mt-3 text-sm text-warn">
          {error}
        </p>
      )}

      <Preview look={look} />
    </div>
  );
}
