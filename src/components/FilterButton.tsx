import { ListFilter } from "lucide-react";
import { filterButtonLabel } from "@/lib/habitVocabulary";

/**
 * The Filter pill (Habits' bar, mission 53; To-do's title row, mission 117):
 * filled when something is narrowed, with the count in its label.
 */
export function FilterButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold ${
        count > 0 ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface"
      }`}
    >
      <ListFilter aria-hidden="true" size={18} />
      {filterButtonLabel(count)}
    </button>
  );
}
