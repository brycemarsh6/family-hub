// Tests dashboardWidgetOptions.ts (cleaning, defaults, the Customize row's
// detail line) and how dashboardLayout.ts keeps a widget's options: through
// the parser, setWidgetOptions, and every other edit. Run with `npm test`.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CALENDAR_WIDGET_DEFAULTS,
  LISTS_TODO_CHOICE,
  LISTS_WIDGET_DEFAULTS,
  calendarOptionsOf,
  cleanWidgetOptions,
  listsOptionsOf,
  widgetLookLabel,
  widgetRowDetail,
  widgetRowNames,
} from "./dashboardWidgetOptions";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  addWidget,
  parseDashboardLayout,
  reorderWidgets,
  serializeDashboardLayout,
  setWidgetItems,
  setWidgetLook,
  setWidgetOptions,
  type DashboardLayout,
} from "./dashboardLayout";
import { TODO_CHOICE } from "./lists/listsTile";

const calendarOf = (layout: DashboardLayout) => layout.widgets.find((w) => w.uid === "calendar");
const stored = (options: unknown, kind = "calendar"): unknown => ({
  version: 2,
  widgets: [{ uid: kind, kind, size: "l", options }],
});

test("cleanWidgetOptions: calendar keeps valid keys only and drops the rest", () => {
  assert.deepEqual(cleanWidgetOptions("calendar", { tasksOnly: true, wholeDay: false, days: 7 }), {
    tasksOnly: true,
    wholeDay: false,
    days: 7,
  });
  assert.deepEqual(cleanWidgetOptions("calendar", { tasksOnly: "yes", wholeDay: 1, days: 5, extra: true }), undefined);
  assert.deepEqual(cleanWidgetOptions("calendar", { tasksOnly: true, days: "3", junk: 1 }), { tasksOnly: true });
  assert.deepEqual(cleanWidgetOptions("calendar", { days: 3 }), { days: 3 });
});

test("cleanWidgetOptions: anything that is not an object, or any other kind, gives undefined", () => {
  for (const raw of [null, undefined, 5, "x", true, {}]) assert.equal(cleanWidgetOptions("calendar", raw), undefined);
  assert.equal(cleanWidgetOptions("habits", { tasksOnly: true }), undefined);
  assert.equal(cleanWidgetOptions("recipes", { days: 3 }), undefined);
});

test("calendarOptionsOf fills the defaults", () => {
  assert.deepEqual(CALENDAR_WIDGET_DEFAULTS, { tasksOnly: false, wholeDay: false, days: 3 });
  assert.deepEqual(calendarOptionsOf({}), CALENDAR_WIDGET_DEFAULTS);
  assert.deepEqual(calendarOptionsOf({ options: { days: 7 } }), { tasksOnly: false, wholeDay: false, days: 7 });
});

test("widgetRowDetail: size, plus Tasks only on a Calendar that has it on", () => {
  assert.equal(widgetRowDetail({ kind: "calendar", size: "l" }), "Large");
  assert.equal(widgetRowDetail({ kind: "calendar", size: "l", options: { wholeDay: true } }), "Large");
  assert.equal(widgetRowDetail({ kind: "calendar", size: "l", options: { tasksOnly: true } }), "Large, Tasks only");
  assert.equal(widgetRowDetail({ kind: "habits", size: "m" }), "Medium, List");
});

test("parse: calendar options are kept and cleaned, other kinds lose theirs", () => {
  const out = parseDashboardLayout(stored({ tasksOnly: true, days: 5, wholeDay: "no", x: 1 }));
  assert.deepEqual(out.widgets[0].options, { tasksOnly: true });
  assert.ok(!("options" in parseDashboardLayout(stored({ days: 5 })).widgets[0]));
  assert.ok(!("options" in parseDashboardLayout(stored({ tasksOnly: true }, "habits")).widgets[0]));
  const full = parseDashboardLayout(stored({ tasksOnly: false, wholeDay: true, days: 7 }));
  assert.deepEqual(parseDashboardLayout(serializeDashboardLayout(full)), full);
});

test("setWidgetOptions: merges, cleans, ignores an unknown uid and a kind with no options", () => {
  const before = JSON.stringify(DEFAULT_DASHBOARD_LAYOUT);
  const one = setWidgetOptions(DEFAULT_DASHBOARD_LAYOUT, "calendar", { tasksOnly: true });
  assert.equal(JSON.stringify(DEFAULT_DASHBOARD_LAYOUT), before);
  assert.deepEqual(calendarOf(one)?.options, { tasksOnly: true });
  const two = setWidgetOptions(one, "calendar", { days: 7 });
  assert.deepEqual(calendarOf(two)?.options, { tasksOnly: true, days: 7 });
  const off = setWidgetOptions(two, "calendar", { tasksOnly: false });
  assert.deepEqual(calendarOf(off)?.options, { tasksOnly: false, days: 7 });
  assert.deepEqual(calendarOf(setWidgetOptions(one, "calendar", { days: 5 as never }))?.options, { tasksOnly: true });
  assert.deepEqual(setWidgetOptions(DEFAULT_DASHBOARD_LAYOUT, "nope", { tasksOnly: true }), DEFAULT_DASHBOARD_LAYOUT);
  assert.deepEqual(setWidgetOptions(DEFAULT_DASHBOARD_LAYOUT, "habits", { tasksOnly: true }), DEFAULT_DASHBOARD_LAYOUT);
});

test("options survive setWidgetLook, add, reorder and setWidgetItems", () => {
  const set = setWidgetOptions(DEFAULT_DASHBOARD_LAYOUT, "calendar", { wholeDay: true, days: 7 });
  const want = { wholeDay: true, days: 7 };
  assert.deepEqual(calendarOf(setWidgetLook(set, "calendar", "xl"))?.options, want);
  assert.deepEqual(calendarOf(addWidget(set, "calendar", "m"))?.options, want);
  assert.deepEqual(calendarOf(reorderWidgets(set, ["recipes", "calendar"]))?.options, want);
  assert.deepEqual(calendarOf(setWidgetItems(set, "habits", ["h1"]))?.options, want);
  assert.equal(addWidget(set, "calendar", "m").widgets.at(-1)?.uid, "calendar-2");
  assert.ok(!("options" in addWidget(set, "calendar", "m").widgets.at(-1)!));
});

// --- styles in the Customize row (W3, decisions 212 and 289) ---------------

test("widgetRowDetail: size, then style for a kind with styles, then Tasks only", () => {
  assert.equal(widgetRowDetail({ kind: "habits", size: "m" }), "Medium, List");
  assert.equal(widgetRowDetail({ kind: "habits", size: "l", style: "week" }), "Large, Week");
  assert.equal(widgetRowDetail({ kind: "habits", size: "m", style: "week" }), "Medium, List");
  assert.equal(widgetRowDetail({ kind: "habits", size: "xl", style: "weekReport" }), "Extra large, Week report");
  assert.equal(widgetRowDetail({ kind: "chores", size: "m" }), "Medium, List");
  assert.equal(widgetRowDetail({ kind: "calendar", size: "l", options: { tasksOnly: true } }), "Large, Tasks only");
  assert.equal(widgetRowDetail({ kind: "inventory", size: "s" }), "Small");
});

test("widgetLookLabel: size then style for a kind with styles, size alone without, a disallowed style reads as the default", () => {
  assert.equal(widgetLookLabel("habits", "l", "week"), "Large, Week");
  assert.equal(widgetLookLabel("habits", "l"), "Large, List");
  assert.equal(widgetLookLabel("habits", "m", "week"), "Medium, List");
  assert.equal(widgetLookLabel("habits", "s", "ring"), "Small, Ring");
  assert.equal(widgetLookLabel("inventory", "m"), "Medium");
  assert.equal(widgetLookLabel("inventory", "m", "list"), "Medium");
});

test("widgetRowNames: numbers only widgets that read the same (decision 212)", () => {
  const w = (uid: string, size: "s" | "m" | "l", style?: "ring" | "week") => ({ uid, kind: "habits" as const, size, ...(style ? { style } : {}) });
  assert.deepEqual(widgetRowNames([w("a", "s", "ring"), w("b", "s", "ring")]), { a: "Habits", b: "Habits 2" });
  assert.deepEqual(widgetRowNames([w("a", "s", "ring"), w("b", "l", "week")]), { a: "Habits", b: "Habits" });
  assert.deepEqual(widgetRowNames([w("a", "s", "ring"), w("b", "s", "ring"), w("c", "s", "ring")]), { a: "Habits", b: "Habits 2", c: "Habits 3" });
  assert.deepEqual(widgetRowNames([{ uid: "x", kind: "recipes", size: "m" }]), { x: "Recipes" });
});

// --- the Lists tile's option (L4) ------------------------------------------

test("cleanWidgetOptions lists: keeps todo and an id-shaped list, drops everything else", () => {
  assert.deepEqual(cleanWidgetOptions("lists", { list: "todo" }), { list: "todo" });
  assert.deepEqual(cleanWidgetOptions("lists", { list: "cmabc123XYZ_-9" }), { list: "cmabc123XYZ_-9" });
  assert.deepEqual(cleanWidgetOptions("lists", { list: "x".repeat(40) }), { list: "x".repeat(40) });
  assert.equal(cleanWidgetOptions("lists", { list: 5 }), undefined);
  assert.equal(cleanWidgetOptions("lists", { list: "x".repeat(41) }), undefined);
  assert.equal(cleanWidgetOptions("lists", { list: "a b" }), undefined);
  assert.equal(cleanWidgetOptions("lists", { list: "" }), undefined);
  assert.equal(cleanWidgetOptions("lists", { tasksOnly: true, days: 7 }), undefined);
  assert.deepEqual(cleanWidgetOptions("lists", { list: "todo", tasksOnly: true, days: 7 }), { list: "todo" });
  for (const raw of [null, undefined, 5, "x", true, {}]) assert.equal(cleanWidgetOptions("lists", raw), undefined);
});

test("cleanWidgetOptions: calendar ignores list, and its own cleaning is unchanged", () => {
  assert.deepEqual(cleanWidgetOptions("calendar", { list: "todo", days: 7 }), { days: 7 });
  assert.equal(cleanWidgetOptions("calendar", { list: "todo" }), undefined);
  assert.deepEqual(cleanWidgetOptions("calendar", { tasksOnly: true, wholeDay: false, days: 3 }), { tasksOnly: true, wholeDay: false, days: 3 });
  assert.equal(cleanWidgetOptions("habits", { list: "todo" }), undefined);
});

test("listsOptionsOf fills the default, and the calendar defaults are not touched by a list choice", () => {
  assert.deepEqual(LISTS_WIDGET_DEFAULTS, { list: "todo" });
  assert.deepEqual(listsOptionsOf({}), { list: "todo" });
  assert.deepEqual(listsOptionsOf({ options: { list: "abc" } }), { list: "abc" });
  assert.deepEqual(calendarOptionsOf({ options: { list: "abc" } }), CALENDAR_WIDGET_DEFAULTS);
});

test("widgetRowDetail lists: the look, then the list's name when given", () => {
  assert.equal(widgetRowDetail({ kind: "lists", size: "l" }), "Large");
  assert.equal(widgetRowDetail({ kind: "lists", size: "l" }, "Hardware store"), "Large, Hardware store");
  assert.equal(widgetRowDetail({ kind: "lists", size: "xl" }, "To-do"), "Extra large, To-do");
  assert.equal(widgetRowDetail({ kind: "habits", size: "m" }, "ignored"), "Medium, List");
});

test("widgetRowNames lists: numbered only when size and list both match", () => {
  const w = (uid: string, size: "s" | "m" | "l" = "l") => ({ uid, kind: "lists" as const, size });
  assert.deepEqual(widgetRowNames([w("a"), w("b")], { a: "To-do", b: "To-do" }), { a: "Lists", b: "Lists 2" });
  assert.deepEqual(widgetRowNames([w("a"), w("b")], { a: "To-do", b: "Hardware store" }), { a: "Lists", b: "Lists" });
  assert.deepEqual(widgetRowNames([w("a", "m"), w("b", "l")], { a: "To-do", b: "To-do" }), { a: "Lists", b: "Lists" });
  assert.deepEqual(widgetRowNames([w("a"), w("b")]), { a: "Lists", b: "Lists 2" });
});

test("the Lists default is the one To-do choice the tile resolves", () => {
  assert.equal(LISTS_WIDGET_DEFAULTS.list, TODO_CHOICE);
  assert.equal(LISTS_WIDGET_DEFAULTS.list, LISTS_TODO_CHOICE);
});
