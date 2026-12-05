// Pins habitPictures.ts and pictureFor.ts: the library matches the files in
// public/habit-pictures exactly, the matcher picks the right picture for the
// look-alikes (sweep / mop / vacuum, the prayers, load / unload dishwasher),
// and pictureFor honours a saved picture, "none", and the name match. The
// habit ideas are checked in habitIdeas.test.ts (habits/ never imports them).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import {
  HABIT_NO_PICTURE,
  HABIT_PICTURES,
  HABIT_PICTURE_GROUPS,
  HABIT_PICTURE_IDS,
  isHabitPicture,
  toHabitPicture,
} from "./habitPictures";
import { matchPicture, pictureFor } from "./pictureFor";

const FOLDER = join(process.cwd(), "public", "habit-pictures");

test("the library lists exactly the picture files, both directions", () => {
  const files = readdirSync(FOLDER)
    .filter((f) => f.endsWith(".webp"))
    .map((f) => f.slice(0, -".webp".length))
    .sort();
  assert.equal(HABIT_PICTURE_IDS.length, 161);
  assert.equal(files.length, 161);
  assert.deepEqual([...HABIT_PICTURE_IDS].sort(), files);
});

test("ids are unique, groups are all used, every picture has keywords", () => {
  assert.equal(new Set(HABIT_PICTURE_IDS).size, HABIT_PICTURE_IDS.length);
  assert.equal(HABIT_PICTURE_GROUPS.length, 16);
  const groups: readonly string[] = HABIT_PICTURE_GROUPS;
  const used = new Set<string>(HABIT_PICTURES.map((p) => p.group));
  for (const g of groups) assert.ok(used.has(g), `unused group ${g}`);
  for (const p of HABIT_PICTURES) {
    assert.ok(groups.includes(p.group), `${p.id}: group not listed`);
    assert.ok(p.keywords.length >= 1, `${p.id}: no keywords`);
  }
});

test("toHabitPicture keeps an id or none, anything else is null", () => {
  assert.equal(toHabitPicture("brush-teeth"), "brush-teeth");
  assert.equal(toHabitPicture("none"), "none");
  assert.equal(toHabitPicture("removed-picture"), null);
  assert.equal(toHabitPicture(null), null);
  assert.equal(toHabitPicture(7), null);
});

test("isHabitPicture accepts ids only", () => {
  assert.equal(isHabitPicture("brush-teeth"), true);
  assert.equal(isHabitPicture("none"), false);
  assert.equal(isHabitPicture("nope"), false);
  assert.equal(isHabitPicture(null), false);
  assert.equal(isHabitPicture(7), false);
});

function check(cases: Array<[string, string | null]>) {
  for (const [title, id] of cases) {
    assert.equal(matchPicture(title), id, `"${title}"`);
  }
}

test("floors: sweep, mop and vacuum stay apart", () => {
  check([
    ["Sweep", "sweep"],
    ["Sweep the floor", "sweep"],
    ["Sweep the porch", "sweep-porch"],
    ["Mop", "mop"],
    ["Mop the kitchen floor", "mop"],
    ["Vacuum", "vacuum"],
    ["Vacuum the living room", "vacuum"],
    ["Vacuum the floors", "vacuum"],
    ["Tidy the living room", "tidy-living-room"],
  ]);
});

test("the five prayers", () => {
  check([
    ["Morning prayer", "morning-prayer"],
    ["Night prayer", "night-prayer"],
    ["Evening prayer", "night-prayer"],
    ["Bedtime prayer", "night-prayer"],
    ["Family prayer", "family-prayer"],
    ["Couple prayer", "couples-prayer"],
    ["Couples prayer", "couples-prayer"],
    ["Personal prayer", "personal-prayer"],
    ["Prayer", "personal-prayer"],
    ["Say my prayers", "personal-prayer"],
  ]);
});

test("load and unload dishwasher", () => {
  check([
    ["Load the dishwasher", "load-dishwasher"],
    ["Load dishwasher", "load-dishwasher"],
    ["Run the dishwasher", "load-dishwasher"],
    ["Unload the dishwasher", "unload-dishwasher"],
    ["Empty the dishwasher", "unload-dishwasher"],
  ]);
});

test("everyday names", () => {
  check([
    ["Brush teeth", "brush-teeth"],
    ["Brush your teeth", "brush-teeth"],
    ["Brush hair", "brush-hair"],
    ["Take out the trash", "take-out-trash"],
    ["Feed the pets", "feed-pet"],
    ["Walk the dog", "walk-dog"],
    ["Make the bed", "make-bed"],
    ["Scripture study", "study-scriptures"],
    ["Read scriptures", "study-scriptures"],
    ["Family scripture study", "family-scripture-study"],
    ["Shoes on", "shoes-on"],
    ["Put shoes in the closet", "shoes-in-closet"],
    ["Do a load of laundry", "do-laundry"],
    ["Read a book", "read-a-book"],
    ["Read the Book of Mormon", "book-of-mormon"],
    ["Sleep 8 hours", "sleep-8-hours"],
  ]);
});

test("names with no picture give null", () => {
  check([
    ["", null],
    ["Zzqx", null],
    ["Call the plumber", null],
  ]);
});

test("pictureFor: saved id, none, unknown id, null", () => {
  assert.equal(
    pictureFor({ picture: "mop", title: "Brush teeth" }),
    "mop",
  );
  assert.equal(
    pictureFor({ picture: HABIT_NO_PICTURE, title: "Brush teeth" }),
    null,
  );
  assert.equal(
    pictureFor({ picture: "removed-picture", title: "Brush teeth" }),
    "brush-teeth",
  );
  assert.equal(pictureFor({ picture: null, title: "Brush teeth" }), "brush-teeth");
  assert.equal(pictureFor({ picture: null, title: "Zzqx" }), null);
});

test("every picture is the best match for its own label", () => {
  for (const p of HABIT_PICTURES) {
    assert.equal(matchPicture(p.label), p.id, `label "${p.label}"`);
  }
});

test("habit ideas and kid words", () => {
  const cases: [string, string | null][] = [
    ["In bed by 10", "bedtime"],
    ["Bed by 8", "bedtime"],
    ["Read", "read-a-book"],
    ["Reading", "read-a-book"],
    ["Read scriptures", "study-scriptures"],
    ["Call a parent or sibling", "call-a-friend"],
    ["Call mom", "call-a-friend"],
    ["Call dad", "call-a-friend"],
    ["Home for dinner", "family-dinner"],
    ["Go on a family hike", "go-for-a-walk"],
    ["Hike", "go-for-a-walk"],
    ["Try a new recipe", "cook-dinner"],
    ["Kitchen reset before bed", "wipe-counters"],
    ["No impulse buys", "no-spend-day"],
    ["Plan the work week", "weekly-review"],
    ["Work on a skill for 30 minutes", "learn-something"],
    ["Dinner", null],
    ["Chores", null],
    ["Help mom", null],
    ["Kitchen dance party", null],
    ["Run errands", "grocery-shopping"],
    ["Grocery run", "grocery-shopping"],
    ["Costco run", "go-for-a-run"],
    ["Go for a run", "go-for-a-run"],
    ["Morning run", "go-for-a-run"],
    ["Jogging", "go-for-a-run"],
    ["Get out of bed", "wake-up"],
    ["Pay the gas bill", "pay-bills"],
    ["Take the trash cans out", "take-out-trash"],
  ];
  for (const [title, id] of cases) assert.equal(matchPicture(title), id, title);
});
