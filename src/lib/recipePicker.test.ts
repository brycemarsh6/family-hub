// Pins recipePicker.ts: the pure helpers behind the slot sheet's recipe
// picker (source label, starting tag for a slot, cookbook grouping).

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pickableCookbooks,
  recipeSourceLabel,
  recipesInCookbook,
  recipesInNoCookbook,
  tagIdForSlot,
  tagsWithSlotFirst,
  totalTimeLabel,
  type PickerCookbook,
  type PickerRecipe,
} from "./recipePicker";

function recipe(id: string): PickerRecipe {
  return {
    id,
    title: id,
    ingredients: "",
    tagIds: [],
    rating: null,
    lastCookedAt: null,
    prepTime: null,
    cookTime: null,
    sourceUrl: null,
  };
}

test("recipeSourceLabel: the website name without www", () => {
  assert.equal(recipeSourceLabel("https://www.allrecipes.com/recipe/123/soup"), "allrecipes.com");
  assert.equal(recipeSourceLabel("https://cooking.nytimes.com/x"), "cooking.nytimes.com");
});

test("recipeSourceLabel: no link, blank or unreadable is Added by hand", () => {
  assert.equal(recipeSourceLabel(null), "Added by hand");
  assert.equal(recipeSourceLabel(""), "Added by hand");
  assert.equal(recipeSourceLabel("   "), "Added by hand");
  assert.equal(recipeSourceLabel("not a link"), "Added by hand");
});

test("tagIdForSlot: matches the slot name ignoring case and spaces", () => {
  const tags = [
    { id: "t1", name: "Breakfast" },
    { id: "t2", name: " dinner " },
  ];
  assert.equal(tagIdForSlot("Dinner", tags), "t2");
  assert.equal(tagIdForSlot("breakfast ", tags), "t1");
});

test("tagIdForSlot: null when no tag has the slot's name", () => {
  assert.equal(tagIdForSlot("Snack", [{ id: "t1", name: "Dinner" }]), null);
  assert.equal(tagIdForSlot("Dinner", []), null);
  assert.equal(tagIdForSlot("  ", [{ id: "t1", name: "" }]), null);
});

const COOKBOOKS: PickerCookbook[] = [
  { id: "c1", title: "Weeknights", recipeIds: ["a", "b"] },
  { id: "c2", title: "Empty", recipeIds: [] },
  { id: "c3", title: "Baking", recipeIds: ["b"] },
];

test("pickableCookbooks: drops empty cookbooks and sorts A to Z", () => {
  assert.deepEqual(
    pickableCookbooks(COOKBOOKS).map((cookbook) => cookbook.title),
    ["Baking", "Weeknights"],
  );
});

test("recipesInNoCookbook and recipesInCookbook split the library", () => {
  const all = [recipe("a"), recipe("b"), recipe("c")];
  assert.deepEqual(recipesInNoCookbook(all, COOKBOOKS).map((r) => r.id), ["c"]);
  assert.deepEqual(recipesInCookbook(all, COOKBOOKS[0]).map((r) => r.id), ["a", "b"]);
  assert.deepEqual(recipesInNoCookbook(all, []).map((r) => r.id), ["a", "b", "c"]);
});

test("totalTimeLabel: sums prep and cook, null when unreadable", () => {
  assert.equal(totalTimeLabel("10 min", "15 min"), "25 min");
  assert.equal(totalTimeLabel("1 hour", "15 min"), "1 hr 15 min");
  assert.equal(totalTimeLabel("1 hour", null), "1 hr");
  assert.equal(totalTimeLabel("a while", null), null);
  assert.equal(totalTimeLabel(null, null), null);
});

const ROW_TAGS = [
  { id: "t1", name: "Breakfast" },
  { id: "t2", name: "Lunch" },
  { id: "t3", name: " dinner " },
  { id: "t4", name: "Soup" },
];

test("tagsWithSlotFirst: the slot's tag moves to the front", () => {
  assert.equal(tagsWithSlotFirst("Dinner", ROW_TAGS)[0].id, "t3");
});

test("tagsWithSlotFirst: the rest keep their order", () => {
  assert.deepEqual(
    tagsWithSlotFirst("Dinner", ROW_TAGS).map((tag) => tag.id),
    ["t3", "t1", "t2", "t4"],
  );
});

test("tagsWithSlotFirst: no match gives the same order, as a new array", () => {
  const result = tagsWithSlotFirst("Snack", ROW_TAGS);
  assert.deepEqual(result, ROW_TAGS);
  assert.notEqual(result, ROW_TAGS);
});

test("tagsWithSlotFirst: matches ignoring case", () => {
  assert.deepEqual(
    tagsWithSlotFirst("LUNCH", ROW_TAGS).map((tag) => tag.id),
    ["t2", "t1", "t3", "t4"],
  );
});
