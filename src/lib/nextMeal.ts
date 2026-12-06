import type { MealSlot } from "@/lib/constants";
import type { TodaySlot } from "@/lib/dashboard";

// The Meal plan widget's Small size: which planned meal comes next (W4,
// decision 298). Pure and clock-free: the caller passes the browser's hour
// and minute (like useToday), never the server's. Breakfast stays "next"
// until 10 AM, Lunch until 2 PM, Dinner until 8 PM; after that the next
// meal is tomorrow's. An empty slot is skipped, and Snacks are never next.

/** The slots that can be "next", with the minute of the day each one ends being next (exclusive). */
const NEXT_SLOTS: readonly { slot: MealSlot; endsAtMinute: number }[] = [
  { slot: "Breakfast", endsAtMinute: 10 * 60 },
  { slot: "Lunch", endsAtMinute: 14 * 60 },
  { slot: "Dinner", endsAtMinute: 20 * 60 },
];

export type NextMeal = {
  day: "today" | "tomorrow";
  slot: MealSlot;
  title: string;
  recipeId: string | null;
};

/**
 * The next planned meal, or null when nothing is planned for what is left of
 * today or for tomorrow. `today` and `tomorrow` are each day's four slots
 * (`slotsForDay`), or null when no plan covers that week.
 */
export function nextMeal(
  today: TodaySlot[] | null,
  tomorrow: TodaySlot[] | null,
  hour: number,
  minute: number,
): NextMeal | null {
  const now = hour * 60 + minute;
  const pick = (slots: TodaySlot[] | null, day: NextMeal["day"], after: (endsAtMinute: number) => boolean): NextMeal | null => {
    if (!slots) return null;
    for (const { slot, endsAtMinute } of NEXT_SLOTS) {
      if (!after(endsAtMinute)) continue;
      const found = slots.find((s) => s.slot === slot);
      if (found?.title) return { day, slot, title: found.title, recipeId: found.recipeId };
    }
    return null;
  };
  return pick(today, "today", (endsAtMinute) => now < endsAtMinute) ?? pick(tomorrow, "tomorrow", () => true);
}
