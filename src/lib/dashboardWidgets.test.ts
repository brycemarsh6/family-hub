// Real unit tests (node:test, zero new dependencies) for the widget registry
// in dashboardWidgets.ts: labels, allowed sizes (decision 200), default sizes
// and the tablet flag. Run with `npm test`. The layout logic that uses the
// registry is tested in dashboardLayoutParse.test.ts and its siblings.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CALENDAR_WIDGET_WORDS,
  DASHBOARD_WIDGETS,
  DASHBOARD_WIDGET_WORDS,
  DASHBOARD_WIDGET_KINDS,
  KITCHEN_WIDGET_WORDS,
  WIDGET_SIZES,
  WIDGET_SIZE_LABELS,
  WIDGET_STYLES,
  WIDGET_STYLE_LABELS,
  defaultStyle,
  isPickableWidget,
  kindHasStyles,
  stylesFor,
} from "./dashboardWidgets";

test("registry: labels, sizes (decision 200) and the tablet flag", () => {
  const sizes = (k: keyof typeof DASHBOARD_WIDGETS) => DASHBOARD_WIDGETS[k].sizes.join("");
  assert.equal(DASHBOARD_WIDGETS.calendar.label, "Calendar");
  assert.equal(DASHBOARD_WIDGETS.todayMeals.label, "Meal plan");
  assert.equal(DASHBOARD_WIDGETS.grocery.label, "Shopping");
  assert.equal(DASHBOARD_WIDGETS.expiring.label, "Expiring");
  assert.equal(DASHBOARD_WIDGETS.habits.label, "Habits");
  assert.equal(DASHBOARD_WIDGETS.chores.label, "Chores today");
  assert.equal(DASHBOARD_WIDGETS.goals.label, "Goals this week");
  assert.deepEqual(
    ["inventory", "grocery", "recipes", "todayMeals", "goals", "habits", "chores", "calendar", "expiring"].map((k) => sizes(k as never)),
    ["sm", "sml", "sm", "smlxl", "m", "smlxl", "ml", "smlxl", "sl"],
  );
  assert.deepEqual([...DASHBOARD_WIDGET_KINDS], Object.keys(DASHBOARD_WIDGETS));
  const offTablet = DASHBOARD_WIDGET_KINDS.filter((k) => !DASHBOARD_WIDGETS[k].onTablet);
  assert.deepEqual(offTablet, ["habits", "chores"]);
  for (const kind of DASHBOARD_WIDGET_KINDS) {
    const def = DASHBOARD_WIDGETS[kind];
    assert.ok(def.sizes.length > 0 && def.sizes.includes(def.defaultSize), kind);
    const ranks = def.sizes.map((s) => WIDGET_SIZES.indexOf(s));
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), kind);
  }
  assert.deepEqual(Object.values(WIDGET_SIZE_LABELS), ["Small", "Medium", "Large", "Extra large"]);
});

test("calendar is first in the default order, Large, and shows on the tablet", () => {
  assert.equal(DASHBOARD_WIDGET_KINDS[0], "calendar");
  assert.equal(DASHBOARD_WIDGETS.calendar.defaultSize, "l");
  assert.equal(DASHBOARD_WIDGETS.calendar.onTablet, true);
});

test("lists is second in the default order, all four sizes, Large, and shows on the tablet", () => {
  assert.equal(DASHBOARD_WIDGET_KINDS[1], "lists");
  assert.deepEqual([...DASHBOARD_WIDGETS.lists.sizes], ["s", "m", "l", "xl"]);
  assert.equal(DASHBOARD_WIDGETS.lists.label, "Lists");
  assert.equal(DASHBOARD_WIDGETS.lists.defaultSize, "l");
  assert.equal(DASHBOARD_WIDGETS.lists.onTablet, true);
  assert.equal(kindHasStyles("lists"), false);
  assert.equal(isPickableWidget("lists"), false);
});

test("calendar words (decision 238): exact text, no em or en dashes", () => {
  assert.equal(CALENDAR_WIDGET_WORDS.tasksOnly, "Tasks only");
  assert.equal(CALENDAR_WIDGET_WORDS.nextEmptyTasks, "No tasks in the next 7 days");
  assert.equal(CALENDAR_WIDGET_WORDS.todayEnded, "Nothing else today");
  assert.equal(CALENDAR_WIDGET_WORDS.allDay, "All day");
  assert.equal(Object.keys(CALENDAR_WIDGET_WORDS).length, 16);
  for (const word of Object.values(CALENDAR_WIDGET_WORDS)) assert.ok(!/[\u2013\u2014]/.test(word), word);
});

test("styles (W3, decision 289): every list non-empty and named, habits default List at Medium and Large", () => {
  assert.deepEqual(Object.values(WIDGET_STYLE_LABELS), ["List", "Ring", "Rings", "Bars", "Week", "Bars grid", "Week report", "Today"]);
  assert.deepEqual([...WIDGET_STYLES], Object.keys(WIDGET_STYLE_LABELS));
  for (const kind of DASHBOARD_WIDGET_KINDS) {
    for (const [size, list] of Object.entries(DASHBOARD_WIDGETS[kind].styles ?? {})) {
      assert.ok(list.length > 0, `${kind} ${size}`);
      assert.ok(DASHBOARD_WIDGETS[kind].sizes.includes(size as never), `${kind} ${size} is an allowed size`);
      for (const style of list) assert.ok(WIDGET_STYLE_LABELS[style], style);
    }
  }
  assert.equal(defaultStyle("habits", "m"), "list");
  assert.equal(defaultStyle("habits", "l"), "list");
  assert.equal(defaultStyle("habits", "s"), "ring");
  assert.equal(defaultStyle("habits", "xl"), "barsGrid");
  assert.deepEqual(stylesFor("habits", "l"), ["list", "rings", "bars", "week"]);
  assert.deepEqual(stylesFor("habits", "xl"), ["barsGrid", "weekReport"]);
  assert.equal(DASHBOARD_WIDGETS.habits.defaultSize, "l");
  assert.deepEqual([stylesFor("chores", "m"), stylesFor("chores", "l")], [["list"], ["list"]]);
  for (const kind of ["calendar", "goals", "inventory", "grocery", "expiring", "recipes"] as const) {
    assert.equal(DASHBOARD_WIDGETS[kind].styles, undefined, kind);
    assert.deepEqual(stylesFor(kind, "m"), []);
    assert.equal(defaultStyle(kind, "m"), undefined);
  }
});

test("the strip heading for a kind with styles reads Size and style (decision 292)", () => {
  assert.equal(DASHBOARD_WIDGET_WORDS.sizeAndStyle, "Size and style");
  assert.equal(DASHBOARD_WIDGET_WORDS.size, "Size");
});

test("kindHasStyles: Habits and Chores have styles, Calendar does not", () => {
  assert.equal(kindHasStyles("habits"), true);
  assert.equal(kindHasStyles("chores"), true);
  assert.equal(kindHasStyles("calendar"), false);
});

test("Kitchen kinds (W4, decisions 297 to 302): Meal plan, Shopping and the new Expiring", () => {
  const { todayMeals, grocery, expiring } = DASHBOARD_WIDGETS;
  assert.deepEqual([...todayMeals.sizes], ["s", "m", "l", "xl"]);
  assert.equal(todayMeals.defaultSize, "m");
  assert.deepEqual(stylesFor("todayMeals", "l"), ["today", "week"]);
  assert.equal(defaultStyle("todayMeals", "l"), "today");
  assert.deepEqual([stylesFor("todayMeals", "s"), stylesFor("todayMeals", "m"), stylesFor("todayMeals", "xl")], [[], [], []]);
  assert.equal(WIDGET_STYLE_LABELS.today, "Today");
  assert.equal(todayMeals.xlStrip, true);
  assert.deepEqual([...grocery.sizes], ["s", "m", "l"]);
  assert.equal(grocery.defaultSize, "s");
  assert.deepEqual([...expiring.sizes], ["s", "l"]);
  assert.equal(expiring.defaultSize, "s");
  assert.equal(expiring.onTablet, true);
  assert.equal(kindHasStyles("todayMeals"), true);
  assert.equal(kindHasStyles("expiring"), false);
  const others = DASHBOARD_WIDGET_KINDS.filter((k) => k !== "todayMeals");
  assert.deepEqual(others.filter((k) => DASHBOARD_WIDGETS[k].xlStrip), []);
  assert.deepEqual(DASHBOARD_WIDGET_KINDS.slice(6, 10), ["inventory", "grocery", "expiring", "recipes"]);
});

test("Kitchen words: exact text for the phrases a test can pin, no em or en dashes", () => {
  assert.equal(KITCHEN_WIDGET_WORDS.nothingToBuy, "Nothing to buy");
  assert.equal(KITCHEN_WIDGET_WORDS.toBuyBadge(3), "3 to buy");
  assert.equal(KITCHEN_WIDGET_WORDS.lowBadge(2), "2 low");
  assert.equal(KITCHEN_WIDGET_WORDS.eatNowBadge(4), "4 eat now");
  assert.equal(KITCHEN_WIDGET_WORDS.pillDays(5), "5 days");
  assert.equal(KITCHEN_WIDGET_WORDS.groupWeek, "This week");
  for (const word of Object.values(KITCHEN_WIDGET_WORDS)) {
    const text = typeof word === "function" ? word(2) : word;
    assert.ok(!/[\u2013\u2014]/.test(text), text);
  }
});
