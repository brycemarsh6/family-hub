// Pins tabletFaces.ts: who gets a face and what a faces save may store.

import { test } from "node:test";
import assert from "node:assert/strict";
import { TABLET_FACES_WORDS, cleanHiddenFaceIds, faceSwitchFailed, facesFor, hiddenAmong } from "./tabletFaces";
import type { HouseholdPerson } from "./householdPeople";

const person = (id: string): HouseholdPerson => ({ id, displayName: id, avatarColor: "blue" });
const people = [person("a"), person("b"), person("c")];

test("facesFor: nobody hidden keeps everyone in order", () => {
  assert.deepEqual(facesFor(people, []).map((p) => p.id), ["a", "b", "c"]);
});

test("facesFor: hidden people are dropped, order kept, unknown hidden ids ignored", () => {
  assert.deepEqual(facesFor(people, ["b", "gone"]).map((p) => p.id), ["a", "c"]);
  assert.deepEqual(facesFor(people, ["a", "b", "c"]), []);
});

test("cleanHiddenFaceIds: known ids pass, repeats are dropped", () => {
  assert.deepEqual(cleanHiddenFaceIds(["a", "c", "a"], ["a", "b", "c"]), ["a", "c"]);
  assert.deepEqual(cleanHiddenFaceIds([], ["a"]), []);
});

test("cleanHiddenFaceIds: a non-array, a non-string or an unknown id is null", () => {
  assert.equal(cleanHiddenFaceIds("a", ["a"]), null);
  assert.equal(cleanHiddenFaceIds(null, ["a"]), null);
  assert.equal(cleanHiddenFaceIds(undefined, ["a"]), null);
  assert.equal(cleanHiddenFaceIds({ 0: "a" }, ["a"]), null);
  assert.equal(cleanHiddenFaceIds([1], ["a"]), null);
  assert.equal(cleanHiddenFaceIds(["a", "zzz"], ["a"]), null);
});

test("hiddenAmong: drops stored ids of people who are gone, and the result passes cleanHiddenFaceIds", () => {
  const emily = [person("emily")];
  const kept = hiddenAmong(emily, ["grandpa", "emily"]);
  assert.deepEqual(kept, ["emily"]);
  assert.deepEqual(cleanHiddenFaceIds(kept, emily.map((p) => p.id)), ["emily"]);
  // Positive control: the raw stored list is what the strict check refuses.
  assert.equal(cleanHiddenFaceIds(["grandpa", "emily"], ["emily"]), null);
});

test("faceSwitchFailed: names the tapped face by first name, Everyone for null, saveError for an unknown id", () => {
  const faces: HouseholdPerson[] = [{ id: "e", displayName: "Emily Marsh", avatarColor: "blue" }];
  assert.equal(faceSwitchFailed("e", faces), "Couldn't switch to Emily. Try again.");
  assert.equal(faceSwitchFailed(null, faces), "Couldn't switch to Everyone. Try again.");
  assert.equal(faceSwitchFailed("gone", faces), TABLET_FACES_WORDS.saveError);
});

test("TABLET_FACES_WORDS.staleViewSave is the approved line", () => {
  assert.equal(TABLET_FACES_WORDS.staleViewSave, "Couldn't save that. Try again.");
});
