// Pins starFlights.ts: what a tap pays, through the real reducer and the one pay rule.

import { test } from "node:test";
import assert from "node:assert/strict";
import { celebrationPlan, centredPeople, checkedPeople, starPayments, takeBackPayments, uncheckedPeople } from "./starFlights";
import type { HabitMemberState, HabitRowState } from "./habitChanges";
import type { StarDiffRow } from "./rewards/starDiff";

type R = HabitRowState & StarDiffRow;
const members = (...flags: [string, boolean][]): HabitMemberState[] => flags.map(([userId, done]) => ({ userId, done, skipped: false }));
const CARRIED = { year: 2026, month: 11, day: 23 };

function row(over: Partial<R> & { id: string }): R {
  return {
    sharing: "each",
    viewerId: "a",
    doneToday: false,
    skippedToday: false,
    carriedFrom: null,
    dueState: "required",
    stars: 4,
    participants: members(["a", false], ["b", false]),
    ...over,
  };
}

test("a check pays the habit's value to the person who checked", () => {
  assert.deepEqual(starPayments([row({ id: "h" })], { type: "check", habitId: "h", userId: "b" }, "full"), { b: 4 });
});

test("an uncheck is negative", () => {
  const done = row({ id: "h", doneToday: true, participants: members(["a", true], ["b", false]) });
  assert.deepEqual(starPayments([done], { type: "uncheck", habitId: "h" }, "full"), { a: -4 });
});

test("a Together habit pays every participant who flips", () => {
  const together = row({ id: "t", sharing: "together", stars: 2, participants: members(["a", false], ["b", false], ["c", true]) });
  assert.deepEqual(starPayments([together], { type: "check", habitId: "t" }, "full"), { a: 2, b: 2 });
});

test("a carried row under Half pays half rounded up", () => {
  const carried = row({ id: "c", stars: 5, carriedFrom: CARRIED, viewerId: "a" });
  assert.deepEqual(starPayments([carried], { type: "check", habitId: "c", userId: "a" }, "half"), { a: 3 });
});

test("a carried row under None pays nothing", () => {
  const carried = row({ id: "c", carriedFrom: CARRIED });
  assert.deepEqual(starPayments([carried], { type: "check", habitId: "c", userId: "a" }, "none"), {});
});

test("a skip pays nothing", () => {
  assert.deepEqual(starPayments([row({ id: "h" })], { type: "skip", habitId: "h", userId: "a" }, "full"), {});
});

test("a habit with no stars, or 0 stars, pays nothing", () => {
  assert.deepEqual(starPayments([row({ id: "h", stars: null })], { type: "check", habitId: "h", userId: "a" }, "full"), {});
  assert.deepEqual(starPayments([row({ id: "h", stars: 0 })], { type: "check", habitId: "h", userId: "a" }, "full"), {});
});

test("a change to another habit pays nothing", () => {
  assert.deepEqual(starPayments([row({ id: "h" })], { type: "check", habitId: "other", userId: "a" }, "full"), {});
});

test("takeBackPayments makes every positive amount negative", () => {
  assert.deepEqual(takeBackPayments({ a: 3, b: 1 }), { a: -3, b: -1 });
});

test("takeBackPayments drops zero and negative amounts", () => {
  assert.deepEqual(takeBackPayments({ a: 2, b: 0, c: -4 }), { a: -2 });
  assert.deepEqual(takeBackPayments({}), {});
});

const together = (over: Partial<R> = {}) => row({ id: "t", sharing: "together", ...over });

test("checkedPeople names the one person an Each check ticks", () => {
  assert.deepEqual(checkedPeople([row({ id: "h" })], { type: "check", habitId: "h", userId: "b" }), ["b"]);
});

test("checkedPeople names everyone a Together check ticks, 0 stars or not", () => {
  assert.deepEqual(checkedPeople([together({ stars: 0 })], { type: "check", habitId: "t" }).sort(), ["a", "b"]);
});

test("checkedPeople counts a habit id once across its copies", () => {
  const copies = [row({ id: "h", viewerId: "a" }), row({ id: "h", viewerId: "b" })];
  assert.deepEqual(checkedPeople(copies, { type: "check", habitId: "h", userId: "a" }), ["a"]);
});

test("checkedPeople gives nobody for an uncheck", () => {
  const done = row({ id: "h", doneToday: true, participants: members(["a", true], ["b", false]) });
  assert.deepEqual(checkedPeople([done], { type: "uncheck", habitId: "h", userId: "a" }), []);
});

test("uncheckedPeople names the person an uncheck unticks, 0 stars or not", () => {
  const done = row({ id: "h", stars: 0, doneToday: true, participants: members(["a", true], ["b", false]) });
  assert.deepEqual(uncheckedPeople([done], { type: "uncheck", habitId: "h", userId: "a" }), ["a"]);
});

test("uncheckedPeople counts a habit id once across its copies", () => {
  const done = (viewerId: string) => row({ id: "h", viewerId, doneToday: true, participants: members(["a", true]) });
  assert.deepEqual(uncheckedPeople([done("a"), done("b")], { type: "uncheck", habitId: "h", userId: "a" }), ["a"]);
});

test("uncheckedPeople gives nobody for a check", () => {
  assert.deepEqual(uncheckedPeople([row({ id: "h" })], { type: "check", habitId: "h", userId: "a" }), []);
});

const SIZES = { a: "big", b: "small", c: "off" } as const;

test("celebrationPlan: a Together check pays two people with different sizes, each gets their own", () => {
  const plan = celebrationPlan({ payments: { a: 4, b: 4 }, checked: ["a", "b"], sizes: SIZES, enabled: true });
  assert.deepEqual(plan, { fly: ["a", "b"], big: ["a"] });
});

test("celebrationPlan: Off flies nothing and plays nothing", () => {
  const plan = celebrationPlan({ payments: { c: 4 }, checked: ["c"], sizes: SIZES, enabled: true });
  assert.deepEqual(plan, { fly: [], big: [] });
});

test("celebrationPlan: a 0-star check still plays Big but flies nothing", () => {
  const plan = celebrationPlan({ payments: {}, checked: ["a", "b"], sizes: SIZES, enabled: true });
  assert.deepEqual(plan, { fly: [], big: ["a"] });
});

test("celebrationPlan: an uncheck (negative payment, nobody checked) plays nothing", () => {
  const plan = celebrationPlan({ payments: { a: -4 }, checked: [], sizes: SIZES, enabled: true });
  assert.deepEqual(plan, { fly: [], big: [] });
});

test("celebrationPlan: a person with no size counts as small", () => {
  const plan = celebrationPlan({ payments: { z: 3 }, checked: ["z"], sizes: SIZES, enabled: true });
  assert.deepEqual(plan, { fly: ["z"], big: [] });
});

test("celebrationPlan: the tablet's master Off silences everyone", () => {
  const plan = celebrationPlan({ payments: { a: 4, b: 4 }, checked: ["a", "b"], sizes: SIZES, enabled: false });
  assert.deepEqual(plan, { fly: [], big: [] });
});

test("celebrationPlan: a paid Big person who is not in checked still plays Big", () => {
  const plan = celebrationPlan({ payments: { a: 2 }, checked: [], sizes: SIZES, enabled: true });
  assert.deepEqual(plan.big, ["a"]);
});

test("centredPeople: the biggest plays and names everyone not off", () => {
  const people = centredPeople({ payments: { a: 4, b: 4 }, checked: ["a", "b", "c"], sizes: SIZES, enabled: true, ownOverlay: [] });
  assert.deepEqual(people, ["a", "b"]);
});

test("centredPeople: nobody big means no centred overlay", () => {
  assert.deepEqual(centredPeople({ payments: { b: 4 }, checked: ["b"], sizes: SIZES, enabled: true, ownOverlay: [] }), []);
});

test("centredPeople: people with their own column overlay are left out, and disabled gives none", () => {
  assert.deepEqual(centredPeople({ payments: { a: 4, b: 4 }, checked: ["a", "b"], sizes: SIZES, enabled: true, ownOverlay: ["a"] }), []);
  assert.deepEqual(centredPeople({ payments: { a: 4 }, checked: ["a"], sizes: SIZES, enabled: false, ownOverlay: [] }), []);
});
