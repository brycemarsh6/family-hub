// Pins weeklyPlanAccess.ts: who may use Weekly Planning, and what a topic
// may be when it is submitted.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canReadNote,
  canRecordPrep,
  canRecommit,
  canUseWeeklyPlanning,
  canWriteNote,
  isTopicPerson,
  noteKeyFor,
  sessionTopicIds,
  validateNoteText,
  validateTopicInput,
  validateTopicPeople,
  NOTE_TEXT_TOO_LONG,
  TOPIC_PERSON_INVALID,
  WEEKLY_PLAN_TOGETHER_KEY,
} from "./weeklyPlanAccess";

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
    value: { title: "Follow ups", area: "financial", sharing: "each", reviewPlan: true, kind: "notes", personIds: ["bryce", "emily"] },
  });
});

test("the kind is checked: missing is notes, meals passes, anything else is refused", () => {
  assert.deepEqual(validateTopicInput({ ...good, kind: "meals" }, ADULTS), {
    value: { title: "Follow ups", area: "financial", sharing: "each", reviewPlan: true, kind: "meals", personIds: ["bryce"] },
  });
  assert.ok("value" in validateTopicInput({ ...good, kind: "notes" }, ADULTS));
  assert.ok("error" in validateTopicInput({ ...good, kind: "habits" }, ADULTS));
  assert.ok("error" in validateTopicInput({ ...good, kind: 5 }, ADULTS));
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

test("validateTopicPeople dedupes in order and accepts active adults", () => {
  assert.deepEqual(validateTopicPeople(["emily", "bryce", "emily"], ADULTS), { personIds: ["emily", "bryce"] });
  assert.deepEqual(validateTopicPeople([], ADULTS), { personIds: [] });
});

test("validateTopicPeople refuses non-arrays, non-strings and strangers", () => {
  assert.deepEqual(validateTopicPeople("bryce", ADULTS), { error: TOPIC_PERSON_INVALID });
  assert.deepEqual(validateTopicPeople([1], ADULTS), { error: TOPIC_PERSON_INVALID });
  assert.deepEqual(validateTopicPeople(["kid"], ADULTS), { error: TOPIC_PERSON_INVALID });
});

test("validateTopicPeople keeps someone already on the topic who is no longer an active adult", () => {
  assert.deepEqual(validateTopicPeople(["gone", "bryce"], ADULTS, ["gone"]), { personIds: ["gone", "bryce"] });
  assert.deepEqual(validateTopicPeople(["gone"], ADULTS), { error: TOPIC_PERSON_INVALID });
});

test("validateTopicInput passes already-on ids through to the people check", () => {
  assert.deepEqual("value" in validateTopicInput({ ...good, personIds: ["gone"] }, ADULTS, ["gone"]), true);
  assert.deepEqual("error" in validateTopicInput({ ...good, personIds: ["gone"] }, ADULTS), true);
});

const separate = { sharing: "each", personIds: ["bryce", "emily"], archived: false } as const;
const together = { sharing: "together", personIds: ["bryce", "emily"], archived: false } as const;

test("noteKeyFor is the shared key for Together and the viewer's id for Separate", () => {
  assert.equal(noteKeyFor("together", "bryce"), WEEKLY_PLAN_TOGETHER_KEY);
  assert.equal(noteKeyFor("each", "bryce"), "bryce");
});

test("Emily never reads Bryce's Separate note, and the reverse", () => {
  assert.equal(canReadNote(separate, "bryce", "emily"), false);
  assert.equal(canReadNote(separate, "emily", "bryce"), false);
  assert.equal(canReadNote(separate, "bryce", "bryce"), true);
  assert.equal(canReadNote(separate, "emily", "emily"), true);
});

test("both read and write a Together note when both are on it", () => {
  for (const id of ["bryce", "emily"]) {
    assert.equal(canReadNote(together, "together", id), true);
    assert.equal(canWriteNote(together, "together", id), true);
  }
});

test("someone not on a Together topic can neither read nor write it", () => {
  assert.equal(canReadNote(together, "together", "kid"), false);
  assert.equal(canWriteNote(together, "together", "kid"), false);
});

test("a person taken off a Separate topic still reads their own note but cannot write", () => {
  const off = { sharing: "each", personIds: ["emily"], archived: false } as const;
  assert.equal(canReadNote(off, "bryce", "bryce"), true);
  assert.equal(canWriteNote(off, "bryce", "bryce"), false);
});

test("an archived topic refuses writes but not reads", () => {
  const archived = { ...separate, archived: true };
  assert.equal(canWriteNote(archived, "bryce", "bryce"), false);
  assert.equal(canReadNote(archived, "bryce", "bryce"), true);
});

test("the note key must match the topic's setting now", () => {
  assert.equal(canWriteNote(separate, WEEKLY_PLAN_TOGETHER_KEY, "bryce"), false);
  assert.equal(canWriteNote(together, "bryce", "bryce"), false);
  assert.equal(canWriteNote(separate, "emily", "bryce"), false);
});

test("note text is kept as typed, only the boxes sent come back, and 2000 is the limit", () => {
  assert.deepEqual(validateNoteText({ review: "  hi \n", plan: "x" }), { review: "  hi \n", plan: "x" });
  assert.deepEqual(validateNoteText({ plan: "x" }), { plan: "x" });
  assert.deepEqual(validateNoteText({ review: "" }), { review: "" });
  assert.deepEqual(validateNoteText({ review: "a".repeat(2000), plan: "b".repeat(2000) }), { review: "a".repeat(2000), plan: "b".repeat(2000) });
  assert.deepEqual(validateNoteText({ review: "a".repeat(2001) }), { error: NOTE_TEXT_TOO_LONG });
  assert.deepEqual(validateNoteText({ plan: "b".repeat(2001) }), { error: NOTE_TEXT_TOO_LONG });
});

test("a save with neither box is refused", () => {
  assert.ok("error" in validateNoteText({}));
  assert.ok("error" in validateNoteText({ review: undefined, plan: undefined }));
});

test("note text that is not strings is refused", () => {
  assert.ok("error" in validateNoteText({ review: 5 }));
  assert.ok("error" in validateNoteText({ plan: ["a"] }));
  assert.ok("error" in validateNoteText({ review: null }));
  assert.ok("error" in validateNoteText(null));
  assert.ok("error" in validateNoteText("text"));
});

test("sessionTopicIds keeps the topics the viewer is on, in the order given", () => {
  const topics = [
    { id: "a", personIds: ["bryce"] },
    { id: "b", personIds: ["emily"] },
    { id: "c", personIds: ["emily", "bryce"] },
  ];
  assert.deepEqual(sessionTopicIds("bryce", topics), ["a", "c"]);
  assert.deepEqual(sessionTopicIds("kid", topics), []);
});

test("Recommit needs the person on the topic and the topic not archived", () => {
  assert.equal(canRecommit({ personIds: ["bryce"], archived: false }, "bryce"), true);
  assert.equal(canRecommit({ personIds: ["bryce"], archived: false }, "emily"), false);
  assert.equal(canRecommit({ personIds: ["bryce"], archived: true }, "bryce"), false);
});

test("on a Together topic each person has their own Recommit tick (keyed by userId)", () => {
  assert.equal(canRecommit(together, "bryce"), true);
  assert.equal(canRecommit(together, "emily"), true);
  assert.notEqual(noteKeyFor("together", "bryce"), "bryce");
});

test("a person on an active meals topic may record a prep; not on it, archived, or another kind, may not", () => {
  assert.equal(canRecordPrep({ personIds: ["bryce"], archived: false, kind: "meals" }, "bryce"), true);
  assert.equal(canRecordPrep({ personIds: ["bryce"], archived: false, kind: "meals" }, "emily"), false);
  assert.equal(canRecordPrep({ personIds: ["bryce"], archived: true, kind: "meals" }, "bryce"), false);
  assert.equal(canRecordPrep({ personIds: ["bryce"], archived: false, kind: "notes" }, "bryce"), false);
});
