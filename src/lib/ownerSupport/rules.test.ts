import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  dayInZone,
  pruneStamps,
  rateLimited,
  refusalStatus,
  usableSupportKey,
} from "./rules";

const open = { ownerCopy: false, keyUsable: true, keyMatches: true, limited: false };

test("refusal order: owner copy is 404 even with a good key", () => {
  assert.equal(refusalStatus({ ...open, ownerCopy: true }), 404);
});
test("refusal order: no usable key is 404 before the key is compared", () => {
  assert.equal(refusalStatus({ ...open, keyUsable: false, keyMatches: false }), 404);
  assert.equal(refusalStatus({ ...open, keyUsable: false, limited: true }), 404);
});
test("refusal order: a wrong key is 401, even when limited", () => {
  assert.equal(refusalStatus({ ...open, keyMatches: false }), 401);
  assert.equal(refusalStatus({ ...open, keyMatches: false, limited: true }), 401);
});
test("refusal order: limited is 429, otherwise proceed", () => {
  assert.equal(refusalStatus({ ...open, limited: true }), 429);
  assert.equal(refusalStatus(open), null);
});

test("key length: 31 characters is refused, 32 accepted", () => {
  assert.equal(usableSupportKey("a".repeat(31)), null);
  assert.equal(usableSupportKey("a".repeat(32)), "a".repeat(32));
});
test("key length: whitespace is trimmed before counting", () => {
  assert.equal(usableSupportKey(` ${"a".repeat(31)} `), null);
  assert.equal(usableSupportKey(`\n${"a".repeat(32)}\n`), "a".repeat(32));
  assert.equal(usableSupportKey(" ".repeat(40)), null);
  assert.equal(usableSupportKey(undefined), null);
  assert.equal(usableSupportKey(""), null);
});

test("rate window: 29 recent is fine, 30 is limited", () => {
  const now = 1_000_000;
  assert.equal(rateLimited(Array(RATE_LIMIT_MAX - 1).fill(now - 10), now), false);
  assert.equal(rateLimited(Array(RATE_LIMIT_MAX).fill(now - 10), now), true);
});
test("rate window: a stamp exactly one window old no longer counts", () => {
  const now = 1_000_000;
  const stamps = Array(RATE_LIMIT_MAX).fill(now - RATE_LIMIT_WINDOW_MS);
  assert.equal(rateLimited(stamps, now), false);
  assert.equal(rateLimited(Array(RATE_LIMIT_MAX).fill(now - RATE_LIMIT_WINDOW_MS + 1), now), true);
});
test("rate window: pruneStamps drops the old ones only", () => {
  const now = 1_000_000;
  assert.deepEqual(pruneStamps([now - RATE_LIMIT_WINDOW_MS, now - 5], now), [now - 5]);
});

test("day: a household-zone midnight splits the same instant into two days", () => {
  // 2026-03-02 06:59:59Z is still Mar 1 in Denver (MST, UTC-7); one second later is Mar 2.
  assert.equal(dayInZone(new Date("2026-03-02T06:59:59Z"), "America/Denver"), "2026-03-01");
  assert.equal(dayInZone(new Date("2026-03-02T07:00:00Z"), "America/Denver"), "2026-03-02");
  assert.equal(dayInZone(new Date("2026-03-02T06:59:59Z"), "UTC"), "2026-03-02");
});
test("day: zero padded, null for no instant", () => {
  assert.equal(dayInZone(new Date("2026-01-05T12:00:00Z"), "America/Denver"), "2026-01-05");
  assert.equal(dayInZone(null, "America/Denver"), null);
});
