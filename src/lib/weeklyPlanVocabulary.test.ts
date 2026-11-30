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
  WEEKLY_PLAN_FEEDBACK_MAX,
  WEEKLY_PLAN_WORDS,
  WEEKLY_PLAN_TOPIC_GROUPS,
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

test("the topic groups are Work then Money, and the template uses only those", () => {
  assert.deepEqual([...WEEKLY_PLAN_TOPIC_GROUPS], ["Work", "Money"]);
  for (const topic of WEEKLY_PLAN_TEMPLATE) assert.ok(!topic.group || WEEKLY_PLAN_TOPIC_GROUPS.includes(topic.group), topic.key);
});

test("the sharing narrower repairs anything unknown to the private reading", () => {
  assert.equal(toWeeklyPlanSharing("together"), "together");
  assert.equal(toWeeklyPlanSharing("each"), "each");
  assert.equal(toWeeklyPlanSharing("everyone"), "each");
  assert.equal(toWeeklyPlanSharing(undefined), "each");
});

test("the sharing words and hints are Bryce's", () => {
  assert.deepEqual(WEEKLY_PLAN_SHARING_LABELS, { together: "Together", each: "Separate" });
  assert.equal(WEEKLY_PLAN_SHARING_HINTS.each, "");
  assert.equal(WEEKLY_PLAN_SHARING_HINTS.together, "Together: one set of notes you both see and edit.");
});

test("the setup line and archived heading are computed", () => {
  assert.equal(weeklyPlanSetupCount(), "37 topics in 6 areas. You can change any of them after.");
  assert.equal(weeklyPlanArchivedHeading(3), "Archived (3)");
});

test("the restore button names its topic", () => {
  assert.equal(weeklyPlanRestoreLabel("Prayers"), "Restore Prayers");
});

test("the kind narrower knows notes, meals and feedback and returns null for anything else", () => {
  assert.equal(toWeeklyPlanTopicKind("notes"), "notes");
  assert.equal(toWeeklyPlanTopicKind("meals"), "meals");
  assert.equal(toWeeklyPlanTopicKind("feedback"), "feedback");
  assert.equal(toWeeklyPlanTopicKind("habits"), null);
  assert.equal(toWeeklyPlanTopicKind(undefined), null);
});

test("the Notes box holds both old 2000 limits and the blank line between them", () => {
  assert.equal(WEEKLY_PLAN_NOTE_MAX, 4002);
});

test("only the Meal Plan template topic is a meals topic", () => {
  assert.deepEqual(WEEKLY_PLAN_TEMPLATE.filter((topic) => topic.kind === "meals").map((topic) => topic.key), ["meal-plan"]);
  assert.ok(WEEKLY_PLAN_TEMPLATE.every((topic) => toWeeklyPlanTopicKind(topic.kind) !== null));
});

test("only the Marriage improvement template topic is a feedback topic", () => {
  assert.deepEqual(WEEKLY_PLAN_TEMPLATE.filter((topic) => topic.kind === "feedback").map((topic) => topic.key), ["marriage-improvement"]);
});

test("a feedback box holds 500 characters and the switch has its words", () => {
  assert.equal(WEEKLY_PLAN_FEEDBACK_MAX, 500);
  assert.equal(WEEKLY_PLAN_WORDS.spouseFeedbackLabel, "Spouse feedback");
  assert.equal(WEEKLY_PLAN_WORDS.spouseFeedbackHint, "Needs exactly two people on the topic.");
});
