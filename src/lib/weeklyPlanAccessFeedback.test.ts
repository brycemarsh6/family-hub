// Covers weeklyPlanAccess.ts (the spouse-feedback block); sibling:
// weeklyPlanAccess.test.ts. Pins who may write, when the other's words are
// revealed (only through spouseFeedbackView), and how a submitted form is
// checked and a stored one read back (mission 102).

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FEEDBACK_TEXT_INVALID,
  FEEDBACK_TEXT_TOO_LONG,
  WEEKLY_PLAN_FEEDBACK_WIN_COUNT,
  canWriteFeedback,
  feedbackFilledCount,
  feedbackSpouseId,
  isFeedbackComplete,
  parseFeedbackWins,
  spouseFeedbackView,
  validateFeedbackText,
} from "./weeklyPlanAccess";
import { WEEKLY_PLAN_FEEDBACK_MAX } from "./weeklyPlanVocabulary";

const FULL = { wins: ["a", "b", "c", "d", "e"], improve: "f" };
const A = "user-a";
const B = "user-b";
const C = "user-c";

function row(authorId: string, aboutId: string, text = FULL) {
  return { authorId, aboutId, wins: [...text.wins], improve: text.improve };
}

test("five wins and an improve is complete; a missing or short form is not", () => {
  assert.equal(WEEKLY_PLAN_FEEDBACK_WIN_COUNT, 5);
  assert.equal(isFeedbackComplete(FULL), true);
  assert.equal(isFeedbackComplete(null), false);
  assert.equal(isFeedbackComplete({ wins: ["a", "b", "c", "d"], improve: "f" }), false);
  assert.equal(isFeedbackComplete({ wins: ["a", "b", "c", "d", "e", "x"], improve: "f" }), false);
  assert.equal(isFeedbackComplete({ wins: FULL.wins, improve: "" }), false);
});

test("feedbackFilledCount counts the boxes with text beyond spaces", () => {
  assert.equal(feedbackFilledCount(FULL), 6);
  assert.equal(feedbackFilledCount({ wins: ["", "", "", "", ""], improve: "" }), 0);
  assert.equal(feedbackFilledCount({ wins: ["a", "  ", "c", "", "e"], improve: " \n " }), 3);
  assert.equal(feedbackFilledCount({ wins: FULL.wins, improve: "" }), 5);
});

test("a box of spaces is not filled in", () => {
  assert.equal(isFeedbackComplete({ wins: ["a", "  ", "c", "d", "e"], improve: "f" }), false);
  assert.equal(isFeedbackComplete({ wins: FULL.wins, improve: " \n " }), false);
});

test("A done and B not: A waits, B sees hidden", () => {
  const a = row(A, B);
  const b = row(B, A, { wins: ["x", "", "", "", ""], improve: "" });
  assert.deepEqual(spouseFeedbackView(A, a, b), { state: "waiting" });
  assert.deepEqual(spouseFeedbackView(B, b, a), { state: "hidden" });
});

test("nothing written: both hidden; only one row each way still hides the unfinished side", () => {
  assert.deepEqual(spouseFeedbackView(A, null, null), { state: "hidden" });
  assert.deepEqual(spouseFeedbackView(B, null, row(A, B)), { state: "hidden" });
  assert.deepEqual(spouseFeedbackView(A, row(A, B), null), { state: "waiting" });
});

test("both complete: each sees the other's words", () => {
  const a = row(A, B, { wins: ["a1", "a2", "a3", "a4", "a5"], improve: "a-improve" });
  const b = row(B, A, { wins: ["b1", "b2", "b3", "b4", "b5"], improve: "b-improve" });
  assert.deepEqual(spouseFeedbackView(A, a, b), { state: "revealed", wins: ["b1", "b2", "b3", "b4", "b5"], improve: "b-improve" });
  assert.deepEqual(spouseFeedbackView(B, b, a), { state: "revealed", wins: ["a1", "a2", "a3", "a4", "a5"], improve: "a-improve" });
});

test("the revealed words are copies, not the stored arrays", () => {
  const b = row(B, A);
  const view = spouseFeedbackView(A, row(A, B), b);
  assert.equal(view.state, "revealed");
  if (view.state === "revealed") {
    assert.notEqual(view.wins, b.wins);
    view.wins[0] = "changed";
    assert.equal(b.wins[0], "a");
  }
});

test("emptying one box after a reveal hides it again, both ways", () => {
  const emptied = row(A, B, { wins: ["a", "", "c", "d", "e"], improve: "f" });
  const b = row(B, A);
  assert.deepEqual(spouseFeedbackView(A, emptied, b), { state: "hidden" });
  assert.deepEqual(spouseFeedbackView(B, b, emptied), { state: "waiting" });
});

test("a third person never gets revealed text, even when both rows are complete", () => {
  const a = row(A, B);
  const b = row(B, A);
  assert.notEqual(spouseFeedbackView(C, row(C, A), b).state, "revealed");
  assert.notEqual(spouseFeedbackView(C, a, b).state, "revealed");
  assert.notEqual(spouseFeedbackView(C, null, b).state, "revealed");
  assert.deepEqual(spouseFeedbackView(C, a, b), { state: "hidden" });
});

test("mismatched pairs never reveal", () => {
  // theirs is about someone else
  assert.deepEqual(spouseFeedbackView(A, row(A, B), row(B, C)), { state: "waiting" });
  // theirs is by someone other than the person mine is about
  assert.deepEqual(spouseFeedbackView(A, row(A, B), row(C, A)), { state: "waiting" });
  // mine is about the viewer themselves
  assert.deepEqual(spouseFeedbackView(A, row(A, A), row(B, A)), { state: "hidden" });
  // mine was written by someone else
  assert.deepEqual(spouseFeedbackView(A, row(B, A), row(B, A)), { state: "hidden" });
  // theirs is the viewer's own row
  assert.deepEqual(spouseFeedbackView(A, row(A, B), row(A, B)), { state: "waiting" });
});

test("feedbackSpouseId is the other person on a two-person feedback topic", () => {
  assert.equal(feedbackSpouseId({ kind: "feedback", personIds: [A, B] }, A), B);
  assert.equal(feedbackSpouseId({ kind: "feedback", personIds: [A, B] }, B), A);
});

test("feedbackSpouseId is null for one person, three people, another kind or a viewer off the topic", () => {
  assert.equal(feedbackSpouseId({ kind: "feedback", personIds: [A] }, A), null);
  assert.equal(feedbackSpouseId({ kind: "feedback", personIds: [A, B, C] }, A), null);
  assert.equal(feedbackSpouseId({ kind: "feedback", personIds: [] }, A), null);
  assert.equal(feedbackSpouseId({ kind: "notes", personIds: [A, B] }, A), null);
  assert.equal(feedbackSpouseId({ kind: "meals", personIds: [A, B] }, A), null);
  assert.equal(feedbackSpouseId({ kind: "feedback", personIds: [A, B] }, C), null);
  assert.equal(feedbackSpouseId({ kind: "feedback", personIds: [A, A] }, A), null);
});

test("canWriteFeedback needs the spouse as aboutId and an active topic", () => {
  const topic = { kind: "feedback", personIds: [A, B], archived: false };
  assert.equal(canWriteFeedback(topic, A, B), true);
  assert.equal(canWriteFeedback(topic, A, A), false);
  assert.equal(canWriteFeedback(topic, A, C), false);
  assert.equal(canWriteFeedback(topic, C, B), false);
  assert.equal(canWriteFeedback({ ...topic, archived: true }, A, B), false);
  assert.equal(canWriteFeedback({ ...topic, kind: "notes" }, A, B), false);
});

test("validateFeedbackText keeps exactly what was typed", () => {
  const typed = { wins: ["  a ", "b\n", "", "d", "e"], improve: " f " };
  assert.deepEqual(validateFeedbackText(typed), typed);
});

test("validateFeedbackText refuses anything that is not five wins and an improve", () => {
  assert.deepEqual(validateFeedbackText(null), { error: FEEDBACK_TEXT_INVALID });
  assert.deepEqual(validateFeedbackText("text"), { error: FEEDBACK_TEXT_INVALID });
  assert.deepEqual(validateFeedbackText({ wins: FULL.wins }), { error: FEEDBACK_TEXT_INVALID });
  assert.deepEqual(validateFeedbackText({ wins: "abcde", improve: "f" }), { error: FEEDBACK_TEXT_INVALID });
  assert.deepEqual(validateFeedbackText({ wins: ["a", "b", "c", "d"], improve: "f" }), { error: FEEDBACK_TEXT_INVALID });
  assert.deepEqual(validateFeedbackText({ wins: [...FULL.wins, "x"], improve: "f" }), { error: FEEDBACK_TEXT_INVALID });
  assert.deepEqual(validateFeedbackText({ wins: ["a", "b", 3, "d", "e"], improve: "f" }), { error: FEEDBACK_TEXT_INVALID });
  assert.deepEqual(validateFeedbackText({ wins: FULL.wins, improve: 7 }), { error: FEEDBACK_TEXT_INVALID });
});

test("validateFeedbackText allows 500 characters a box and refuses 501", () => {
  const ok = "x".repeat(WEEKLY_PLAN_FEEDBACK_MAX);
  const long = "x".repeat(WEEKLY_PLAN_FEEDBACK_MAX + 1);
  assert.deepEqual(validateFeedbackText({ wins: [ok, "b", "c", "d", "e"], improve: ok }), { wins: [ok, "b", "c", "d", "e"], improve: ok });
  assert.deepEqual(validateFeedbackText({ wins: [long, "b", "c", "d", "e"], improve: "f" }), { error: FEEDBACK_TEXT_TOO_LONG });
  assert.deepEqual(validateFeedbackText({ wins: FULL.wins, improve: long }), { error: FEEDBACK_TEXT_TOO_LONG });
});

test("parseFeedbackWins always returns five strings", () => {
  assert.deepEqual(parseFeedbackWins('["a","b","c","d","e"]'), ["a", "b", "c", "d", "e"]);
  assert.deepEqual(parseFeedbackWins("[]"), ["", "", "", "", ""]);
  assert.deepEqual(parseFeedbackWins("not json"), ["", "", "", "", ""]);
  assert.deepEqual(parseFeedbackWins(""), ["", "", "", "", ""]);
  assert.deepEqual(parseFeedbackWins('{"a":1}'), ["", "", "", "", ""]);
  assert.deepEqual(parseFeedbackWins('"text"'), ["", "", "", "", ""]);
  assert.deepEqual(parseFeedbackWins('["a","b"]'), ["a", "b", "", "", ""]);
  assert.deepEqual(parseFeedbackWins('["a",1,null,"d",{}]'), ["a", "", "", "d", ""]);
  assert.deepEqual(parseFeedbackWins('["a","b","c","d","e","f","g"]'), ["a", "b", "c", "d", "e"]);
});
