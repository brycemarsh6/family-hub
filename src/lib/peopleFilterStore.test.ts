// Tests for the People filters' remembered people (missions 111 and 117). Pure functions only.

import { test } from "node:test";
import assert from "node:assert/strict";
import { peopleFilterKey, hiddenPeopleToStore, parseStoredHiddenPeople, readStoredHiddenPeople } from "./peopleFilterStore";

test("the key is per login, and 'device' when there is no login", () => {
  assert.equal(peopleFilterKey("habits", "user-1", null), "marshee:habits-filter:user-1");
  assert.equal(peopleFilterKey("habits", null, null), "marshee:habits-filter:device");
});

test("Everyone's key strings are byte-identical to before faces existed", () => {
  assert.equal(peopleFilterKey("habits", "abc123", null), "marshee:habits-filter:abc123");
  assert.equal(peopleFilterKey("habits", null, null), "marshee:habits-filter:device");
});

test("a face adds its own key, different per face and from Everyone", () => {
  const everyone = peopleFilterKey("habits", "tablet", null);
  const emily = peopleFilterKey("habits", "tablet", "emily");
  const sam = peopleFilterKey("habits", "tablet", "sam");
  assert.equal(emily, "marshee:habits-filter:tablet:viewing:emily");
  assert.notEqual(emily, sam);
  assert.notEqual(emily, everyone);
});

test("nothing saved is null under a face and nobody hidden under Everyone", () => {
  assert.equal(readStoredHiddenPeople(null, "emily"), null);
  assert.deepEqual(readStoredHiddenPeople(null, null), []);
  assert.deepEqual(readStoredHiddenPeople('{"hiddenPeople":["a"]}', "emily"), ["a"]);
});

test("malformed text under a face is nobody hidden, not null", () => {
  assert.deepEqual(readStoredHiddenPeople("{not json", "emily"), []);
  assert.deepEqual(readStoredHiddenPeople('{"hiddenPeople":"a"}', "emily"), []);
});

test("nobody hidden is written under a face and removed under Everyone", () => {
  assert.equal(hiddenPeopleToStore([], "emily"), '{"hiddenPeople":[]}');
  assert.equal(hiddenPeopleToStore([], null), null);
  assert.equal(hiddenPeopleToStore(["a"], null), '{"hiddenPeople":["a"]}');
  assert.equal(hiddenPeopleToStore(["a"], "emily"), '{"hiddenPeople":["a"]}');
});

test("a saved list comes back as it was", () => {
  assert.deepEqual(parseStoredHiddenPeople('{"hiddenPeople":["a","b"]}'), ["a", "b"]);
  assert.deepEqual(parseStoredHiddenPeople('{"hiddenPeople":[]}'), []);
});

test("nothing saved, or bad JSON, is nobody hidden", () => {
  assert.deepEqual(parseStoredHiddenPeople(null), []);
  assert.deepEqual(parseStoredHiddenPeople(""), []);
  assert.deepEqual(parseStoredHiddenPeople("{not json"), []);
});

test("the wrong shape is nobody hidden", () => {
  assert.deepEqual(parseStoredHiddenPeople("null"), []);
  assert.deepEqual(parseStoredHiddenPeople('"a"'), []);
  assert.deepEqual(parseStoredHiddenPeople('["a"]'), []);
  assert.deepEqual(parseStoredHiddenPeople("{}"), []);
  assert.deepEqual(parseStoredHiddenPeople('{"hiddenPeople":"a"}'), []);
  assert.deepEqual(parseStoredHiddenPeople('{"hiddenPeople":{"a":1}}'), []);
});

test("one non-text entry spoils the whole list", () => {
  assert.deepEqual(parseStoredHiddenPeople('{"hiddenPeople":["a",1]}'), []);
  assert.deepEqual(parseStoredHiddenPeople('{"hiddenPeople":["a",null]}'), []);
});

test("duplicates are dropped, order kept", () => {
  assert.deepEqual(parseStoredHiddenPeople('{"hiddenPeople":["a","b","a"]}'), ["a", "b"]);
});

test("To-do's keys are its own, different from Habits'", () => {
  assert.equal(peopleFilterKey("todo", "u1", null), "marshee:todo-filter:u1");
  assert.equal(peopleFilterKey("todo", "u1", "p1"), "marshee:todo-filter:u1:viewing:p1");
  assert.equal(peopleFilterKey("todo", null, null), "marshee:todo-filter:device");
  assert.notEqual(peopleFilterKey("todo", "u1", null), peopleFilterKey("habits", "u1", null));
  assert.notEqual(peopleFilterKey("todo", "u1", "p1"), peopleFilterKey("habits", "u1", "p1"));
});

test("Habits keys are byte-identical to before the rename", () => {
  assert.equal(peopleFilterKey("habits", "u1", null), "marshee:habits-filter:u1");
  assert.equal(peopleFilterKey("habits", "u1", "p1"), "marshee:habits-filter:u1:viewing:p1");
  assert.equal(peopleFilterKey("habits", null, null), "marshee:habits-filter:device");
});
