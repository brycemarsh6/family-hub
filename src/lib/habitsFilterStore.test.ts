// Tests for the Habits filter's remembered People (mission 111). Pure functions only.

import { test } from "node:test";
import assert from "node:assert/strict";
import { habitsFilterKey, parseStoredHiddenPeople } from "./habitsFilterStore";

test("the key is per login, and 'device' when there is no login", () => {
  assert.equal(habitsFilterKey("user-1"), "marshee:habits-filter:user-1");
  assert.equal(habitsFilterKey(null), "marshee:habits-filter:device");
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
