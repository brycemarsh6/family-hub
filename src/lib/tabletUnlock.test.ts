import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { unlockedPin } from "./tabletUnlock";

describe("unlockedPin", () => {
  it("is null with no unlock", () => {
    assert.equal(unlockedPin(null, 0), null);
  });

  it("gives the PIN while the screensaver count has not moved", () => {
    assert.equal(unlockedPin({ pin: "1234", count: 2 }, 2), "1234");
  });

  it("forgets the PIN once the screensaver has come on again", () => {
    assert.equal(unlockedPin({ pin: "1234", count: 2 }, 3), null);
  });
});
