import { ONGOING_LABEL, PERIOD_LABELS, type HabitPeriod, type LifeArea } from "./goalVocabulary";
import { formatMeasure } from "./goalsProgress";
import { toTimeUnit, unitFor, type TimeUnit } from "./habitHoursVocabulary";
import type { HabitTargetView } from "./habitTarget";
import { formatTime, timeAWeek, timeUnitWord } from "./habitsHours";
import { formatShortCalendarDate, formatWeekTitle, type CalendarDate } from "./householdDate";
import { WEEKLY_PLAN_AREA_ORDER } from "./weeklyPlanVocabulary";

// The words Weekly Planning build 3 shows when a step links goals and habits
// (mission 97). Pure: no db, no React, so a client component may import it.
// Target and number wording is reused from Plans & Goals and Habits & Chores
// (`timeAWeek`, `PERIOD_LABELS`, `formatMeasure`, `formatWeekTitle`); only the
// joins between them are written here. No word uses a gendered pronoun.

/** Plain words. The "+" on the add buttons is a Lucide Plus icon beside the word, not part of it (DESIGN.md: icons are Lucide only). */
export const WEEKLY_PLAN_LINK_WORDS = {
  addGoal: "Link a goal",
  pickGoalTitle: "Add a goal",
  pickPlanTitle: "Add a plan",
  done: "Done",
  otherAreas: "Other areas",
  noGoals: "No goals yet. Make one here.",
  noHabits: "No habits yet. Make one here.",
  remove: "Remove",
  saveError: "Couldn't save that change. Check your connection and try again.",
  // Build 4 (mission 100): making and changing goals and plans in the step.
  newGoal: "+ New goal",
  newPlan: "+ New plan",
  newGoalTitle: "New goal",
  newPlanTitle: "New habit or chore",
  editGoalTitle: "Edit goal",
  cancel: "Cancel",
  log: "Log",
  newThisWeek: "New this week",
  editEverything: "Edit everything",
  save: "Save",
  /** The sheets' own close controls and states, so no step component types a word. */
  closeLabel: "Close",
  close: "Close",
  loading: "Loading",
  saving: "Saving…",
  /** A sheet's data could not be fetched (Bryce, 2026-11-29). A refused load keeps the server's own words. */
  loadError: "Couldn't load that. Try again.",
  /** A goal or plan was made, but linking it to the topic failed. */
  linkedButFailed: "Saved, but it couldn't be added to this topic. Add it from the list.",
} as const;

export { ONGOING_LABEL };

/** "time" for one, else "times". The one plural for a count of checks. */
export function timesUnit(count: number): "time" | "times" {
  return count === 1 ? "time" : "times";
}

/** The label above the target sheet's stepper: "Times a week", "Times a month", "Hours a week", "Minutes a week". A daily habit has no stepper, so no label. */
export function targetFieldLabel(target: HabitTargetView): string {
  return target.track === "hours" ? `${target.timeUnit === "minutes" ? "Minutes" : "Hours"} ${PERIOD_LABELS.week}` : `Times ${PERIOD_LABELS[target.period]}`;
}

/** The stepper's unit as one phrase after the number, so "3 times a week" reads as one: "time a week", "times a month", "hours a week", "min a week". `value` is as the stepper shows it (whole hours, or minutes). */
export function targetStepperUnit(value: number, target: HabitTargetView): string {
  if (target.track === "hours" && target.timeUnit === "minutes") return `min ${PERIOD_LABELS.week}`;
  return target.track === "hours" ? `${unitFor(value * 60)} ${PERIOD_LABELS.week}` : `${timesUnit(value)} ${PERIOD_LABELS[target.period]}`;
}

/** The target sheet's note under the stepper: "Was 10. This stays the target every week until you change it." A monthly habit says "every month". `old` is the number as the stepper shows it ("10", "6½"). */
export function targetWas(old: string, period: HabitPeriod): string {
  return `Was ${old}. This stays the target every ${period === "month" ? "month" : "week"} until you change it.`;
}

/** A goal's date on a card: "By Dec 31", or "Ongoing" with no date. */
export function goalDateLabel(targetDate: CalendarDate | null): string {
  return targetDate === null ? ONGOING_LABEL : `By ${formatShortCalendarDate(targetDate)}`;
}

/** The accessible name of a card's progress bar: "Follow up calls progress". */
export function linkProgressLabel(title: string): string {
  return `${title} progress`;
}

/** The accessible name of a card's Remove action: "Remove Follow up calls". */
export function linkRemoveLabel(title: string): string {
  return `${WEEKLY_PLAN_LINK_WORDS.remove} ${title}`;
}

/** A goal's number: "1 of 3 sales", "$500 of $3K". A falling goal (start above target) reads like its Plans & Goals card: "180 lb · now 190 lb". `formatMeasure` writes the target with its unit; the current value drops a trailing unit. */
export function goalNumberLine(start: number, current: number, target: number, unit: string): string {
  if (start > target) return `${formatMeasure(target, unit)} · now ${formatMeasure(current, unit)}`;
  const now = formatMeasure(current, unit);
  const bare = unit === "$" ? now : now.slice(0, now.length - unit.length - 1);
  return `${bare} of ${formatMeasure(target, unit)}`;
}

/** What a habit asks for: "10 hours a week" (hours habit), "120 min a week" (minutes habit; `timeUnit` left off reads as hours), "Every day", "3 times a week", "1 time a month". */
export function habitTargetText(target: { weeklyMinutes: number | null; timeUnit?: TimeUnit; timesPerPeriod: number; period: HabitPeriod }): string {
  if (target.weeklyMinutes !== null) return timeAWeek(target.weeklyMinutes, toTimeUnit(target.timeUnit));
  if (target.period === "day") return PERIOD_LABELS.day;
  return `${target.timesPerPeriod} ${timesUnit(target.timesPerPeriod)} ${PERIOD_LABELS[target.period]}`;
}

/** A time habit's result with no "this week" or "last week" after it: "6½ of 10 hours", "45 of 120 min". */
export function hoursResultText(doneMinutes: number, targetMinutes: number, unit: TimeUnit = "hours"): string {
  return `${formatTime(doneMinutes, unit)} of ${formatTime(targetMinutes, unit)} ${timeUnitWord(targetMinutes, unit)}`;
}

/** A checks habit's result: "3 of 3". */
export function checksResultText(count: number, target: number): string {
  return `${count} of ${target}`;
}

/** A result in the habit's own week now: "2 of 10 hours this week". */
export function thisWeekText(resultText: string): string {
  return `${resultText} this week`;
}

/** Last week's result with its dates: "Last week (Nov 22 to 28): 6½ of 10 hours". `weekStart` is the Monday that opened the Habits & Chores week; `formatWeekTitle` writes the range, and a month change reads "Nov 29 to Dec 5". */
export function lastWeekLine(weekStart: CalendarDate, currentYear: number, resultText: string): string {
  return `Last week (${formatWeekTitle(weekStart, currentYear)}): ${resultText}`;
}

/** A monthly habit's month so far: "2 of 4 this month". */
export function thisMonthLine(count: number, target: number): string {
  return `${count} of ${target} this month`;
}

/** One line of This week's plan: "Follow up calls: 2 of 10 hours this week". */
export function summaryLine(title: string, resultText: string): string {
  return `${title}: ${resultText}`;
}

/** The picker's note on a habit that sits under a goal: `Under "3 sales this month"`. */
export function underGoalLine(goalTitle: string): string {
  return `Under "${goalTitle}"`;
}

/** The picker's small line: a lead and a detail, "Health · 4 times a week", "Spiritual · Ongoing", "10 hours a week · Under ...". */
export function pickerAreaLine(lead: string, detail: string): string {
  return `${lead} · ${detail}`;
}

/**
 * The picker's two groups: the topic's own area first, then "Other areas" in
 * `WEEKLY_PLAN_AREA_ORDER`, an item with no area (or one not in the list) last.
 * Each group keeps the order given.
 */
export function pickerSections<T extends { area: LifeArea | null }>(topicArea: LifeArea, items: readonly T[]): { topic: T[]; other: T[] } {
  const rank = (item: T): number => {
    const index = item.area === null ? -1 : WEEKLY_PLAN_AREA_ORDER.indexOf(item.area);
    return index < 0 ? WEEKLY_PLAN_AREA_ORDER.length : index;
  };
  const topic = items.filter((item) => item.area === topicArea);
  const other = items.filter((item) => item.area !== topicArea).map((item, order) => ({ item, order }));
  other.sort((a, b) => rank(a.item) - rank(b.item) || a.order - b.order);
  return { topic, other: other.map((entry) => entry.item) };
}
