import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activeThenTurnedOff,
  ACCOUNTS_FIELDS,
  ACCOUNT_ADULT_FIELDS,
  STATUS_AI_FIELDS,
  STATUS_FIELDS,
  buildAccountsAnswer,
  buildStatusAnswer,
  microUsdToCents,
  shortVersion,
} from "./answers";

const salt = {
  passwordHash: "SECRET-HASH",
  email: "someone@example.com",
  id: "user-id-1",
  voiceTokenHash: "SECRET-VOICE",
  recoveryCodeHash: "SECRET-RECOVERY",
};
const sorted = (keys: readonly string[]) => [...keys].sort();

test("PRIVACY: status answer has exactly the allowed keys and nothing salted leaks", () => {
  const input = {
    familyName: "Test family",
    version: "abc1234",
    setupFinished: true,
    setupFinishedDay: "2026-11-01",
    lastSignInDay: null,
    ai: { spentCents: 12, allowanceCents: 500, ...salt },
    googleCalendarsLinked: 2,
    adults: 2,
    kids: 1,
    ...salt,
  };
  const answer = buildStatusAnswer(input);
  assert.deepEqual(sorted(Object.keys(answer)), sorted(STATUS_FIELDS));
  assert.deepEqual(sorted(Object.keys(answer.ai)), sorted(STATUS_AI_FIELDS));
  const text = JSON.stringify(answer);
  for (const value of Object.values(salt)) assert.equal(text.includes(value), false);
  for (const key of Object.keys(salt)) assert.equal(text.includes(`"${key}"`), false);
});

test("PRIVACY: accounts answer has exactly the allowed keys and nothing salted leaks", () => {
  const input = {
    adults: [
      { name: "A", role: "admin" as const, hasPassword: true, turnedOff: false, lastSignInDay: "2026-11-02", ...salt },
      { name: "B", role: "parent" as const, hasPassword: false, turnedOff: true, lastSignInDay: null, ...salt },
    ],
    kids: 2,
    ...salt,
  };
  const answer = buildAccountsAnswer(input);
  assert.deepEqual(sorted(Object.keys(answer)), sorted(ACCOUNTS_FIELDS));
  for (const adult of answer.adults) assert.deepEqual(sorted(Object.keys(adult)), sorted(ACCOUNT_ADULT_FIELDS));
  const text = JSON.stringify(answer);
  for (const value of Object.values(salt)) assert.equal(text.includes(value), false);
  for (const key of Object.keys(salt)) assert.equal(text.includes(`"${key}"`), false);
});

test("builders return fresh objects, not the input", () => {
  const ai = { spentCents: 1, allowanceCents: 2 };
  const status = { familyName: "F", version: null, setupFinished: false, setupFinishedDay: null, lastSignInDay: null, ai, googleCalendarsLinked: 0, adults: 0, kids: 0 };
  const out = buildStatusAnswer(status);
  assert.notEqual(out, status);
  assert.notEqual(out.ai, ai);
  assert.deepEqual(out, status);
});

test("shortVersion and microUsdToCents", () => {
  assert.equal(shortVersion("0123456789abcdef"), "0123456");
  assert.equal(shortVersion(undefined), null);
  assert.equal(shortVersion("  "), null);
  assert.equal(microUsdToCents(0), 0);
  assert.equal(microUsdToCents(14_999), 1);
  assert.equal(microUsdToCents(15_000), 2);
});

test("the adults list keeps the active order, then the turned-off after", () => {
  assert.deepEqual(activeThenTurnedOff(["b", "a", "c"], ["z", "y"]), ["b", "a", "c", "z", "y"]);
  assert.deepEqual(activeThenTurnedOff([], ["z"]), ["z"]);
  assert.deepEqual(activeThenTurnedOff(["a"], []), ["a"]);
});
