import { MEAL_SLOTS, toMealSlot, type MealSlot } from "./constants";
import { addCalendarDays, calendarDaysBetween, formatCalendarDate, parseDateParam, storedMealSunday, type CalendarDate } from "./householdDate";
import { MEAL_PRESETS } from "./mealPresets";

// The Meals step's rules (mission 98). Pure: no db, no zone, no clock.
// Weekly Planning weeks run Monday to Sunday; the Meal Plan stores Sunday to
// Saturday weeks (`MealPlanEntry.dayOffset` 0 is Sunday). This file is a
// Monday to Sunday VIEW over the stored weeks: no stored meal ever moves, a
// planning week simply reads Monday to Saturday from one stored week and its
// Sunday from the next.

export type MealWeekDay = {
  date: CalendarDate;
  dateKey: string;
  /** The stored Meal Plan week this day lives in (its Sunday). */
  sunday: CalendarDate;
  /** The day's `dayOffset` in that stored week, 0 (Sunday) to 6. */
  storedOffset: number;
};

/** The seven days of a planning week, Monday first, each with where the Meal Plan stores it. */
export function mealWeekDays(monday: CalendarDate): MealWeekDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addCalendarDays(monday, index);
    const sunday = storedMealSunday(date);
    return { date, dateKey: formatCalendarDate(date), sunday, storedOffset: calendarDaysBetween(sunday, date) };
  });
}

export type MealEntry = { id: string; dayOffset: number; slot: string; title: string; recipeId: string | null };

/**
 * The planning week's entries from the stored weeks that were found, renumbered
 * so `dayOffset` 0 is Monday and 6 is Sunday. Entries on other days of those
 * stored weeks (the Sunday before Monday, say) are dropped; a week with no plan
 * simply contributes nothing.
 */
export function stitchMealWeek(monday: CalendarDate, plans: { sunday: CalendarDate; entries: readonly MealEntry[] }[]): MealEntry[] {
  const out: MealEntry[] = [];
  mealWeekDays(monday).forEach((day, dayOffset) => {
    for (const plan of plans) {
      if (calendarDaysBetween(plan.sunday, day.sunday) !== 0) continue;
      for (const entry of plan.entries) {
        if (entry.dayOffset === day.storedOffset) out.push({ ...entry, dayOffset });
      }
    }
  });
  return out;
}

/** One meal's key in a prep: "2026-11-30:Dinner". */
export function mealKey(dateKey: string, slot: string): string {
  return `${dateKey}:${slot}`;
}

const MAX_MEAL_KEYS = 28;

/** A submitted list of meal keys: 1 to 28 unique strings, each a real day of that planning week plus a real slot. Null otherwise. */
export function parseMealKeys(raw: unknown, monday: CalendarDate): string[] | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > MAX_MEAL_KEYS) return null;
  const days = new Set(mealWeekDays(monday).map((day) => day.dateKey));
  const seen = new Set<string>();
  for (const key of raw) {
    if (typeof key !== "string") return null;
    const cut = key.indexOf(":");
    if (cut < 0) return null;
    const dateKey = key.slice(0, cut);
    const slot = toMealSlot(key.slice(cut + 1));
    const date = parseDateParam(dateKey);
    if (!slot || !date || !days.has(dateKey) || formatCalendarDate(date) !== dateKey) return null;
    if (mealKey(dateKey, slot) !== key || seen.has(key)) return null;
    seen.add(key);
  }
  return [...seen];
}

/** A prep's meal keys as stored: one per line (a text column, never a Postgres list). */
export function storeMealKeys(keys: readonly string[]): string {
  return keys.join("\n");
}

/** The keys back from storage. Empty or junk reads as none; only well-formed keys ("YYYY-MM-DD:Slot") are kept. */
export function readStoredMealKeys(text: string): string[] {
  if (typeof text !== "string") return [];
  const out: string[] = [];
  for (const line of text.split("\n")) {
    const cut = line.indexOf(":");
    if (cut < 0) continue;
    const dateKey = line.slice(0, cut);
    const slot = toMealSlot(line.slice(cut + 1));
    const date = parseDateParam(dateKey);
    if (!slot || !date || formatCalendarDate(date) !== dateKey || mealKey(dateKey, slot) !== line) continue;
    out.push(line);
  }
  return out;
}

export type PrepChoice = { mealKey: string; dateKey: string; dayOffset: number; slot: MealSlot; title: string };

/** True for a quick pick (Leftovers, Takeout, Eating out) in any case: nothing to prep. */
function isPreset(title: string): boolean {
  const lower = title.trim().toLowerCase();
  return MEAL_PRESETS.some((preset) => preset.toLowerCase() === lower);
}

/** The meals worth prepping: every entry that is not a quick pick, by day then slot order. `entries` are Monday-numbered. */
export function prepChoices(entries: readonly MealEntry[], monday: CalendarDate): PrepChoice[] {
  const days = mealWeekDays(monday);
  const out: PrepChoice[] = [];
  for (const entry of entries) {
    const slot = toMealSlot(entry.slot);
    const day = days[entry.dayOffset];
    if (!slot || !day || isPreset(entry.title)) continue;
    out.push({ mealKey: mealKey(day.dateKey, slot), dateKey: day.dateKey, dayOffset: entry.dayOffset, slot, title: entry.title.trim() });
  }
  return out.sort((a, b) => a.dayOffset - b.dayOffset || MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot));
}

/** The calendar event title for a prep: "Prep: Tacos, Soup". */
export function prepTitle(titles: readonly string[]): string {
  return `Prep: ${titles.join(", ")}`;
}

/** The prep starts at 2 PM (Bryce's call, mission 98). */
export const PREP_START_HOUR = 14;

/** The day a prep starts on: the earliest day among the picked meals ("YYYY-MM-DD"), or null when none are picked. */
export function prepDefaultDay(picked: readonly PrepChoice[]): string | null {
  let earliest: PrepChoice | null = null;
  for (const choice of picked) {
    if (!earliest || choice.dayOffset < earliest.dayOffset) earliest = choice;
  }
  return earliest ? earliest.dateKey : null;
}
