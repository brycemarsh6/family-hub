import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  GUIDE_STEP_COUNT,
  GUIDE_WORDS,
  guideAddress,
  guidePictureWords,
  guideStepOf,
  guideStepWords,
  shouldAutoOpenGuide,
} from "./googleLinkGuide";

describe("guideAddress", () => {
  it("drops the port", () => {
    assert.equal(guideAddress("localhost:3000"), "localhost");
  });
  it("lowercases", () => {
    assert.equal(guideAddress("SmithFamily.COM"), "smithfamily.com");
  });
  it("falls back to Marshee for null and empty", () => {
    assert.equal(guideAddress(null), "Marshee");
    assert.equal(guideAddress(""), "Marshee");
    assert.equal(guideAddress("   "), "Marshee");
  });
  it("leaves a plain host alone", () => {
    assert.equal(guideAddress("smithfamily.com"), "smithfamily.com");
  });
});

describe("shouldAutoOpenGuide", () => {
  it("opens when nothing is linked", () => {
    assert.equal(shouldAutoOpenGuide([], "me"), true);
  });
  it("opens when only someone else linked", () => {
    assert.equal(shouldAutoOpenGuide([{ userId: "other" }], "me"), true);
  });
  it("does not open once the viewer linked their own", () => {
    assert.equal(shouldAutoOpenGuide([{ userId: "other" }, { userId: "me" }], "me"), false);
  });
});

describe("guide words", () => {
  it("has four steps that name the address", () => {
    const steps = guideStepWords("smithfamily.com");
    assert.equal(steps.length, GUIDE_STEP_COUNT);
    assert.equal(guideStepOf(0), "Step 1 of 4");
    assert.equal(guideStepOf(3), "Step 4 of 4");
    assert.equal(steps[1].action, "Tap Advanced, then Go to smithfamily.com (unsafe).");
    assert.equal(guidePictureWords("smithfamily.com").wantsAccess, "smithfamily.com wants access to your Google Account");
  });
  it("uses no em or en dashes anywhere", () => {
    const all = [
      ...Object.values(GUIDE_WORDS),
      ...guideStepWords("example.com").flatMap((step) => [step.title, step.body, step.action ?? ""]),
      ...Object.values(guidePictureWords("example.com")),
      guideStepOf(0),
    ];
    for (const text of all) assert.equal(/[\u2013\u2014]/.test(text), false, text);
  });
});
