// Real unit tests (node:test, zero new dependencies) for the edit helpers in
// dashboardLayout.ts that the Customize sheet uses: nextWidgetUid, addWidget,
// removeWidget, setWidgetLook and reorderWidgets. Run with `npm test`.
// Siblings: dashboardLayoutParse.test.ts (parsing and the default),
// dashboardLayoutUpgrade.test.ts and dashboardLayoutItems.test.ts.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  addWidget,
  nextWidgetUid,
  removeWidget,
  reorderWidgets,
  setWidgetLook,
  type DashboardLayout,
} from "./dashboardLayout";
import { MAX_DASHBOARD_WIDGETS } from "./dashboardWidgets";

const uids = (layout: DashboardLayout) => layout.widgets.map((w) => w.uid);

// --- nextWidgetUid ----------------------------------------------------

test("nextWidgetUid: the kind when free, else the smallest free number from 2", () => {
  assert.equal(nextWidgetUid([], "habits"), "habits");
  assert.equal(nextWidgetUid(["goals"], "habits"), "habits");
  assert.equal(nextWidgetUid(["habits"], "habits"), "habits-2");
  assert.equal(nextWidgetUid(["habits", "habits-2"], "habits"), "habits-3");
  assert.equal(nextWidgetUid(["habits", "habits-3"], "habits"), "habits-2");
  assert.equal(nextWidgetUid(new Set(["habits", "habits-2", "habits-3"]), "habits"), "habits-4");
});

// --- edits ------------------------------------------------------------

test("addWidget: appends with the next free uid, snaps the size, does not mutate", () => {
  const before = JSON.stringify(DEFAULT_DASHBOARD_LAYOUT);
  const one = addWidget(DEFAULT_DASHBOARD_LAYOUT, "habits", "m");
  assert.equal(JSON.stringify(DEFAULT_DASHBOARD_LAYOUT), before);
  assert.deepEqual(one.widgets[10], { uid: "habits-2", kind: "habits", size: "m" });
  assert.equal(one.widgets.length, 11);
  const two = addWidget(one, "chores", "xl");
  assert.deepEqual(two.widgets[11], { uid: "chores-2", kind: "chores", size: "l" });
  assert.equal(addWidget(DEFAULT_DASHBOARD_LAYOUT, "todayMeals", "s").widgets[10].size, "s");
  assert.equal(addWidget(DEFAULT_DASHBOARD_LAYOUT, "grocery", "xl").widgets[10].size, "l");
  assert.equal(addWidget(DEFAULT_DASHBOARD_LAYOUT, "inventory", "xl").widgets[10].size, "m");
});

test("addWidget: a no-op at the cap", () => {
  let layout: DashboardLayout = { version: 2, widgets: [] };
  for (let i = 0; i < MAX_DASHBOARD_WIDGETS + 3; i++) layout = addWidget(layout, "recipes", "s");
  assert.equal(layout.widgets.length, MAX_DASHBOARD_WIDGETS);
  assert.equal(addWidget(layout, "grocery", "s"), layout);
  assert.equal(new Set(uids(layout)).size, MAX_DASHBOARD_WIDGETS);
});

test("removeWidget: drops one instance by uid, leaves the rest, ignores an unknown uid", () => {
  const before = JSON.stringify(DEFAULT_DASHBOARD_LAYOUT);
  const out = removeWidget(addWidget(DEFAULT_DASHBOARD_LAYOUT, "habits", "m"), "habits");
  assert.deepEqual(uids(out), ["calendar", "lists", "todayMeals", "chores", "goals", "inventory", "grocery", "expiring", "recipes", "habits-2"]);
  assert.deepEqual(removeWidget(DEFAULT_DASHBOARD_LAYOUT, "nope"), DEFAULT_DASHBOARD_LAYOUT);
  assert.equal(JSON.stringify(DEFAULT_DASHBOARD_LAYOUT), before);
  assert.deepEqual(removeWidget({ version: 2, widgets: [{ uid: "a", kind: "recipes", size: "s" }] }, "a").widgets, []);
});

test("setWidgetLook at a new size: changes one instance, snaps, does not mutate", () => {
  const before = JSON.stringify(DEFAULT_DASHBOARD_LAYOUT);
  const out = setWidgetLook(DEFAULT_DASHBOARD_LAYOUT, "inventory", "m");
  assert.equal(JSON.stringify(DEFAULT_DASHBOARD_LAYOUT), before);
  assert.equal(out.widgets.find((w) => w.uid === "inventory")?.size, "m");
  assert.equal(out.widgets.filter((w) => w.size === "s").length, 2);
  assert.equal(setWidgetLook(DEFAULT_DASHBOARD_LAYOUT, "inventory", "xl").widgets[6].size, "m");
  assert.equal(setWidgetLook(DEFAULT_DASHBOARD_LAYOUT, "chores", "s").widgets[4].size, "m");
  assert.deepEqual(setWidgetLook(DEFAULT_DASHBOARD_LAYOUT, "nope", "m"), DEFAULT_DASHBOARD_LAYOUT);
});

// --- reorder ----------------------------------------------------------

test("reorderWidgets follows the given uids and keeps each widget's settings", () => {
  const order = uids(DEFAULT_DASHBOARD_LAYOUT);
  const reversed = [...order].reverse();
  const layout = reorderWidgets(DEFAULT_DASHBOARD_LAYOUT, reversed);
  assert.deepEqual(uids(layout), reversed);
  assert.deepEqual(layout.widgets.map((w) => w.size), DEFAULT_DASHBOARD_LAYOUT.widgets.map((w) => w.size).reverse());
});

test("reorderWidgets ignores unknown uids and keeps widgets the list forgot", () => {
  const order = uids(DEFAULT_DASHBOARD_LAYOUT);
  const layout = reorderWidgets(DEFAULT_DASHBOARD_LAYOUT, ["nope", order[2]]);
  assert.equal(layout.widgets.length, order.length);
  assert.equal(layout.widgets[0].uid, order[2]);
  assert.deepEqual(uids(layout).slice(1), order.filter((u) => u !== order[2]));
});

test("reorderWidgets tells two instances of one kind apart", () => {
  const two = addWidget(DEFAULT_DASHBOARD_LAYOUT, "habits", "m");
  const moved = reorderWidgets(two, ["habits-2", ...uids(two).filter((u) => u !== "habits-2")]);
  assert.deepEqual(moved.widgets[0], { uid: "habits-2", kind: "habits", size: "m" });
});

// --- styles (W3) ---------------------------------------------------------

const habitsLayout = (size: "s" | "m" | "l" | "xl", style?: "list" | "rings" | "bars" | "week" | "ring" | "barsGrid" | "weekReport"): DashboardLayout => ({
  version: 2,
  widgets: [{ uid: "habits", kind: "habits", size, ...(style ? { style } : {}) }],
});

test("setWidgetLook: sets size and style together, keeps the style only when allowed", () => {
  assert.deepEqual(setWidgetLook(habitsLayout("m"), "habits", "l", "week").widgets[0], { uid: "habits", kind: "habits", size: "l", style: "week" });
  assert.equal(setWidgetLook(habitsLayout("l", "week"), "habits", "m", "week").widgets[0].style, undefined);
  assert.equal(setWidgetLook(habitsLayout("l", "week"), "habits", "xl").widgets[0].style, undefined);
  // a size the kind lacks snaps first, then the style is checked at the snapped size
  assert.deepEqual(setWidgetLook({ version: 2, widgets: [{ uid: "chores", kind: "chores", size: "m" }] }, "chores", "xl", "list").widgets[0], {
    uid: "chores",
    kind: "chores",
    size: "l",
    style: "list",
  });
  assert.equal(setWidgetLook(habitsLayout("l", "week"), "other", "s", "ring").widgets[0].style, "week");
});

test("setWidgetLook with the widget's own style: kept when still allowed at the new size, else dropped", () => {
  assert.equal(setWidgetLook(habitsLayout("l", "bars"), "habits", "m", "bars").widgets[0].style, "bars");
  assert.equal(setWidgetLook(habitsLayout("l", "week"), "habits", "m", "week").widgets[0].style, undefined);
  assert.equal(setWidgetLook(habitsLayout("l", "bars"), "habits", "xl", "bars").widgets[0].style, undefined);
  assert.equal(setWidgetLook(habitsLayout("l"), "habits", "m").widgets[0].size, "m");
});

test("addWidget: keeps an allowed style, drops a disallowed one", () => {
  assert.equal(addWidget({ version: 2, widgets: [] }, "habits", "l", "week").widgets[0].style, "week");
  assert.equal(addWidget({ version: 2, widgets: [] }, "habits", "m", "week").widgets[0].style, undefined);
  assert.equal("style" in addWidget({ version: 2, widgets: [] }, "recipes", "m", "list").widgets[0], false);
});
