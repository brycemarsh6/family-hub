// Pins the session's words and rules (weeklyPlanSessionVocabulary.ts): the
// short area names, the lines with a number or a name in them, the save error
// and the Work and Money grouping.

import { test } from "node:test";
import assert from "node:assert/strict";
import { WEEKLY_PLAN_AREA_ORDER } from "./weeklyPlanVocabulary";
import {
  WEEKLY_PLAN_QUICK_PICKS,
  WEEKLY_PLAN_SESSION_WORDS,
  openScheduledLabel,
  quickPicksFor,
  scheduleRecordError,
  scheduledByLine,
  scheduledMore,
  scheduledSummaryLine,
  taskDueLabel,
  weeklyPlanAreaButtonLabel,
  weeklyPlanAreaShortLabel,
  weeklyPlanFinishSummary,
  weeklyPlanFinishedHeading,
  weeklyPlanGroupRuns,
  weeklyPlanHistoryLine,
  weeklyPlanHistoryNotesLine,
  weeklyPlanJoinNames,
  weeklyPlanNoteSaveError,
  weeklyPlanOpenLabel,
  weeklyPlanPlannedLine,
  weeklyPlanRecommitHint,
  weeklyPlanRecommittedLine,
  weeklyPlanStepLine,
  weeklyPlanTopicNames,
  weeklyPlanTopicsLine,
  weeklyPlanWithTag,
} from "./weeklyPlanSessionVocabulary";

test("the short area labels are never empty, and financial shows Work", () => {
  for (const area of WEEKLY_PLAN_AREA_ORDER) assert.ok(weeklyPlanAreaShortLabel(area).length > 0, area);
  assert.equal(weeklyPlanAreaShortLabel("financial"), "Work");
  assert.equal(weeklyPlanAreaShortLabel("relationships"), "Relationships");
  assert.equal(weeklyPlanAreaShortLabel("health"), "Health");
});

test("names join with and", () => {
  assert.equal(weeklyPlanJoinNames(["Emily"]), "Emily");
  assert.equal(weeklyPlanJoinNames(["Emily", "Sam"]), "Emily and Sam");
  assert.equal(weeklyPlanJoinNames(["Emily", "Sam", "Alex"]), "Emily, Sam and Alex");
  assert.equal(weeklyPlanWithTag(["Emily"]), "With Emily");
});

test("the card and step lines, singular and plural", () => {
  assert.equal(weeklyPlanTopicsLine(1), "1 topic is yours this week.");
  assert.equal(weeklyPlanTopicsLine(22), "22 topics are yours this week.");
  assert.equal(weeklyPlanRecommittedLine(20, 22), "20 of 22 recommitted");
  assert.equal(weeklyPlanFinishedHeading("this"), "This week's plan");
  assert.equal(weeklyPlanFinishedHeading("next"), "Next week's plan");
  assert.equal(weeklyPlanPlannedLine("Sun, Nov 29", 20, 22), "Planned Sun, Nov 29. 20 of 22 recommitted.");
  assert.equal(weeklyPlanStepLine("Health", 2, 4), "Health: topic 2 of 4. Tap any area to jump there.");
  assert.equal(weeklyPlanAreaButtonLabel("Health", 2, 4), "Health, 2 of 4 recommitted");
  assert.equal(weeklyPlanFinishSummary(20, 22), "You recommitted to 20 of 22 topics.");
});

test("the Recommit hint names who ticks separately, with no pronoun", () => {
  assert.equal(weeklyPlanRecommitHint([], false), "I'm in for this week.");
  assert.equal(weeklyPlanRecommitHint(["Emily"], false), "I'm in for this week.");
  assert.equal(weeklyPlanRecommitHint(["Emily"], true), "I'm in for this week. (Your tick only. Emily ticks separately.)");
  assert.equal(weeklyPlanRecommitHint(["Emily", "Sam"], true), "I'm in for this week. (Your tick only. Emily and Sam tick separately.)");
});

test("the save error names the button tapped, or says try again", () => {
  assert.equal(weeklyPlanNoteSaveError("next"), "Couldn't save your notes. Your words are still here. Check your connection and tap Next again.");
  assert.equal(weeklyPlanNoteSaveError("finish"), "Couldn't save your notes. Your words are still here. Check your connection and tap Finish again.");
  assert.equal(weeklyPlanNoteSaveError(null), "Couldn't save your notes. Your words are still here. Check your connection and try again.");
});

test("the save error names Back too", () => {
  assert.equal(weeklyPlanNoteSaveError("back"), "Couldn't save your notes. Your words are still here. Check your connection and tap Back again.");
});

test("Finish's Open button names its topic", () => {
  assert.equal(weeklyPlanOpenLabel("Prayers"), "Open Prayers");
});

test("a History line shows the count, or just the total recommitted, and flags an unfinished week", () => {
  assert.equal(weeklyPlanHistoryLine(20, 22, true), "20 of 22 recommitted");
  assert.equal(weeklyPlanHistoryLine(5, null, true), "5 recommitted");
  assert.equal(weeklyPlanHistoryLine(5, 22, false), "Not finished. 5 of 22 recommitted");
  assert.equal(weeklyPlanHistoryLine(5, null, false), "Not finished. 5 recommitted");
});

test("Work & Money groups: ungrouped first, then Work, then Money, empty runs dropped", () => {
  const topics = [
    { id: "a", group: "Money" },
    { id: "b", group: "Work" },
    { id: "c", group: null },
    { id: "d", group: "Work" },
  ];
  const runs = weeklyPlanGroupRuns("financial", topics);
  assert.deepEqual(runs.map((run) => run.heading), [null, "Work", "Money"]);
  assert.deepEqual(runs.map((run) => run.topics.map((topic) => topic.id)), [["c"], ["b", "d"], ["a"]]);
  assert.deepEqual(weeklyPlanGroupRuns("financial", [topics[1]]).map((run) => run.heading), ["Work"]);
  assert.deepEqual(weeklyPlanGroupRuns("financial", []), []);
});

test("every other area is one run with no heading, order kept", () => {
  const topics = [{ group: "Work" }, { group: null }];
  const runs = weeklyPlanGroupRuns("health", topics);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].heading, null);
  assert.deepEqual(runs[0].topics, topics);
});

test("the session words carry no gendered pronoun", () => {
  const all = JSON.stringify(WEEKLY_PLAN_SESSION_WORDS) + weeklyPlanRecommitHint(["Emily"], true) + weeklyPlanWithTag(["Emily"]);
  assert.doesNotMatch(all, /\b(he|she|him|her|his|hers|they|them|their)\b/i);
});

test("topic names stay plain unless a title repeats, then the area is added", () => {
  const unique = [
    { id: "a", title: "Prayers", area: "spiritual" as const },
    { id: "b", title: "Run", area: "health" as const },
  ];
  assert.deepEqual(weeklyPlanTopicNames(unique), { a: "Prayers", b: "Run" });
  const repeated = [
    { id: "a", title: "Goals & Habits", area: "spiritual" as const },
    { id: "b", title: " goals & habits ", area: "health" as const },
    { id: "c", title: "Prayers", area: "spiritual" as const },
    { id: "d", title: "Goals & Habits", area: "financial" as const },
  ];
  const names = weeklyPlanTopicNames(repeated);
  assert.equal(names.a, "Goals & Habits (Spiritual)");
  assert.equal(names.b, " goals & habits  (Health)");
  assert.equal(names.c, "Prayers");
  assert.equal(names.d, "Goals & Habits (Work)");
});

test("the schedule words are all non-empty", () => {
  const keys = ["addEventButton", "addTaskButton", "addEventLabel", "addTaskLabel", "scheduleSheetTitle", "scheduleCancel", "scheduleEventTab", "scheduleTaskTab", "scheduledHeading", "taskDone", "quickAddHeading", "scheduleSaving", "scheduleClose", "scheduleRecordFailed"] as const;
  for (const key of keys) assert.ok(WEEKLY_PLAN_SESSION_WORDS[key].length > 0, key);
});

test("the schedule word functions put the name or number in", () => {
  assert.equal(taskDueLabel("Mon, Nov 30"), "Due Mon, Nov 30");
  assert.equal(scheduledByLine("Emily"), "Added by Emily");
  assert.equal(scheduledMore(2), "+ 2 more");
  assert.equal(scheduledSummaryLine("Call Mom", "Due Mon, Nov 30"), "Call Mom \u00b7 Due Mon, Nov 30");
  assert.equal(scheduleRecordError("Check your connection."), "It's in Calendar, but it was not added to this step. Check your connection.");
  assert.equal(openScheduledLabel("Hangout with Sam"), "Open Hangout with Sam");
});

test("quick picks show on Fun and Relationships only, with unique keys", () => {
  for (const area of ["fun", "relationships"] as const) assert.deepEqual(quickPicksFor(area), WEEKLY_PLAN_QUICK_PICKS);
  for (const area of WEEKLY_PLAN_AREA_ORDER.filter((a) => a !== "fun" && a !== "relationships")) assert.deepEqual(quickPicksFor(area), []);
  assert.equal(new Set(WEEKLY_PLAN_QUICK_PICKS.map((pick) => pick.key)).size, WEEKLY_PLAN_QUICK_PICKS.length);
  assert.deepEqual(WEEKLY_PLAN_QUICK_PICKS.map((pick) => pick.kind), ["task", "task", "event"]);
});

test("the step's section words are the ones Bryce chose", () => {
  assert.equal(WEEKLY_PLAN_SESSION_WORDS.lastWeekHeading, "Last week's check-in");
  assert.equal(WEEKLY_PLAN_SESSION_WORDS.noNotesLastWeek, "No notes last week");
  assert.equal(WEEKLY_PLAN_SESSION_WORDS.notesHint, "How did last week go?\nIdeas, brainstorms, anything to remember…");
  assert.equal(WEEKLY_PLAN_SESSION_WORDS.addHabitButton, "Habit or chore");
  assert.equal(WEEKLY_PLAN_SESSION_WORDS.addExisting, "Add one you already have");
  assert.equal(WEEKLY_PLAN_SESSION_WORDS.viewCalendar, "View calendar ›");
  assert.deepEqual([WEEKLY_PLAN_SESSION_WORDS.goalHeading, WEEKLY_PLAN_SESSION_WORDS.planHeading, WEEKLY_PLAN_SESSION_WORDS.notesHeading], ["Goal", "Plan", "Notes"]);
  assert.deepEqual([WEEKLY_PLAN_SESSION_WORDS.kindHabit, WEEKLY_PLAN_SESSION_WORDS.kindChore, WEEKLY_PLAN_SESSION_WORDS.kindTask, WEEKLY_PLAN_SESSION_WORDS.kindEvent], ["Habit", "Chore", "Task", "Event"]);
});

test("History labels the merged text Notes, and an empty overview row says No notes written", () => {
  assert.equal(weeklyPlanHistoryNotesLine("Went well.\n\nPray daily"), "Notes: Went well.\n\nPray daily");
  assert.equal(WEEKLY_PLAN_SESSION_WORDS.noNotesWritten, "No notes written.");
});
