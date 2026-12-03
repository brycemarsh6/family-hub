// Pins settleFaceTap: a good tap gives no line, a failed one (refused or thrown) gives the warn line.

import { test } from "node:test";
import assert from "node:assert/strict";
import { settleFaceTap } from "./tabletFaceTap";
import type { HouseholdPerson } from "./householdPeople";

const faces: HouseholdPerson[] = [{ id: "e", displayName: "Emily Marsh", avatarColor: "blue" }];

test("settleFaceTap: a good tap gives no line", async () => {
  assert.equal(await settleFaceTap("e", faces, async () => ({})), null);
});

test("settleFaceTap: a refused tap gives the line with the face's name", async () => {
  assert.equal(await settleFaceTap("e", faces, async () => ({ error: "no" })), "Couldn't switch to Emily. Try again.");
});

test("settleFaceTap: a thrown network failure gives the same line, never SAVE_FAILED", async () => {
  const line = await settleFaceTap("e", faces, async () => {
    throw new TypeError("Failed to fetch");
  });
  assert.equal(line, "Couldn't switch to Emily. Try again.");
});

test("settleFaceTap: the Everyone face names Everyone", async () => {
  assert.equal(await settleFaceTap(null, faces, async () => ({ error: "no" })), "Couldn't switch to Everyone. Try again.");
});
