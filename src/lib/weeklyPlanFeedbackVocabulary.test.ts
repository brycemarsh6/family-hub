// Pins the feedback step's words (weeklyPlanFeedbackVocabulary.ts): Bryce's
// lines as agreed in mission 102, with the name put in by each function.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WEEKLY_PLAN_FEEDBACK_WORDS,
  weeklyPlanFeedbackAboutYouHeading,
  weeklyPlanFeedbackFilledLine,
  weeklyPlanFeedbackHeading,
  weeklyPlanFeedbackImproveBoxLabel,
  weeklyPlanFeedbackImproveLabel,
  weeklyPlanFeedbackImproveLabelPast,
  weeklyPlanFeedbackNotShownHint,
  weeklyPlanFeedbackWaitingHint,
  weeklyPlanFeedbackWaitingTitle,
  weeklyPlanFeedbackWinBoxLabel,
  weeklyPlanFeedbackWinsLabel,
  weeklyPlanFeedbackWinsLabelPast,
} from "./weeklyPlanFeedbackVocabulary";

test("every fixed word is non-empty", () => {
  for (const [key, word] of Object.entries(WEEKLY_PLAN_FEEDBACK_WORDS)) assert.ok(word.length > 0, key);
});

test("the form headings and labels carry the name", () => {
  assert.equal(weeklyPlanFeedbackHeading("Emily"), "Feedback for Emily");
  assert.equal(weeklyPlanFeedbackWinsLabel("Emily"), "5 things Emily did well this week");
  assert.equal(weeklyPlanFeedbackImproveLabel("Emily"), "1 thing Emily can improve this week");
  assert.equal(WEEKLY_PLAN_FEEDBACK_WORDS.improveHint, "One thing, said kindly.");
});

test("a past week's labels drop this week", () => {
  assert.equal(weeklyPlanFeedbackWinsLabelPast("Emily"), "5 things Emily did well");
  assert.equal(weeklyPlanFeedbackImproveLabelPast("Emily"), "1 thing Emily can improve");
});

test("the screen-reader labels name the person and the box", () => {
  assert.equal(weeklyPlanFeedbackWinBoxLabel("Emily", 1), "Thing Emily did well, 1");
  assert.equal(weeklyPlanFeedbackWinBoxLabel("Emily", 5), "Thing Emily did well, 5");
  assert.equal(weeklyPlanFeedbackImproveBoxLabel("Emily"), "One thing Emily can improve");
});

test("the filled line counts to six and says All 6 at six", () => {
  assert.equal(weeklyPlanFeedbackFilledLine(0), "0 of 6 filled in");
  assert.equal(weeklyPlanFeedbackFilledLine(2), "2 of 6 filled in");
  assert.equal(weeklyPlanFeedbackFilledLine(5), "5 of 6 filled in");
  assert.equal(weeklyPlanFeedbackFilledLine(6), "All 6 filled in");
});

test("the about-you card words", () => {
  assert.equal(weeklyPlanFeedbackAboutYouHeading("Emily"), "Emily wrote about you");
  assert.equal(WEEKLY_PLAN_FEEDBACK_WORDS.aboutYouWins, "5 things you did well");
  assert.equal(WEEKLY_PLAN_FEEDBACK_WORDS.aboutYouImprove, "1 thing you can improve");
  assert.equal(WEEKLY_PLAN_FEEDBACK_WORDS.notShownTitle, "Not shown yet");
  assert.equal(weeklyPlanFeedbackNotShownHint("Emily"), "It shows once you have both filled in all six boxes. Emily sees yours at the same moment.");
  assert.equal(weeklyPlanFeedbackWaitingTitle("Emily"), "Waiting for Emily");
  assert.equal(weeklyPlanFeedbackWaitingHint("Emily"), "It shows here as soon as Emily fills in all six.");
});

test("no line uses a pronoun for the other person", () => {
  const lines = [weeklyPlanFeedbackNotShownHint("Emily"), weeklyPlanFeedbackWaitingHint("Emily"), weeklyPlanFeedbackWinsLabel("Emily"), weeklyPlanFeedbackImproveLabel("Emily"), weeklyPlanFeedbackWinsLabelPast("Emily"), weeklyPlanFeedbackImproveLabelPast("Emily")];
  for (const line of lines) assert.ok(!/\b(he|she|hers|his|her|him)\b/i.test(line), line);
});

test("the save error says what to do", () => {
  assert.equal(WEEKLY_PLAN_FEEDBACK_WORDS.saveError, "Couldn't save your feedback. Check your connection and try again.");
});
