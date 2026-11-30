// Unit tests for the screenshot's sticky-bar offset (mission 103, C3).

import { test } from "node:test";
import assert from "node:assert/strict";
import { stickyOverrideStyle } from "./stickyCaptureOffset";

test("a bottom bar that sticks above its flow position is moved up by the gap", () => {
  const style = stickyOverrideStyle({ left: 16, top: 700 }, { left: 16, top: 1500 });
  assert.deepEqual(style, { position: "relative", top: "-800px", left: "0px", bottom: "auto", right: "auto" });
});

test("a bar that has not stuck is left where it is", () => {
  const style = stickyOverrideStyle({ left: 0, top: 120 }, { left: 0, top: 120 });
  assert.equal(style.top, "0px");
  assert.equal(style.left, "0px");
});

test("a pinned top bar is moved down by how far the page scrolled past it", () => {
  const style = stickyOverrideStyle({ left: 0, top: 0 }, { left: 0, top: -340 });
  assert.equal(style.top, "340px");
});
