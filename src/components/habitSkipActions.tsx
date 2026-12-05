import { SkipForward, Undo2 } from "lucide-react";
import type { SwipeAction } from "./SwipeActions";
import type { HabitRowView } from "@/lib/habitsRead";
import { dayOfWeek } from "@/lib/householdDate";
import { FULL_DAY_NAMES } from "@/lib/mealPlanDates";

/**
 * A Today row's swipe actions: "Undo skip" on a row skipped today, "Skip today"
 * (on a carried row "Skip Thursday", the missed day, decision 89) on an open
 * one, none on a past day, a checked row or a row skipped for the week, and
 * none on an hours row (decision 189: it tracks hours, the server refuses a
 * skip). One builder for the List row and the Big list row.
 */
export function habitSkipActions(
  row: Pick<HabitRowView, "title" | "skippedToday" | "skippedThisWeek" | "doneToday" | "carriedFrom" | "hours">,
  { readOnly, onSkip, onUnskip }: { readOnly: boolean; onSkip: () => void; onUnskip: () => void },
): SwipeAction[] {
  if (readOnly || row.hours) {
    // Nothing to swipe on a past day, and an hours row has no skip.
    return [];
  }
  if (row.skippedToday) {
    return [
      {
        label: "Undo skip",
        accessibleLabel: `Undo skip for ${row.title}`,
        icon: <Undo2 aria-hidden="true" size={18} />,
        onAction: onUnskip,
        tone: "neutral",
      },
    ];
  }
  if (!row.doneToday && !row.skippedThisWeek) {
    // A carried row stands for a missed day: its skip is for that day, not today.
    const when = row.carriedFrom ? FULL_DAY_NAMES[dayOfWeek(row.carriedFrom)] : "today";
    return [
      {
        label: `Skip ${when}`,
        accessibleLabel: `Skip ${row.title} ${row.carriedFrom ? `for ${when}` : "today"}`,
        icon: <SkipForward aria-hidden="true" size={18} />,
        onAction: onSkip,
        tone: "neutral",
      },
    ];
  }
  return [];
}
