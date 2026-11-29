// Pins Weekly Planning's vocabulary (weeklyPlanVocabulary.ts): the suggested
// list's shape and order, the narrower, and the setup count line.

import { test } from "node:test";
import assert from "node:assert/strict";
import { toLifeArea } from "./goalVocabulary";
import {
  WEEKLY_PLAN_AREA_ORDER,
  WEEKLY_PLAN_SHARING_HINTS,
  WEEKLY_PLAN_SHARING_LABELS,
  WEEKLY_PLAN_TEMPLATE,
  WEEKLY_PLAN_NOTE_MAX,
  WEEKLY_PLAN_AREA_SHORT_LABELS,
  weeklyPlanAreaButtonLabel,
  weeklyPlanAreaShortLabel,
  weeklyPlanFinishSummary,
  weeklyPlanFinishedHeading,
  weeklyPlanHistoryLine,
  weeklyPlanJoinNames,
  weeklyPlanNoteSaveError,
  weeklyPlanPlannedLine,
  weeklyPlanPlanHint,
  weeklyPlanRecommitHint,
  weeklyPlanRecommittedLine,
  weeklyPlanStepLine,
  weeklyPlanTopicsLine,
  weeklyPlanWithTag,
  toWeeklyPlanSharing,
  toWeeklyPlanTopicKind,
  weeklyPlanArchivedHeading,
  weeklyPlanRestoreLabel,
  weeklyPlanSetupCount,
} from "./weeklyPlanVocabulary";

test("the suggested list has 37 topics, 10 of them for one person", () => {
  assert.equal(WEEKLY_PLAN_TEMPLATE.length, 37);
  assert.equal(WEEKLY_PLAN_TEMPLATE.filter((topic) => topic.who === "one").length, 10);
});

test("every template key is unique", () => {
  const keys = WEEKLY_PLAN_TEMPLATE.map((topic) => topic.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(keys.includes("spiritual-goals-habits"));
  assert.ok(keys.includes("health-goals-habits"));
});

test("every template area is a LifeArea and every title fits", () => {
  for (const topic of WEEKLY_PLAN_TEMPLATE) {
    assert.equal(toLifeArea(topic.area), topic.area, topic.key);
    assert.ok(topic.title.length > 0 && topic.title.length <= 60, topic.key);
  }
});

test("the template runs in the area order, each area in one block", () => {
  const seen: string[] = [];
  for (const topic of WEEKLY_PLAN_TEMPLATE) if (seen[seen.length - 1] !== topic.area) seen.push(topic.area);
  assert.deepEqual(seen, [...WEEKLY_PLAN_AREA_ORDER]);
});

test("only Work & Money topics carry a group, Work before Money", () => {
  const grouped = WEEKLY_PLAN_TEMPLATE.filter((topic) => topic.group);
  assert.ok(grouped.every((topic) => topic.area === "financial"));
  assert.equal(grouped.length, 14);
  assert.equal(grouped.findIndex((topic) => topic.group === "Money"), 10);
});

test("the sharing narrower repairs anything unknown to the private reading", () => {
  assert.equal(toWeeklyPlanSharing("together"), "together");
  assert.equal(toWeeklyPlanSharing("each"), "each");
  assert.equal(toWeeklyPlanSharing("everyone"), "each");
  assert.equal(toWeeklyPlanSharing(undefined), "each");
});

test("the sharing words and hints are Bryce's", () => {
  assert.deepEqual(WEEKLY_PLAN_SHARING_LABELS, { together: "Together", each: "Separate" });
  assert.equal(WEEKLY_PLAN_SHARING_HINTS.each, "Separate: each person's notes are private.");
  assert.equal(WEEKLY_PLAN_SHARING_HINTS.together, "Together: one set of notes you both see and edit.");
});

test("the setup line and archived heading are computed", () => {
  assert.equal(weeklyPlanSetupCount(), "37 topics in 6 areas. You can change any of them after.");
  assert.equal(weeklyPlanArchivedHeading(3), "Archived (3)");
});

test("the restore button names its topic", () => {
  assert.equal(weeklyPlanRestoreLabel("Prayers"), "Restore Prayers");
});

test("the kind narrower knows notes and returns null for anything else", () => {
  assert.equal(toWeeklyPlanTopicKind("notes"), "notes");
  assert.equal(toWeeklyPlanTopicKind("habits"), null);
  assert.equal(toWeeklyPlanTopicKind(undefined), null);
});

test("a note box holds 2000 characters", () => {
  assert.equal(WEEKLY_PLAN_NOTE_MAX, 2000);
});

test("the short area labels cover all six areas", () => {
  assert.equal(Object.keys(WEEKLY_PLAN_AREA_SHORT_LABELS).length, WEEKLY_PLAN_AREA_ORDER.length);
  for (const area of WEEKLY_PLAN_AREA_ORDER) assert.ok(weeklyPlanAreaShortLabel(area).length > 0, area);
  assert.equal(weeklyPlanAreaShortLabel("financial"), "Work");
  assert.equal(weeklyPlanAreaShortLabel("relationships"), "Relationships");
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
  assert.equal(weeklyPlanPlanHint(true), "Our plan this week");
  assert.equal(weeklyPlanPlanHint(false), "My plan this week");
});

test("the save error names the button tapped, or says try again", () => {
  assert.equal(weeklyPlanNoteSaveError("Next"), "Couldn't save your notes. Your words are still here. Check your connection and tap Next again.");
  assert.equal(weeklyPlanNoteSaveError("Finish"), "Couldn't save your notes. Your words are still here. Check your connection and tap Finish again.");
  assert.equal(weeklyPlanNoteSaveError(null), "Couldn't save your notes. Your words are still here. Check your connection and try again.");
});

test("a History line shows the count, or just the total recommitted, and flags an unfinished week", () => {
  assert.equal(weeklyPlanHistoryLine(20, 22, true), "20 of 22 recommitted");
  assert.equal(weeklyPlanHistoryLine(5, null, true), "5 recommitted");
  assert.equal(weeklyPlanHistoryLine(5, 22, false), "Not finished. 5 of 22 recommitted");
  assert.equal(weeklyPlanHistoryLine(5, null, false), "Not finished. 5 recommitted");
});
