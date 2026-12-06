// Pins dashboardPicks.ts: foreign picks are dropped, picked order is kept, the
// wall tablet's layout leaves out the two habit tiles, Showing keeps picked
// order and a toggle adds at the end or removes (decisions 138, 132, 136, 137).

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  addWidget,
  parseDashboardLayout,
  serializeDashboardLayout,
  setWidgetItems,
} from "./dashboardLayout";
import {
  TABLET_EVERYONE_LAYOUT_KEY,
  keepOwnPicks,
  kindsForViewer,
  layoutForViewer,
  layoutFromStore,
  picksOf,
  splitPicks,
  tabletViewKey,
  togglePick,
} from "./dashboardPicks";
import { DASHBOARD_WIDGET_KINDS } from "./dashboardWidgets";

test("keepOwnPicks drops ids that are not the viewer's and keeps picked order", () => {
  assert.deepEqual(keepOwnPicks(["c", "x", "a", "gone"], ["a", "b", "c"]), ["c", "a"]);
});

test("keepOwnPicks with nothing allowed or nothing picked is empty", () => {
  assert.deepEqual(keepOwnPicks(["a"], []), []);
  assert.deepEqual(keepOwnPicks([], ["a"]), []);
});

test("picksOf reads one widget's items, empty when it has none", () => {
  const layout = setWidgetItems(addWidget(DEFAULT_DASHBOARD_LAYOUT, "habits", "m"), "habits", ["h2", "h1"]);
  const widget = (uid: string) => layout.widgets.find((w) => w.uid === uid)!;
  assert.deepEqual(picksOf(widget("habits")), ["h2", "h1"]);
  assert.deepEqual(picksOf(widget("habits-2")), []);
  assert.deepEqual(picksOf(widget("goals")), []);
  assert.deepEqual(picksOf(widget("chores")), []);
});

test("the tablet's layout leaves out habits and chores and keeps the rest in order", () => {
  const ids = layoutForViewer(DEFAULT_DASHBOARD_LAYOUT, "everyone").widgets.map((w) => w.uid);
  assert.deepEqual(ids, ["calendar", "lists", "todayMeals", "goals", "inventory", "grocery", "expiring", "recipes"]);
});

test("the tablet drops every instance of an off-tablet kind and keeps sizes", () => {
  const two = addWidget(addWidget(DEFAULT_DASHBOARD_LAYOUT, "habits", "m"), "inventory", "m");
  const out = layoutForViewer(two, "everyone");
  assert.equal(out.version, 2);
  assert.deepEqual(out.widgets.map((w) => `${w.uid}:${w.size}`), [
    "calendar:l", "lists:l", "todayMeals:m", "goals:m", "inventory:s", "grocery:s", "expiring:s", "recipes:m", "inventory-2:m",
  ]);
  assert.equal(two.widgets.length, 12);
});

test("a person's layout is returned as it is", () => {
  assert.equal(layoutForViewer(DEFAULT_DASHBOARD_LAYOUT, "person"), DEFAULT_DASHBOARD_LAYOUT);
});

// --- picker ----------------------------------------------------------

const items = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

test("splitPicks puts picked items first in picked order and the rest in the given order", () => {
  const { showing, notShowing } = splitPicks(items, ["c", "a"]);
  assert.deepEqual(showing.map((i) => i.id), ["c", "a"]);
  assert.deepEqual(notShowing.map((i) => i.id), ["b", "d"]);
});

test("splitPicks with nothing picked shows nothing and lists everything under Not showing", () => {
  const { showing, notShowing } = splitPicks(items, []);
  assert.deepEqual(showing, []);
  assert.equal(notShowing.length, 4);
});

test("splitPicks leaves out a pick that is no longer pickable", () => {
  const { showing, notShowing } = splitPicks(items, ["gone", "b"]);
  assert.deepEqual(showing.map((i) => i.id), ["b"]);
  assert.deepEqual(notShowing.map((i) => i.id), ["a", "c", "d"]);
});

test("togglePick adds an unpicked item at the end", () => {
  assert.deepEqual(togglePick(items, ["c"], "a"), ["c", "a"]);
});

test("togglePick removes a picked item and keeps the others in order", () => {
  assert.deepEqual(togglePick(items, ["c", "a", "b"], "a"), ["c", "b"]);
  assert.deepEqual(togglePick(items, ["a"], "a"), []);
});

test("togglePick drops picks that are no longer pickable", () => {
  assert.deepEqual(togglePick(items, ["gone", "a"], "b"), ["a", "b"]);
});

// --- the tablet's own layout (mission 112) ------------------------------

test("the Everyone row's key is 'everyone'", () => {
  assert.equal(TABLET_EVERYONE_LAYOUT_KEY, "everyone");
});

test("layoutFromStore with nothing stored gives the default, minus Habits and Chores for the device", () => {
  const tablet = layoutForViewer(DEFAULT_DASHBOARD_LAYOUT, "everyone");
  assert.deepEqual(layoutFromStore(null, "everyone"), tablet);
  assert.deepEqual(layoutFromStore(undefined, "everyone"), tablet);
  assert.deepEqual(layoutFromStore(null, "person"), DEFAULT_DASHBOARD_LAYOUT);
  assert.deepEqual(layoutFromStore("", "person"), DEFAULT_DASHBOARD_LAYOUT);
});

test("layoutFromStore keeps only Calendar for the device and all three for a person", () => {
  let layout = parseDashboardLayout({ version: 2, widgets: [] });
  layout = addWidget(layout, "habits", "m");
  layout = addWidget(layout, "chores", "m");
  layout = addWidget(layout, "calendar", "m");
  const stored = serializeDashboardLayout(layout);
  assert.deepEqual(layoutFromStore(stored, "everyone").widgets.map((w) => w.kind), ["calendar"]);
  assert.deepEqual(layoutFromStore(stored, "person").widgets.map((w) => w.kind), ["habits", "chores", "calendar"]);
});

test("layoutFromStore repairs garbage the way the parser does and never shows Habits or Chores on the device", () => {
  const garbage = "{not json";
  const out = layoutFromStore(garbage, "everyone");
  assert.deepEqual(out, layoutForViewer(parseDashboardLayout(garbage), "everyone"));
  assert.equal(out.widgets.some((w) => w.kind === "habits" || w.kind === "chores"), false);
});

test("kindsForViewer: the device gets no habits or chores, in registry order; a person gets every kind", () => {
  const device = kindsForViewer("everyone");
  assert.equal(device.includes("habits"), false);
  assert.equal(device.includes("chores"), false);
  assert.deepEqual(device, DASHBOARD_WIDGET_KINDS.filter((k) => k !== "habits" && k !== "chores"));
  assert.deepEqual(kindsForViewer("person"), [...DASHBOARD_WIDGET_KINDS]);
});

test("tabletViewKey: no person is the shared Everyone row; a person's row is keyed by their id in both columns", () => {
  assert.deepEqual(tabletViewKey(null), { viewKey: TABLET_EVERYONE_LAYOUT_KEY, personId: null });
  assert.deepEqual(tabletViewKey("emily"), { viewKey: "emily", personId: "emily" });
});
