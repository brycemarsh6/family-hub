// The Meals step's words (mission 98): the links, the prep button and the prep
// sheet. The week itself, its slot sheet and the event form keep their own
// words (WeekCard, SlotEditSheet, EventForm). The three links' labels come from
// `navLabelForPath` (the drawer's words), so only their paths live here.
// Pure: no db, no React.

import { dayOfWeek, parseDateParam } from "./householdDate";
import { SHORT_DAY_NAMES } from "./mealPlanDates";

export const WEEKLY_PLAN_MEALS_WORDS = {
  planPrepButton: "Plan when to prep",
  whichMeals: "Which meals?",
  nextButton: "Next",
  noMeals: "Add a meal first.",
  openPrep: "Open",
  closeSheet: "Close without saving",
  closeButton: "Close",
  savingPrep: "Saving…",
  recordFailed: "Check your connection.",
  saveFailed: "Couldn't save that meal. Check your connection and try again.",
} as const;

/** Where the three links go. */
export const WEEKLY_PLAN_MEALS_LINKS = {
  inventory: "/kitchen/inventory",
  expiring: "/kitchen/expiring",
  recipes: "/kitchen/cooking/recipes",
} as const;

/** Under a meal that already has a prep time: "Prep set: Mon, Nov 30, 2:00 PM" (the label is the server's). */
export function prepSetLine(whenLabel: string): string {
  return `Prep set: ${whenLabel}`;
}

/** When the event saved but the step could not record it, the action's own words follow. */
export function prepRecordError(actionError: string): string {
  return `The prep is in Calendar, but it was not added to this list. ${actionError}`;
}

/** The prep's link to its event: "Open Prep: Tacos", for a screen reader (the button itself reads "Open"). */
export function openPrepLabel(title: string): string {
  return `Open ${title}`;
}

/** A meal's day and slot in the prep pick list: "Mon dinner". `dateKey` is "YYYY-MM-DD"; an unreadable key gives just the slot. */
export function prepChoiceDayLabel(dateKey: string, slot: string): string {
  const date = parseDateParam(dateKey);
  const slotWord = slot.toLowerCase();
  return date ? `${SHORT_DAY_NAMES[dayOfWeek(date)]} ${slotWord}` : slotWord;
}
