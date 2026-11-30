// Unit tests for the Calendar page's back-link check (mission 103, C3).
// Run with `npm test`.

import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarBackHref, withCalendarBack } from "./calendarBackLink";

test("accepts the planning session path, with or without week and topic", () => {
  assert.equal(calendarBackHref("/weekly-planning/session"), "/weekly-planning/session");
  assert.equal(
    calendarBackHref("/weekly-planning/session?week=2026-11-30&topic=abc"),
    "/weekly-planning/session?week=2026-11-30&topic=abc",
  );
  assert.equal(calendarBackHref("/weekly-planning/session?topic=clx9_a-B"), "/weekly-planning/session?topic=clx9_a-B");
  assert.equal(calendarBackHref(["/weekly-planning/session", "https://evil"]), "/weekly-planning/session");
});

test("refuses everything else", () => {
  for (const bad of [
    null,
    undefined,
    "",
    "https://evil",
    "https://evil/weekly-planning/session",
    "//evil",
    "//evil/weekly-planning/session",
    "/weekly-planning/sessionX",
    "/weekly-planning/session/",
    "/weekly-planning/session/../../calendar",
    "/calendar",
    "/weekly-planning",
    "javascript:alert(1)",
    "/weekly-planning/session\\evil",
    "/weekly-planning/session?week=2026-11-30#x",
    "/weekly-planning/session?next=/calendar",
    "/weekly-planning/session?week=2026-11-30&week=2026-12-07",
    "/weekly-planning/session?week=notadate",
    "/weekly-planning/session?topic=a%2Fb",
    "/weekly-planning/session%2F..%2Fevil",
    "%2Fweekly-planning%2Fsession",
    "/weekly-planning/session?topic=a b",
    "/weekly-planning/session?topic=a\nb",
    "/weekly-planning/session?topic",
    "/weekly-planning/session?topic=a=b",
  ]) {
    assert.equal(calendarBackHref(bad), null, String(bad));
  }
});

test("withCalendarBack carries only a valid back link", () => {
  assert.equal(withCalendarBack("date=2026-12-01&view=month", null), "date=2026-12-01&view=month");
  assert.equal(withCalendarBack("date=2026-12-01&view=month", "https://evil"), "date=2026-12-01&view=month");
  assert.equal(
    withCalendarBack("date=2026-12-01&view=month", "/weekly-planning/session?week=2026-11-30"),
    "date=2026-12-01&view=month&back=%2Fweekly-planning%2Fsession%3Fweek%3D2026-11-30",
  );
});
