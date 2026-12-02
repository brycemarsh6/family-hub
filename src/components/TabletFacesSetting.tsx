"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { AvatarBadge } from "@/components/AvatarBadge";
import { saveTabletFaces } from "@/app/actions/tabletSettings";
import type { HouseholdPerson } from "@/lib/householdPeople";
import { TABLET_FACES_WORDS } from "@/lib/tabletFaces";

/**
 * The "Who's viewing" section of /settings/wall-tablet (mission 114): one row
 * per household person, ticked when they get a face on the tablet. Each row is
 * the whole 48px tap target. A tap shows at once and saves in the background
 * (the list of unticked people is what is stored); a failed save puts the old
 * ticks back and says so under the list. `people` is in household order.
 */
export function TabletFacesSetting({ people, hiddenIds }: { people: HouseholdPerson[]; hiddenIds: string[] }) {
  const [optimisticHidden, setOptimisticHidden] = useOptimistic(hiddenIds);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle(personId: string) {
    const next = optimisticHidden.includes(personId)
      ? optimisticHidden.filter((id) => id !== personId)
      : [...optimisticHidden, personId];
    setError(null);
    startTransition(async () => {
      setOptimisticHidden(next);
      try {
        const result = await saveTabletFaces(next);
        setError(result.error ?? null);
      } catch {
        setError(TABLET_FACES_WORDS.saveError);
      }
    });
  }

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">{TABLET_FACES_WORDS.title}</h2>
      <p className="mt-1 text-sm text-muted">{TABLET_FACES_WORDS.help}</p>

      <ul className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
        {people.map((person) => {
          const ticked = !optimisticHidden.includes(person.id);
          return (
            <li key={person.id} className="border-b border-line last:border-b-0">
              <button
                type="button"
                role="checkbox"
                aria-checked={ticked}
                onClick={() => toggle(person.id)}
                className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-base font-medium transition-colors active:bg-surface-2"
              >
                <AvatarBadge displayName={person.displayName} avatarColor={person.avatarColor} size={32} />
                <span className="min-w-0 flex-1 truncate">{person.displayName}</span>
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${
                    ticked ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface"
                  }`}
                >
                  {ticked && <Check size={16} strokeWidth={3} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-sm text-warn">
          {error}
        </p>
      )}
    </section>
  );
}
