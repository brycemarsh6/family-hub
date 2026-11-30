// Pins the Meals step's words (weeklyPlanMealsVocabulary.ts): none empty, the
// link paths are real paths, and the two lines carry what is put in them.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WEEKLY_PLAN_MEALS_LINKS,
  WEEKLY_PLAN_MEALS_WORDS,
  prepRecordError,
  prepSetLine,
} from "./weeklyPlanMealsVocabulary";

test("every word is non-empty", () => {
  for (const [key, word] of Object.entries(WEEKLY_PLAN_MEALS_WORDS)) assert.ok(word.length > 0, key);
});

test("the link paths start with a slash", () => {
  for (const [key, path] of Object.entries(WEEKLY_PLAN_MEALS_LINKS)) assert.ok(path.startsWith("/"), key);
});

test("the prep lines carry the label and the action's words", () => {
  assert.equal(prepSetLine("Mon, Nov 30, 2:00 PM"), "Prep set: Mon, Nov 30, 2:00 PM");
  assert.ok(prepRecordError("Try again.").endsWith("Try again."));
  assert.ok(prepRecordError("Try again.").includes("Calendar"));
});
