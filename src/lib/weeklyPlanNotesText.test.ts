// Pins the Notes box's merge of the old Review and Plan texts (weeklyPlanNotesText.ts).

import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeNotesText } from "./weeklyPlanNotesText";

test("review alone, or nothing, comes back as saved", () => {
  assert.equal(mergeNotesText("Went well\n", ""), "Went well\n");
  assert.equal(mergeNotesText("Went well", "   \n"), "Went well");
  assert.equal(mergeNotesText("", ""), "");
});

test("a plan alone shows trimmed, with no leading blank lines", () => {
  assert.equal(mergeNotesText("", "  Call Sam  "), "Call Sam");
  assert.equal(mergeNotesText(" \n", "Call Sam"), "Call Sam");
});

test("review and plan join with one blank line, however they end or start", () => {
  assert.equal(mergeNotesText("Went well", "Do better"), "Went well\n\nDo better");
  assert.equal(mergeNotesText("Went well\n\n", "\n Do better\n"), "Went well\n\nDo better");
});
