// Pins weeklyPlanAccess.ts: who may use Weekly Planning, and what a topic
// may be when it is submitted.

import { test } from "node:test";
import assert from "node:assert/strict";
import { canUseWeeklyPlanning, isTopicPerson, validateTopicInput } from "./weeklyPlanAccess";

const ADULTS = ["bryce", "emily"];
const good = { title: "Follow ups", area: "financial", sharing: "each", reviewPlan: true, personIds: ["bryce"] };

test("an adult on the owner copy may use it", () => {
  assert.equal(canUseWeeklyPlanning({ role: "admin", isDevice: false }, true), true);
  assert.equal(canUseWeeklyPlanning({ role: "parent", isDevice: false }, true), true);
});

test("a kid, the Tablet, or any other copy may not", () => {
  assert.equal(canUseWeeklyPlanning({ role: "kid", isDevice: false }, true), false);
  assert.equal(canUseWeeklyPlanning({ role: "admin", isDevice: true }, true), false);
  assert.equal(canUseWeeklyPlanning({ role: "device", isDevice: true }, true), false);
  assert.equal(canUseWeeklyPlanning({ role: "admin", isDevice: false }, false), false);
});

test("isTopicPerson", () => {
  assert.equal(isTopicPerson("bryce", ["bryce", "emily"]), true);
  assert.equal(isTopicPerson("kid", ["bryce", "emily"]), false);
  assert.equal(isTopicPerson("bryce", []), false);
});

test("a good topic passes, trimmed, with people deduped", () => {
  const result = validateTopicInput({ ...good, title: "  Follow ups  ", personIds: ["bryce", "bryce", "emily"] }, ADULTS);
  assert.deepEqual(result, {
    value: { title: "Follow ups", area: "financial", sharing: "each", reviewPlan: true, personIds: ["bryce", "emily"] },
  });
});

test("nobody on a topic is allowed", () => {
  assert.ok("value" in validateTopicInput({ ...good, personIds: [] }, ADULTS));
});

test("a blank or over-long title is refused", () => {
  assert.ok("error" in validateTopicInput({ ...good, title: "   " }, ADULTS));
  assert.ok("error" in validateTopicInput({ ...good, title: 5 }, ADULTS));
  assert.ok("value" in validateTopicInput({ ...good, title: "a".repeat(60) }, ADULTS));
  assert.ok("error" in validateTopicInput({ ...good, title: "a".repeat(61) }, ADULTS));
});

test("an unknown area or sharing is refused", () => {
  assert.ok("error" in validateTopicInput({ ...good, area: "money" }, ADULTS));
  assert.ok("error" in validateTopicInput({ ...good, sharing: "both" }, ADULTS));
});

test("reviewPlan must be a boolean", () => {
  assert.ok("error" in validateTopicInput({ ...good, reviewPlan: "yes" }, ADULTS));
  assert.ok("value" in validateTopicInput({ ...good, reviewPlan: false }, ADULTS));
});

test("a person who is not an active adult is refused", () => {
  assert.ok("error" in validateTopicInput({ ...good, personIds: ["bryce", "stranger"] }, ADULTS));
  assert.ok("error" in validateTopicInput({ ...good, personIds: "bryce" }, ADULTS));
  assert.ok("error" in validateTopicInput({ ...good, personIds: [7] }, ADULTS));
});

test("anything that is not an object is refused", () => {
  assert.ok("error" in validateTopicInput(null, ADULTS));
  assert.ok("error" in validateTopicInput("topic", ADULTS));
});
