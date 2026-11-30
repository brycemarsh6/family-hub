import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeeklyPlanTopicInput } from "./weeklyPlanAccess";
import type { WeeklyPlanStep } from "./weeklyPlanSessionRead";
import { applyTopicEditToStep, openRecommitSteps, recommitProgress, recommitTopicCount, topicEditNeedsReload, mayEditTopicNow, countsForHistory, cappedTicks } from "./weeklyPlanStepSwitches";

const step = (over: Partial<WeeklyPlanStep> = {}): WeeklyPlanStep => ({
  topicId: "t1",
  title: "Prayers",
  area: "spiritual",
  areaLabel: "Spiritual",
  group: "Daily",
  hint: null,
  kind: "notes",
  sharing: "each",
  reviewPlan: true,
  showGoal: true,
  showPlan: true,
  showLastWeek: true,
  showRecommit: true,
  others: [],
  note: { review: "keep me", plan: "" },
  recommitted: false,
  lastWeek: null,
  ...over,
});

test("recommit progress counts only topics with Recommit on", () => {
  const steps = [step({ recommitted: true }), step({ recommitted: false }), step({ showRecommit: false, recommitted: false }), step({ showRecommit: false, recommitted: true })];
  assert.deepEqual(recommitProgress(steps), { done: 1, total: 2 });
});

test("recommit progress with every Recommit off is 0 of 0", () => {
  assert.deepEqual(recommitProgress([step({ showRecommit: false })]), { done: 0, total: 0 });
  assert.deepEqual(recommitProgress([]), { done: 0, total: 0 });
});

test("Finish's open list skips ticked and Recommit-off topics", () => {
  const steps = [step({ topicId: "a", recommitted: true }), step({ topicId: "b" }), step({ topicId: "c", showRecommit: false })];
  assert.deepEqual(openRecommitSteps(steps).map((entry) => entry.topicId), ["b"]);
});

const value: WeeklyPlanTopicInput = {
  title: "  Evening prayers ",
  area: "financial",
  sharing: "together",
  reviewPlan: false,
  showGoal: false,
  showPlan: true,
  showLastWeek: false,
  showRecommit: false,
  kind: "notes",
  personIds: ["bryce", "emily"],
};
const adults = [
  { id: "bryce", displayName: "Bryce" },
  { id: "emily", displayName: "Emily" },
  { id: "sam", displayName: "Sam" },
];

test("an edit changes the topic's fields and keeps the notes and tick", () => {
  const next = applyTopicEditToStep(step({ recommitted: true }), value, adults, "bryce");
  assert.equal(next.title, "Evening prayers");
  assert.equal(next.area, "financial");
  assert.equal(next.areaLabel, "Work & Money");
  assert.equal(next.group, null);
  assert.equal(next.sharing, "together");
  assert.equal(next.reviewPlan, false);
  assert.equal(next.showGoal, false);
  assert.equal(next.showLastWeek, false);
  assert.equal(next.showRecommit, false);
  assert.deepEqual(next.others, [{ id: "emily", displayName: "Emily" }]);
  assert.deepEqual(next.note, { review: "keep me", plan: "" });
  assert.equal(next.recommitted, true);
});

test("an edit in the same area keeps the group heading", () => {
  assert.equal(applyTopicEditToStep(step(), { ...value, area: "spiritual" }, adults, "bryce").group, "Daily");
});

test("the saved topic count is the Recommit-on topics, the same M as the session", () => {
  const steps = [step(), step({ showRecommit: false }), step({ recommitted: true })];
  assert.equal(recommitTopicCount(steps), 2);
  assert.equal(recommitTopicCount(steps), recommitProgress(steps).total);
  assert.equal(recommitTopicCount([]), 0);
});

test("a pencil save reloads the page only for sharing, kind or people", () => {
  const before = { sharing: "each", kind: "notes", people: [{ id: "a" }, { id: "b" }] };
  const value = { sharing: "each" as const, kind: "notes" as const, personIds: ["b", "a"] };
  assert.equal(topicEditNeedsReload(before, value), false);
  assert.equal(topicEditNeedsReload(before, { ...value, sharing: "together" }), true);
  assert.equal(topicEditNeedsReload(before, { ...value, kind: "feedback" }), true);
  assert.equal(topicEditNeedsReload(before, { ...value, kind: "meals" }), true);
  assert.equal(topicEditNeedsReload(before, { ...value, personIds: ["a"] }), true);
  assert.equal(topicEditNeedsReload(before, { ...value, personIds: ["a", "c"] }), true);
});

test("mayEditTopicNow refuses while any notes box or feedback is unsaved", () => {
  assert.equal(mayEditTopicNow({ notes: false, feedback: false }), true);
  assert.equal(mayEditTopicNow({ notes: true, feedback: false }), false);
  assert.equal(mayEditTopicNow({ notes: false, feedback: true }), false);
  assert.equal(mayEditTopicNow({ notes: true, feedback: true }), false);
});

test("History counts only ticks on Recommit-on topics, and N never passes M", () => {
  assert.equal(countsForHistory({ showRecommit: true }), true);
  assert.equal(countsForHistory({ showRecommit: false }), false);
  assert.equal(countsForHistory(undefined), false);
  assert.equal(cappedTicks(3, 2), 2);
  assert.equal(cappedTicks(1, 2), 1);
  assert.equal(cappedTicks(3, null), 3);
});
