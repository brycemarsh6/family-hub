// The quick-pick words for a meal that is not a recipe (mission 98). The one
// list: the Meal Plan's slot sheet and the Weekly Planning prep list both read
// it, so "no prep needed" can never drift from "a quick pick".
//
// Real-life frequent answers, one tap each: in SlotEditSheet a quick-pick tap
// IS the save, no second confirmation. Free text still needs a deliberate Save
// tap, since "review before it lands" applies to anything not chosen from a
// fixed list.
export const MEAL_PRESETS = ["Leftovers", "Takeout", "Eating out"] as const;
