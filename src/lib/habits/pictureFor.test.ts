// Pins the picker's rules in pictureFor.ts: the quit-word rule (a name that
// starts with Skip, Stop, Quit, Don't, Avoid or No can only match a "No ..."
// picture), the "run" exception, and the grouped prefix search.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  HABIT_PICTURE_GROUPS,
  HABIT_PICTURES,
  HABIT_QUIT_PICTURES,
} from "./habitPictures";
import { habitPictureLabel } from "./habitPictures";
import { matchPicture, pictureFor, pictureToSave, searchHabitPictures, shownPictureLabel } from "./pictureFor";

test("quit words never pick the habit being given up", () => {
  assert.notEqual(matchPicture("Skip breakfast"), "eat-breakfast");
  assert.equal(matchPicture("Skip breakfast"), null);
  assert.equal(matchPicture("Stop snacking"), null);
  assert.notEqual(matchPicture("Quit running"), "go-for-a-run");
  assert.equal(matchPicture("Don't eat sugar"), "no-sugar");
  assert.equal(matchPicture("Avoid soda"), "no-soda");
  assert.equal(matchPicture("Eat breakfast"), "eat-breakfast");
});

test("quit-word names still reach their No pictures", () => {
  assert.equal(matchPicture("No phone in bed"), "no-phone");
  assert.equal(matchPicture("No screens at dinner"), "screen-time-limit");
  assert.equal(matchPicture("No impulse buys"), "no-spend-day");
  for (const id of HABIT_QUIT_PICTURES) {
    assert.ok(HABIT_PICTURES.some((p) => p.id === id), id);
  }
});

test("run: only a name about running shows the runner, longer phrases still win", () => {
  assert.equal(matchPicture("Run"), "go-for-a-run");
  assert.equal(matchPicture("Run 5k"), "go-for-a-run");
  assert.equal(matchPicture("Run 3 miles"), "go-for-a-run");
  assert.equal(matchPicture("Run 2 km"), "go-for-a-run");
  assert.equal(matchPicture("Run 2 loads"), null);
  for (const name of ["Trail run", "Long run", "Daily run", "Run 30 minutes", "Run laps", "Run a half marathon"]) {
    assert.equal(matchPicture(name), "go-for-a-run", name);
  }
  assert.equal(matchPicture("Go for a run"), "go-for-a-run");
  assert.equal(matchPicture("Morning run"), "go-for-a-run");
  assert.equal(matchPicture("Run the washer"), null);
  assert.equal(matchPicture("Run the sprinklers"), null);
  assert.equal(matchPicture("Run the Roomba"), null);
  assert.equal(matchPicture("Costco run"), null);
  assert.equal(matchPicture("Run the dishwasher"), "load-dishwasher");
  assert.equal(matchPicture("Run errands"), "grocery-shopping");
  assert.equal(matchPicture("Run the vacuum"), "vacuum");
  assert.equal(matchPicture("Run the dryer"), "switch-to-dryer");
  assert.equal(matchPicture("Run the laundry"), "do-laundry");
  assert.equal(matchPicture("Errands"), "grocery-shopping");
});

test("dishes: load and unload stay apart", () => {
  assert.equal(matchPicture("Load the dishes"), "load-dishwasher");
  assert.equal(matchPicture("Unload the dishes"), "unload-dishwasher");
});

test("search: empty gives all 161 in 16 groups, in group order", () => {
  const all = searchHabitPictures("");
  assert.equal(all.length, 16);
  assert.deepEqual(all.map((g) => g.group), [...HABIT_PICTURE_GROUPS]);
  assert.equal(all.reduce((n, g) => n + g.pictures.length, 0), 161);
  assert.equal(searchHabitPictures("  the ").length, 16);
});

test("search: each word is a prefix of a label or keyword word", () => {
  const ids = (q: string) => searchHabitPictures(q).flatMap((g) => g.pictures.map((p) => p.id));
  assert.ok(ids("tee").includes("brush-teeth"));
  assert.ok(ids("BRUSH tee").includes("brush-teeth"));
  assert.ok(ids("dishes").includes("load-dishwasher"));
  assert.ok(!ids("tee").includes("make-bed"));
  assert.ok(searchHabitPictures("tee").every((g) => g.pictures.every((p) => p.group === g.group)));
});

test("search: nonsense finds nothing", () => {
  assert.deepEqual(searchHabitPictures("zzqxj"), []);
  assert.deepEqual(searchHabitPictures("tee zzqxj"), []);
});

test("shownPictureLabel names the shown picture, or null for the outline icon", () => {
  assert.equal(shownPictureLabel({ picture: "brush-teeth", title: "Anything" }), habitPictureLabel("brush-teeth"));
  assert.equal(shownPictureLabel({ picture: null, title: "Run" }), "Go for a run");
  assert.equal(shownPictureLabel({ picture: "none", title: "Run" }), null);
  assert.equal(shownPictureLabel({ picture: null, title: "zzzz" }), null);
  assert.equal(pictureFor({ picture: "removed-picture", title: "Run" }), "go-for-a-run");
});

test("pictureToSave is null for the name's own match, else the pick", () => {
  assert.equal(pictureToSave("Run", "go-for-a-run"), null);
  assert.equal(pictureToSave("Run", "brush-teeth"), "brush-teeth");
  assert.equal(pictureToSave("Run", "none"), "none");
  assert.equal(pictureToSave("zzzz", "brush-teeth"), "brush-teeth");
});
