import { HabitPicture } from "./HabitPicture";

/**
 * A labelled row of tappable ideas ("Ideas for Health"). Tapping one hands the
 * words back so the form can fill a field; it never submits anything. Neutral
 * style on purpose: nothing here is "selected". `pictures` (idea to picture id,
 * habit and chore ideas only) puts a small picture before each idea.
 */
export function IdeaChips({
  label,
  ideas,
  onPick,
  pictures,
}: {
  label: string;
  ideas: readonly string[];
  onPick: (idea: string) => void;
  pictures?: Record<string, string>;
}) {
  return (
    <div role="group" aria-label={label} className="text-sm text-muted">
      <span className="mb-2 block">{label}</span>
      <div className="flex flex-wrap gap-2">
        {ideas.map((idea) => (
          <button
            key={idea}
            type="button"
            onClick={() => onPick(idea)}
            className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-left text-sm font-medium text-muted-strong transition-colors active:bg-surface-2"
          >
            {pictures?.[idea] && <HabitPicture picture={pictures[idea]} title={idea} icon={null} kind="habit" size={24} />}
            {idea}
          </button>
        ))}
      </div>
    </div>
  );
}
