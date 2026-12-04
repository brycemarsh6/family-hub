// Tests for the Calendar filter's per-face storage rules (mission 116). Pure functions only.

import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_CALENDAR_FILTER } from "./calendarFilter";
import { calendarFilterKey, calendarFilterToStore, readStoredCalendarFilter } from "./calendarFilterStore";

test("Everyone's key strings are byte-identical to before faces existed", () => {
  assert.equal(calendarFilterKey("abc123", null), "marshee:calendar-filter:abc123");
  assert.equal(calendarFilterKey(null, null), "marshee:calendar-filter:device");
});

test("a face adds its own key, different per face and from Everyone", () => {
  const everyone = calendarFilterKey("tablet", null);
  const emily = calendarFilterKey("tablet", "emily");
  const sam = calendarFilterKey("tablet", "sam");
  assert.equal(emily, "marshee:calendar-filter:tablet:viewing:emily");
  assert.notEqual(emily, sam);
  assert.notEqual(emily, everyone);
});

test("nothing saved is null under a face and the empty filter under Everyone", () => {
  assert.equal(readStoredCalendarFilter(null, "emily"), null);
  assert.equal(readStoredCalendarFilter(null, null), EMPTY_CALENDAR_FILTER);
});

test("a saved filter comes back as it was, under a face too", () => {
  const raw = '{"hiddenPeople":["a"],"hiddenCalendars":["marshee"]}';
  const expected = { hiddenPeople: ["a"], hiddenCalendars: ["marshee"] };
  assert.deepEqual(readStoredCalendarFilter(raw, "emily"), expected);
  assert.deepEqual(readStoredCalendarFilter(raw, null), expected);
});

test("malformed text under a face is the empty filter, not null", () => {
  assert.equal(readStoredCalendarFilter("{not json", "emily"), EMPTY_CALENDAR_FILTER);
  assert.equal(readStoredCalendarFilter('{"hiddenPeople":"a"}', "emily"), EMPTY_CALENDAR_FILTER);
});

test("nothing hidden is written under a face and removed under Everyone", () => {
  assert.equal(calendarFilterToStore(EMPTY_CALENDAR_FILTER, null), null);
  assert.equal(calendarFilterToStore(EMPTY_CALENDAR_FILTER, "emily"), '{"hiddenPeople":[],"hiddenCalendars":[]}');
});

test("a narrowed filter is written the same way under a face and under Everyone", () => {
  const filter = { hiddenPeople: ["a"], hiddenCalendars: [] };
  assert.equal(calendarFilterToStore(filter, null), JSON.stringify(filter));
  assert.equal(calendarFilterToStore(filter, "emily"), JSON.stringify(filter));
});
