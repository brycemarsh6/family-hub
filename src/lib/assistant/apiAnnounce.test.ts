import { test } from "node:test";
import assert from "node:assert/strict";
import {
  API_UPDATED_EVENT_TYPE,
  buildApiAnnouncement,
  diffEndpoints,
  endpointList,
} from "./apiAnnounce";
import { FIRST_RUN_BASELINE } from "./apiAnnounceBaseline";
import { operations } from "./openapi";

const REWARDS = [
  "GET /rewards",
  "GET /rewards/history",
  "GET /rewards/recent",
  "POST /rewards",
  "PATCH /rewards/{id}",
  "DELETE /rewards/{id}",
  "POST /rewards/adjustments",
];

const FIRST_MESSAGE = [
  "Marshee has new things you can do",
  "---",
  "Re-read /api/assistant/v1/openapi.json before you use these.",
  "New (7):",
  ...REWARDS,
].join("\n");

test("the event type is api.updated", () => {
  assert.equal(API_UPDATED_EVENT_TYPE, "api.updated");
});

test("endpointList keeps registry order and drops later duplicates", () => {
  const list = endpointList([
    { method: "GET", path: "/b" },
    { method: "POST", path: "/a" },
    { method: "GET", path: "/b" },
    { method: "GET", path: "/a" },
  ]);
  assert.deepEqual(list, ["GET /b", "POST /a", "GET /a"]);
});

test("added only: new title, instruction first, New block", () => {
  const diff = diffEndpoints(["GET /a"], ["GET /a", "GET /b", "POST /b"]);
  assert.deepEqual(diff, { added: ["GET /b", "POST /b"], removed: [] });
  assert.deepEqual(buildApiAnnouncement(diff), {
    title: "Marshee has new things you can do",
    body: [
      "Re-read /api/assistant/v1/openapi.json before you use these.",
      "New (2):",
      "GET /b",
      "POST /b",
    ].join("\n"),
  });
});

test("removed only: the title and first line switch", () => {
  const diff = diffEndpoints(["GET /a", "GET /b"], ["GET /a"]);
  assert.deepEqual(diff, { added: [], removed: ["GET /b"] });
  assert.deepEqual(buildApiAnnouncement(diff), {
    title: "Some Marshee calls were removed",
    body: [
      "Re-read /api/assistant/v1/openapi.json.",
      "No longer available (1), stop using it:",
      "GET /b",
    ].join("\n"),
  });
});

test("both: new title, New block then removed block", () => {
  const diff = diffEndpoints(["GET /a", "GET /old"], ["GET /a", "GET /new"]);
  assert.deepEqual(buildApiAnnouncement(diff), {
    title: "Marshee has new things you can do",
    body: [
      "Re-read /api/assistant/v1/openapi.json before you use these.",
      "New (1):",
      "GET /new",
      "No longer available (1), stop using it:",
      "GET /old",
    ].join("\n"),
  });
});

test("no change gives null", () => {
  const diff = diffEndpoints(["GET /a", "GET /b"], ["GET /a", "GET /b"]);
  assert.equal(buildApiAnnouncement(diff), null);
});

test("reordering gives null", () => {
  const diff = diffEndpoints(["GET /a", "GET /b", "GET /c"], ["GET /c", "GET /a", "GET /b"]);
  assert.deepEqual(diff, { added: [], removed: [] });
  assert.equal(buildApiAnnouncement(diff), null);
});

test("removed order follows the stored list, added order follows today's", () => {
  const diff = diffEndpoints(["GET /z", "GET /y", "GET /keep"], ["GET /n2", "GET /keep", "GET /n1"]);
  assert.deepEqual(diff.added, ["GET /n2", "GET /n1"]);
  assert.deepEqual(diff.removed, ["GET /z", "GET /y"]);
});

test("plural says them, singular says it", () => {
  const two = buildApiAnnouncement({ added: [], removed: ["GET /a", "GET /b"] });
  assert.ok(two?.body.includes("No longer available (2), stop using them:"));
  const one = buildApiAnnouncement({ added: [], removed: ["GET /a"] });
  assert.ok(one?.body.includes("No longer available (1), stop using it:"));
});

test("a 12-endpoint list prints all 12", () => {
  const added = Array.from({ length: 12 }, (_, i) => `GET /thing${i + 1}`);
  const built = buildApiAnnouncement({ added, removed: [] });
  assert.ok(built);
  const lines = built.body.split("\n");
  assert.equal(lines[1], "New (12):");
  assert.deepEqual(lines.slice(2), added);
});

// At merge (mission 104) today's registry was the baseline plus exactly the 7
// Rewards endpoints; the live test proved the first message. These checks stay
// true when a later PR adds endpoints, so adding one never needs a test edit.
test("the registry still has every baseline endpoint and all 7 Rewards ones, in order", () => {
  const diff = diffEndpoints(FIRST_RUN_BASELINE, endpointList(operations));
  assert.deepEqual(diff.removed, []);
  assert.deepEqual(diff.added.filter((line) => REWARDS.includes(line)), REWARDS);
});

test("the first message matches Bryce's approved words character for character", () => {
  const built = buildApiAnnouncement({ added: REWARDS, removed: [] });
  assert.ok(built);
  assert.equal(`${built.title}\n---\n${built.body}`, FIRST_MESSAGE);
});

test("every baseline line is unique", () => {
  assert.equal(new Set(FIRST_RUN_BASELINE).size, FIRST_RUN_BASELINE.length);
  assert.equal(FIRST_RUN_BASELINE.length, 67);
});
