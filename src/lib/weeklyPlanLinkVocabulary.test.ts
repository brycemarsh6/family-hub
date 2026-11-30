// Pins weeklyPlanLinkVocabulary.ts: the words and lines build 3 shows, with the
// exact strings from the approved mock.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WEEKLY_PLAN_LINK_WORDS,
  ONGOING_LABEL,
  checksResultText,
  goalDateLabel,
  goalNumberLine,
  linkProgressLabel,
  linkRemoveLabel,
  habitTargetText,
  hoursResultText,
  lastWeekLine,
  pickerSections,
  pickerAreaLine,
  summaryLine,
  targetWas,
  thisMonthLine,
  thisWeekText,
  underGoalLine,
} from "./weeklyPlanLinkVocabulary";
import { formatHours } from "./habitsHours";

test("the plain words are the mock's", () => {
  assert.deepEqual(WEEKLY_PLAN_LINK_WORDS, {
    goalsHeading: "Goals",
    plansHeading: "Plans",
    addGoal: "Add goal",
    addPlan: "Add plan",
    pickGoalTitle: "Add a goal",
    pickPlanTitle: "Add a plan",
    done: "Done",
    otherAreas: "Other areas",
    noGoals: "No goals yet. Make one here.",
    noHabits: "No habits yet. Make one here.",
    remove: "Remove",
    saveError: "Couldn't save that change. Check your connection and try again.",
    newGoal: "+ New goal",
    newPlan: "+ New plan",
    newGoalTitle: "New goal",
    newPlanTitle: "New plan",
    editGoalTitle: "Edit goal",
    cancel: "Cancel",
    forLabel: "For",
    onItsOwn: "On its own",
    log: "Log",
    planForGoal: "+ Plan for this goal",
    newThisWeek: "New this week",
    editEverything: "Edit everything",
    save: "Save",
    linkedButFailed: "Saved, but it couldn't be added to this topic. Add it from the list.",
  });
});

test("a goal's date reads By Dec 31, or Ongoing", () => {
  assert.equal(goalDateLabel({ year: 2026, month: 12, day: 31 }), "By Dec 31");
  assert.equal(goalDateLabel({ year: 2027, month: 4, day: 12 }), "By Apr 12");
  assert.equal(goalDateLabel(null), "Ongoing");
  assert.equal(ONGOING_LABEL, "Ongoing");
});

test("a goal's number reads 1 of 3 sales, and keeps the dollar rule", () => {
  assert.equal(goalNumberLine(0, 1, 3, "sales"), "1 of 3 sales");
  assert.equal(goalNumberLine(0, 0, 3, "sales"), "0 of 3 sales");
  assert.equal(goalNumberLine(0, 2.5, 10, "miles"), "2.5 of 10 miles");
  assert.equal(goalNumberLine(0, 500, 3000, "$"), "$500 of $3K");
});

test("a falling goal's number reads like its Plans & Goals card", () => {
  assert.equal(goalNumberLine(200, 190, 180, "lb"), "180 lb · now 190 lb");
});

test("the progress and remove names carry the card's title", () => {
  assert.equal(linkProgressLabel("Follow up calls"), "Follow up calls progress");
  assert.equal(linkRemoveLabel("Follow up calls"), "Remove Follow up calls");
});

test("a habit's target reuses the hours and period words", () => {
  const base = { weeklyMinutes: null, timesPerPeriod: 1, period: "day" } as const;
  assert.equal(habitTargetText({ ...base, weeklyMinutes: 600 }), "10 hours a week");
  assert.equal(habitTargetText({ ...base, weeklyMinutes: 60 }), "1 hour a week");
  assert.equal(habitTargetText(base), "Every day");
  assert.equal(habitTargetText({ ...base, timesPerPeriod: 3, period: "week" }), "3 times a week");
  assert.equal(habitTargetText({ ...base, timesPerPeriod: 1, period: "week" }), "1 time a week");
  assert.equal(habitTargetText({ ...base, timesPerPeriod: 4, period: "month" }), "4 times a month");
});

test("results read 6½ of 10 hours and 3 of 3", () => {
  assert.equal(hoursResultText(390, 600), "6½ of 10 hours");
  assert.equal(hoursResultText(0, 60), "0 of 1 hour");
  assert.equal(checksResultText(3, 3), "3 of 3");
  assert.equal(thisWeekText(hoursResultText(120, 600)), "2 of 10 hours this week");
});

test("last week shows its dates, even across a month or a year", () => {
  assert.equal(lastWeekLine({ year: 2026, month: 11, day: 22 }, 2026, "6½ of 10 hours"), "Last week (Nov 22 to 28): 6½ of 10 hours");
  assert.equal(lastWeekLine({ year: 2026, month: 11, day: 22 }, 2026, "3 of 3"), "Last week (Nov 22 to 28): 3 of 3");
  assert.equal(lastWeekLine({ year: 2026, month: 11, day: 29 }, 2026, "3 of 3"), "Last week (Nov 29 to Dec 5): 3 of 3");
  assert.equal(lastWeekLine({ year: 2026, month: 12, day: 27 }, 2026, "1 of 2"), "Last week (Dec 27 to Jan 2, 2027): 1 of 2");
});

test("the month, summary, under-goal and picker lines", () => {
  assert.equal(thisMonthLine(2, 4), "2 of 4 this month");
  assert.equal(summaryLine("Follow up calls", thisWeekText(hoursResultText(120, 600))), "Follow up calls: 2 of 10 hours this week");
  assert.equal(summaryLine("Update the CRM", thisWeekText(checksResultText(1, 3))), "Update the CRM: 1 of 3 this week");
  assert.equal(underGoalLine("3 sales this month"), 'Under "3 sales this month"');
  assert.equal(pickerAreaLine("Health", "4 times a week"), "Health · 4 times a week");
  assert.equal(pickerAreaLine("Spiritual", goalDateLabel(null)), "Spiritual · Ongoing");
  assert.equal(pickerAreaLine("10 hours a week", underGoalLine("3 sales this month")), '10 hours a week · Under "3 sales this month"');
});

test("the picker puts the topic's area first, then the others in agenda order, no-area last", () => {
  const items = [
    { id: "a", area: "relationships" as const },
    { id: "b", area: null },
    { id: "c", area: "health" as const },
    { id: "d", area: "spiritual" as const },
    { id: "e", area: "health" as const },
    { id: "f", area: "growth" as const },
    { id: "g", area: null },
  ];
  const sections = pickerSections("health", items);
  assert.deepEqual(sections.topic.map((item) => item.id), ["c", "e"]);
  assert.deepEqual(sections.other.map((item) => item.id), ["d", "f", "a", "b", "g"]);
  assert.deepEqual(pickerSections("fun", []), { topic: [], other: [] });
});

test("the target sheet's note carries the old number and says it stays every week", () => {
  assert.equal(targetWas("10"), "Was 10. This stays the target every week until you change it.");
  assert.equal(targetWas("6½"), "Was 6½. This stays the target every week until you change it.");
  assert.equal(targetWas(formatHours(390)), "Was 6½. This stays the target every week until you change it.");
});
