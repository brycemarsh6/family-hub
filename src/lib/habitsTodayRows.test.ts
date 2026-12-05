// Pins habitsToday.ts: which habits reach the Today list, in whose order, and
// what each row says. "Today" is Thursday 2026-11-05 throughout; the checks
// are plain calendar days, so the results are the same in every time zone.
// Siblings (all pin habitsToday.ts): habitsTodayVacation.test.ts, habitsTodayPlanned.test.ts, habitsTodayPast.test.ts, habitsTodayHours.test.ts.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allRequiredDoneToday,
  buildTodayPage,
  buildTodayRows,
  participantsAllowed,
  soloPersonId,
  todayLogsFrom,
  visibleInViewerOrder,
  type TodayHabitInput,
} from "./habitsToday";
import { d, flags, habit, logsFor, member, MONDAYS_ONLY, me, noLogs, old, stranger, today, withStreak } from "./testing/habitsTodayFixtures";

test("buildTodayRows: a habit not due today stays out", () => {
  const rows = buildTodayRows(me, [habit({ id: "mondays", schedule: "weekdays", weekdays: MONDAYS_ONLY })], noLogs, today);
  assert.deepEqual(rows, []);
});

test("buildTodayRows: a not-due habit appears when it is carried over", () => {
  const h = habit({ id: "mondays", schedule: "weekdays", weekdays: MONDAYS_ONLY, carryOver: true });
  const rows = buildTodayRows(me, [h], noLogs, today);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].carriedFrom, d(2026, 11, 2));
  assert.equal(rows[0].dueState, "none");
});

test("buildTodayRows: a not-due habit appears when already checked or skipped today", () => {
  const h = habit({ id: "mondays", schedule: "weekdays", weekdays: MONDAYS_ONLY });
  const checked = buildTodayRows(me, [h], logsFor("mondays", [{ day: today, status: "done", userId: "me" }]), today);
  assert.equal(checked.length, 1);
  assert.equal(checked[0].doneToday, true);
  const skipped = buildTodayRows(me, [h], logsFor("mondays", [{ day: today, status: "skipped", userId: "me" }]), today);
  assert.equal(skipped.length, 1);
  assert.equal(skipped[0].skippedToday, true);
  assert.equal(skipped[0].doneToday, false);
});

test("buildTodayRows: someone else's check does not bring a not-due habit back", () => {
  const h = habit({ id: "mondays", schedule: "weekdays", weekdays: MONDAYS_ONLY, participants: [member("me"), member("sib")] });
  const rows = buildTodayRows(me, [h], logsFor("mondays", [{ day: today, status: "done", userId: "sib" }]), today);
  assert.deepEqual(rows, []);
});

test("buildTodayRows: decision 85, a daily habit made today counts only the days left in the week", () => {
  const made = new Date("2026-11-05T19:00:00Z"); // midday Thursday in Denver
  const rows = buildTodayRows(me, [habit({ id: "new", createdAt: made })], noLogs, today);
  assert.equal(rows[0].progress?.target, 4); // Thu, Fri, Sat, Sun
  const older = buildTodayRows(me, [habit({ id: "older" })], noLogs, today);
  assert.equal(older[0].progress?.target, 7);
});

test("buildTodayRows: the row carries the everyone flag", () => {
  const rows = buildTodayRows(me, [habit({ id: "kitchen", everyone: true }), habit({ id: "solo" })], noLogs, today);
  assert.deepEqual(rows.map((r) => r.everyone), [true, false]);
});

test("visibleInViewerOrder: a private habit is hidden from someone who is not on it", () => {
  const secret = habit({ id: "secret", isPrivate: true, participants: [member("me")] });
  assert.deepEqual(visibleInViewerOrder(stranger, [secret]).map((h) => h.id), []);
  assert.deepEqual(visibleInViewerOrder(me, [secret]).map((h) => h.id), ["secret"]);
});

test("visibleInViewerOrder: a shared habit the viewer is not on is left out", () => {
  const theirs = habit({ id: "theirs", participants: [member("sib")] });
  assert.deepEqual(visibleInViewerOrder(me, [theirs]), []);
});

test("visibleInViewerOrder: the viewer's own sort order wins, then the oldest habit", () => {
  const a = habit({ id: "a", participants: [member("me", 2), member("sib", 0)] });
  const b = habit({ id: "b", participants: [member("me", 0), member("sib", 5)] });
  const c = habit({ id: "c", participants: [member("me", 0)], createdAt: new Date("2025-06-01T12:00:00Z") });
  assert.deepEqual(visibleInViewerOrder(me, [a, b, c]).map((h) => h.id), ["c", "b", "a"]);
});

test("buildTodayPage: rows follow the viewer's order and archived habits go to their own list, newest first", () => {
  const first = habit({ id: "first", participants: [member("me", 1)] });
  const second = habit({ id: "second", participants: [member("me", 0)] });
  const gone1 = habit({ id: "gone1", archivedAt: new Date("2026-10-01T12:00:00Z") });
  const gone2 = habit({ id: "gone2", archivedAt: new Date("2026-10-20T12:00:00Z") });
  const page = buildTodayPage(me, [first, second, gone1, gone2], noLogs, today);
  assert.deepEqual(page.rows.map((r) => r.id), ["second", "first"]);
  assert.deepEqual(page.manage.map((m) => m.id), ["second", "first"]);
  assert.deepEqual(page.archived.map((m) => m.id), ["gone2", "gone1"]);
  assert.equal(page.archived[0].archived, true);
});

test("todayLogsFrom: fourteen days back or the 1st of the month, whichever is earlier", () => {
  assert.deepEqual(todayLogsFrom(d(2026, 11, 5)), d(2026, 10, 22));
  assert.deepEqual(todayLogsFrom(d(2026, 11, 20)), d(2026, 11, 1));
});

test("buildTodayRows: the people on a row come in the same order for every viewer", () => {
  const later = new Date("2026-02-01T12:00:00Z");
  const people = [
    { ...member("zed"), joinedAt: old },
    { ...member("amy"), joinedAt: later },
    { ...member("bob"), joinedAt: old },
    member("me"),
  ];
  const shared = habit({ id: "shared", sharing: "together", participants: people });
  const reversed = habit({ id: "shared", sharing: "together", participants: [...people].reverse() });
  const order = (h: TodayHabitInput) => buildTodayRows(me, [h], noLogs, today)[0].participants.map((p) => p.userId);
  assert.deepEqual(order(shared), ["bob", "me", "zed", "amy"]);
  assert.deepEqual(order(reversed), order(shared));
});

test("participantsAllowed: household people pass, a stranger does not", () => {
  assert.equal(participantsAllowed(["a", "b"], ["a", "b", "c"]), true);
  assert.equal(participantsAllowed(["a", "x"], ["a", "b", "c"]), false);
});

test("participantsAllowed: someone already on the habit passes even if no longer in the household", () => {
  assert.equal(participantsAllowed(["a", "gone"], ["a", "b"], ["gone"]), true);
  assert.equal(participantsAllowed(["a", "gone"], ["a", "b"], []), false);
});

test("participantsAllowed: an empty pick is never allowed", () => {
  assert.equal(participantsAllowed([], ["a"], ["a"]), false);
});


test("buildTodayRows: the row carries the viewer's streak aged from the cache, with its label (decision 98)", () => {
  const h = habit({ id: "run", participants: [withStreak("me", 12, new Date("2026-11-04T00:00:00Z")), withStreak("sib", 1, new Date("2026-11-04T00:00:00Z"))] });
  const [row] = buildTodayRows(me, [h], noLogs, today);
  assert.equal(row.streak, 12);
  assert.equal(row.streakLabel, "12 days");
  assert.equal(row.streakUnit, "days");
  assert.deepEqual(row.participants.map((p) => [p.userId, p.streak, p.streakLabel]), [["me", 12, "12 days"], ["sib", 1, null]]);
});

test("buildTodayRows: a streak that went stale shows nothing; a vacation keeps it", () => {
  const h = habit({ id: "run", participants: [withStreak("me", 6, new Date("2026-11-01T00:00:00Z"))] });
  const [stale] = buildTodayRows(me, [h], noLogs, today);
  assert.equal(stale.streak, 0);
  assert.equal(stale.streakLabel, null);
  const away = new Map([["me", [{ start: d(2026, 11, 2), end: d(2026, 11, 4) }]]]);
  const [kept] = buildTodayRows(me, [h], noLogs, today, away);
  assert.equal(kept.streak, 6);
});

test("buildTodayRows: no cached streak means no label, and a weekly habit counts weeks", () => {
  const [none] = buildTodayRows(me, [habit({ id: "plain" })], noLogs, today);
  assert.equal(none.streak, 0);
  assert.equal(none.streakLabel, null);
  const weekly = habit({ id: "weekly", schedule: "weekly", times: 3, participants: [withStreak("me", 3, new Date("2026-11-05T00:00:00Z"))] });
  const [row] = buildTodayRows(me, [weekly], noLogs, today);
  assert.equal(row.streakLabel, "3 weeks");
});


test("allRequiredDoneToday: true when at least one is required and every required row is done or skipped", () => {
  assert.equal(allRequiredDoneToday([flags("required", true, false), flags("required", false, true)]), true);
});

test("allRequiredDoneToday: false while a required row is open, and false with nothing required", () => {
  assert.equal(allRequiredDoneToday([flags("required", true, false), flags("required", false, false)]), false);
  assert.equal(allRequiredDoneToday([]), false);
  assert.equal(allRequiredDoneToday([flags("open", false, false), flags("none", true, false)]), false);
});

test("allRequiredDoneToday: open and carried rows do not hold it back", () => {
  assert.equal(allRequiredDoneToday([flags("required", true, false), flags("open", false, false), flags("none", false, false)]), true);
});

test("soloPersonId: a one-person item stays that person's; new or shared items start from the viewer", () => {
  assert.equal(soloPersonId(["kid"], "parent"), "kid"); // a parent editing a kid's own chore keeps it the kid's
  assert.equal(soloPersonId(["parent"], "parent"), "parent");
  assert.equal(soloPersonId(undefined, "parent"), "parent"); // the New form
  assert.equal(soloPersonId(["kid", "parent"], "parent"), "parent"); // Together turned into Just me
  assert.equal(soloPersonId([], "parent"), "parent");
});

test("picture: a habit's picture reaches its Today row and its Manage item", () => {
  const h = habit({ id: "teeth", picture: "brush-teeth" });
  assert.equal(buildTodayRows(me, [h], noLogs, today)[0].picture, "brush-teeth");
  assert.equal(buildTodayRows(me, [habit({ id: "plain" })], noLogs, today)[0].picture, null);
});
