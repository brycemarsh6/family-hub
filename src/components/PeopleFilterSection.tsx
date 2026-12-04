import { AvatarBadge } from "./AvatarBadge";
import { HABIT_FILTER_LABELS } from "@/lib/habitVocabulary";

/** The small uppercase heading over a group in a Filter sheet (Habits and To-do). */
export const FILTER_GROUP_LABEL = "mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted";

export type FilterPerson = { id: string; displayName: string; avatarColor: string };

/**
 * The People group of a Filter sheet (Habits, mission 111; To-do, mission
 * 117): one chip per person, filled when shown, outlined when hidden.
 */
export function PeopleFilterSection({
  people,
  hiddenPeople,
  onTogglePerson,
}: {
  people: FilterPerson[];
  hiddenPeople: string[];
  onTogglePerson: (id: string) => void;
}) {
  return (
    <section>
      <h3 className={FILTER_GROUP_LABEL}>{HABIT_FILTER_LABELS.people}</h3>
      <div className="flex flex-wrap gap-2">
        {people.map((person) => {
          const shown = !hiddenPeople.includes(person.id);
          return (
            <button
              key={person.id}
              type="button"
              onClick={() => onTogglePerson(person.id)}
              aria-pressed={shown}
              className={`flex min-h-11 items-center gap-2 rounded-full border py-1 pl-1.5 pr-4 text-sm font-medium transition-colors ${
                shown ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-muted"
              }`}
            >
              <AvatarBadge displayName={person.displayName} avatarColor={person.avatarColor} size={28} />
              {person.displayName}
            </button>
          );
        })}
      </div>
    </section>
  );
}
