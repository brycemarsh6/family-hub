import { test } from "node:test";
import assert from "node:assert/strict";
import { dashboardWordsFor } from "./dashboardAudienceWords";

test("a phone keeps every word it has today", () => {
  assert.deepEqual(dashboardWordsFor({ tablet: false }), {
    customizeTitle: "Customize dashboard",
    sheetNote: null,
    onDashboard: "On your dashboard",
    emptyTitle: "Your dashboard is empty.",
    full: "Your dashboard is full. Remove a widget to add another.",
    habitsPickerTitle: "Habits on your dashboard",
    goalsPickerTitle: "Goals on your dashboard",
  });
});

test("the tablet's Everyone view says this dashboard, with no note", () => {
  assert.deepEqual(dashboardWordsFor({ tablet: true, personName: null }), {
    customizeTitle: "Customize dashboard",
    sheetNote: null,
    onDashboard: "On this dashboard",
    emptyTitle: "This dashboard is empty.",
    full: "This dashboard is full. Remove a widget to add another.",
    habitsPickerTitle: "Habits on this dashboard",
    goalsPickerTitle: "Goals on this dashboard",
  });
});

test("the tablet under a face names the person by first name", () => {
  const words = dashboardWordsFor({ tablet: true, personName: "Emily Marsh" });
  assert.equal(words.customizeTitle, "Customize Emily's dashboard");
  assert.equal(words.sheetNote, "Only the tablet changes. Emily's phone stays the same.");
  assert.equal(words.onDashboard, "On this dashboard");
  assert.equal(words.emptyTitle, "This dashboard is empty.");
  assert.equal(words.full, "This dashboard is full. Remove a widget to add another.");
  assert.equal(words.habitsPickerTitle, "Habits on this dashboard");
  assert.equal(words.goalsPickerTitle, "Goals on this dashboard");
});

test("a phone never gets a name or a note, even with a person around", () => {
  assert.equal(dashboardWordsFor({ tablet: false }).sheetNote, null);
  assert.notEqual(dashboardWordsFor({ tablet: true, personName: "Emily" }).customizeTitle, dashboardWordsFor({ tablet: false }).customizeTitle);
});
