// The quick-pick words for a meal that is not a recipe (mission 98). The one
// list: the Meal Plan's slot sheet and the Weekly Planning prep list both read
// it, so "no prep needed" can never drift from "a quick pick". SlotEditSheet
// moves to it in C2a.
export const MEAL_PRESETS = ["Leftovers", "Takeout", "Eating out"] as const;
