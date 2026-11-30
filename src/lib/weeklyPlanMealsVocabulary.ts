// The Meals step's words (mission 98): the links, the prep button and the prep
// sheet. The week itself, its slot sheet and the event form keep their own
// words (WeekCard, SlotEditSheet, EventForm). Pure: no db, no React.

export const WEEKLY_PLAN_MEALS_WORDS = {
  inventoryLink: "Inventory",
  expiringLink: "Expiring",
  recipesLink: "Recipes",
  planPrepButton: "Plan when to prep",
  whichMeals: "Which meals?",
  nextButton: "Next",
  noMeals: "Add a meal first.",
  openPrep: "Open",
  closeSheet: "Close without saving",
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
