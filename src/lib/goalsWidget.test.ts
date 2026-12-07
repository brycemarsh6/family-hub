// Pins goalsWidget.ts: which goals a Goals widget draws (picks, limit, more)
// and each goal's ring, label and words (mission 126, decisions 303 to 305).

import { test } from "node:test";
import assert from "node:assert/strict";
import { goalWidgetView, goalsWidgetFor, type GoalWidgetInput } from "./goalsWidget";
import type { PlanItemView } from "./goalsProgress";
import { GOALS_WIDGET_WORDS } from "./goalVocabulary";

function habit(count: number, target: number, over: Record<string, unknown> = {}): PlanItemView {
  return { id: `h${count}${target}`, kind: "habit", windowLabel: "this week", count, target, ...over } as unknown as PlanItemView;
}

function goal(id: string, over: Partial<GoalWidgetInput> = {}): GoalWidgetInput {
  return { id, title: `Goal ${id}`, ownerId: "me", measureUnit: null, targetValue: null, currentValue: null, progress: 0, pace: null, items: [], ...over };
}

const NUMBER = { measureUnit: "lb", targetValue: 165, currentValue: 177, progress: 0.5 };

const ids = (goals: { id: string }[]) => goals.map((g) => g.id);

test("goalsWidgetFor: picks come first in picked order, each id once", () => {
  const inScope = [goal("a"), goal("b"), goal("c")];
  assert.deepEqual(ids(goalsWidgetFor(inScope, ["c", "a", "c"], 5).goals), ["c", "a"]);
});

test("goalsWidgetFor: a stale pick is dropped, and all stale picks fall back to the in-scope order", () => {
  const inScope = [goal("a"), goal("b")];
  assert.deepEqual(ids(goalsWidgetFor(inScope, ["gone", "b"], 5).goals), ["b"]);
  assert.deepEqual(ids(goalsWidgetFor(inScope, ["gone"], 5).goals), ["a", "b"]);
});

test("goalsWidgetFor: no picks shows the in-scope order", () => {
  assert.deepEqual(ids(goalsWidgetFor([goal("a"), goal("b")], [], 5).goals), ["a", "b"]);
  assert.deepEqual(goalsWidgetFor([], [], 5), { goals: [], more: 0 });
});

test("goalsWidgetFor: limit cuts the list and more counts the rest", () => {
  const inScope = ["a", "b", "c", "d", "e", "f", "g"].map((id) => goal(id));
  const large = goalsWidgetFor(inScope, [], 5);
  assert.deepEqual([ids(large.goals), large.more], [["a", "b", "c", "d", "e"], 2]);
  // With picks, only the picks count toward "more".
  const small = goalsWidgetFor(inScope, ["f", "b", "d"], 1);
  assert.deepEqual([ids(small.goals), small.more], [["f"], 2]);
  assert.equal(goalsWidgetFor(inScope.slice(0, 5), [], 5).more, 0);
});

test("goalWidgetView: a goal with a number fills by its progress and words the number", () => {
  const view = goalWidgetView(goal("a", NUMBER));
  assert.equal(view.kind, "number");
  assert.equal(view.fraction, 0.5);
  assert.equal(view.percentLabel, "50%");
  assert.equal(view.rowLabel, "50%");
  assert.equal(view.detail, "177 lb of 165 lb");
  assert.deepEqual([view.done, view.total], [0, 0]);
  assert.equal(goalWidgetView(goal("a", { ...NUMBER, measureUnit: "$", currentValue: 1200, targetValue: 5000, progress: 0.24 })).detail, "$1.2K of $5K");
});

test("goalWidgetView: a goal without a number fills by this week's check-offs", () => {
  const view = goalWidgetView(goal("a", { items: [habit(2, 3), habit(1, 1)] }));
  assert.equal(view.kind, "week");
  assert.equal(view.fraction, 0.75);
  assert.equal(view.percentLabel, "3 of 4");
  assert.deepEqual([view.done, view.total], [3, 4]);
  assert.equal(view.detail, "this week");
  assert.equal(view.rowLabel, "3 of 4 this wk");
});

test("goalWidgetView: a month habit does not count toward the week", () => {
  const view = goalWidgetView(goal("a", { items: [habit(1, 2, { windowLabel: "this month" })] }));
  assert.equal(view.kind, "none");
});

test("goalWidgetView: no number and no habits this week is an empty ring", () => {
  const view = goalWidgetView(goal("a"));
  assert.deepEqual([view.kind, view.fraction, view.percentLabel, view.detail], ["none", 0, "", "No habits this week"]);
  assert.equal(view.rowLabel, "No habits");
  assert.deepEqual([view.done, view.total], [0, 0]);
});

test("goalWidgetView: behind pace sets behind, any other pace does not", () => {
  assert.equal(goalWidgetView(goal("a", { ...NUMBER, pace: "behind" })).behind, true);
  assert.equal(goalWidgetView(goal("a", { ...NUMBER, pace: "onPace" })).behind, false);
  assert.equal(goalWidgetView(goal("a")).behind, false);
});

test("goalWidgetView: a fraction past 1 or below 0 clamps", () => {
  assert.equal(goalWidgetView(goal("a", { ...NUMBER, progress: 1.4 })).fraction, 1);
  assert.equal(goalWidgetView(goal("a", { ...NUMBER, progress: 1.4 })).percentLabel, "100%");
  assert.equal(goalWidgetView(goal("a", { ...NUMBER, progress: -0.2 })).fraction, 0);
  assert.equal(goalWidgetView(goal("a", { items: [habit(5, 3)] })).fraction, 1);
});

test("goalWidgetView: a goal with no owner is Together", () => {
  assert.equal(goalWidgetView(goal("a", { ownerId: null })).together, true);
  assert.equal(goalWidgetView(goal("a")).together, false);
});

test("GOALS_WIDGET_WORDS: the phrase helpers", () => {
  assert.equal(GOALS_WIDGET_WORDS.measure("4.2 mi", "13.1 mi"), "4.2 mi of 13.1 mi");
  assert.equal(GOALS_WIDGET_WORDS.count(10, 14), "10 of 14");
  assert.equal(GOALS_WIDGET_WORDS.ofTotal(14), "of 14");
});
