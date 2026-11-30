// Pins the "Open Marshee on" vocabulary: eleven pages, Dashboard first, Lists
// offered, Settings absent, and a toStartPage that never throws and never lets an
// unknown or off-site value through.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_START_PAGE,
  START_PAGE_OPTIONS,
  isStartPage,
  START_PAGE_WORDS,
  startPageLabel,
  toStartPage,
} from "./startPage";

test("START_PAGE_OPTIONS: eleven pages, Dashboard first, Lists yes, no Settings", () => {
  assert.equal(START_PAGE_OPTIONS.length, 11);
  assert.equal(START_PAGE_OPTIONS[0].href, "/");
  assert.equal(START_PAGE_OPTIONS[0].label, "Dashboard");
  const hrefs = START_PAGE_OPTIONS.map((option) => option.href);
  assert.ok(hrefs.includes("/lists"));
  assert.ok(!hrefs.includes("/settings"));
  assert.equal(new Set(hrefs).size, hrefs.length);
});

test("Weekly Planning is an adults-only row, never a start page", () => {
  assert.ok(!START_PAGE_OPTIONS.some((option) => option.href === "/weekly-planning"));
  assert.equal(toStartPage("/weekly-planning"), "/");
});

test("DEFAULT_START_PAGE is the Dashboard", () => {
  assert.equal(DEFAULT_START_PAGE, "/");
});

test("Lists is offered as a start page", () => {
  assert.equal(toStartPage("/lists"), "/lists");
  assert.equal(isStartPage("/lists"), true);
});

test("toStartPage: every option passes through", () => {
  for (const option of START_PAGE_OPTIONS) assert.equal(toStartPage(option.href), option.href);
});

test("toStartPage: garbage falls back to the Dashboard without throwing", () => {
  for (const raw of [
    null,
    undefined,
    "",
    "/lists/abc",
    "/settings",
    "https://evil.example",
    "//evil.example",
    "/calendar/x",
    42,
    {},
  ]) {
    assert.equal(toStartPage(raw), "/");
  }
});

test("startPageLabel: names each option, unknown reads as Dashboard", () => {
  for (const option of START_PAGE_OPTIONS) assert.equal(startPageLabel(option.href), option.label);
  assert.equal(startPageLabel("/lists"), "Lists");
  assert.equal(startPageLabel(null), "Dashboard");
});

test("START_PAGE_WORDS are pinned", () => {
  assert.deepEqual(START_PAGE_WORDS, {
    label: "Open Marshee on",
    helpSelf: "Where you land after you sign in.",
    helpTablet: "Where a tap on the slideshow or the black screen takes the tablet.",
    saveError: "Couldn't save the start page. Check your connection and try again.",
    notAllowed: "Only parents, admins and the wall tablet can change this.",
    notAPage: "That isn't a page you can start on.",
  });
});

test("isStartPage: true for every option, false for anything else", () => {
  for (const option of START_PAGE_OPTIONS) assert.equal(isStartPage(option.href), true);
  for (const raw of [null, undefined, "", "/lists/abc", "/settings", "https://evil.example", 5, {}]) {
    assert.equal(isStartPage(raw), false);
  }
});
