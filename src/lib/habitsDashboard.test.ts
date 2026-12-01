// Pins habitsDashboard.ts: which rows the Habits and Chores today tiles list,
// in what order, and which empty line they say (decisions 132, 133, 137).

import { test } from "node:test";
import assert from "node:assert/strict";
import { choresTileRows, habitsTileRows, keepShownRows, pickableHabits, plannedTodayRows } from "./habitsDashboard";
import {
  CHORES_TILE_EMPTY,
  HABITS_TILE_ALL_DONE,
  HABITS_TILE_NOTHING_DUE,
  HABITS_TILE_PICKED_LABEL,
} from "./habitVocabulary";

type Row = Parameters<typeof habitsTileRows>[0][number];

function row(id: string, overrides: Partial<Row> = {}): Row {
  return {
    id,
    kind: "habit",
    dueState: "required",
    carriedFrom: null,
    doneToday: false,
    skippedToday: false,
    onVacation: false,
    skippedThisWeek: false,
    plannedToday: false,
    ...overrides,
  };
}

const ids = (rows: Row[]) => rows.map((r) => r.id);
const carried = { year: 2026, month: 11, day: 4 };

// --- Habits tile --------------------------------------------------------

test("habits: picks keep picked order, not Today's order", () => {
  const rows = [row("a"), row("b"), row("c")];
  const tile = habitsTileRows(rows, ["c", "a"]);
  assert.deepEqual(ids(tile.rows), ["c", "a"]);
  assert.equal(tile.label, HABITS_TILE_PICKED_LABEL);
  assert.equal(tile.empty, null);
});

test("habits: picked ones that are done or skipped still show", () => {
  const rows = [row("a", { doneToday: true }), row("b", { skippedToday: true }), row("c", { dueState: "none", doneToday: true })];
  assert.deepEqual(ids(habitsTileRows(rows, ["a", "b", "c"]).rows), ["a", "b", "c"]);
});

test("habits: picks keep every row Today shows, open ones included (decision 132)", () => {
  const rows = [row("a", { dueState: "none" }), row("b"), row("c", { dueState: "open" })];
  const tile = habitsTileRows(rows, ["a", "b", "c", "gone"]);
  assert.deepEqual(ids(tile.rows), ["b", "c"]);
});

test("habits: a picked habit that is carried shows, a repeated or chore pick does not duplicate or leak", () => {
  const rows = [row("a", { dueState: "none", carriedFrom: carried }), row("k", { kind: "chore" })];
  assert.deepEqual(ids(habitsTileRows(rows, ["a", "a", "k"]).rows), ["a"]);
});

test("habits: picks with nothing to show say Nothing due today, never All done", () => {
  const tile = habitsTileRows([row("a", { dueState: "none" }), row("b", { doneToday: true })], ["a"]);
  assert.deepEqual(tile.rows, []);
  assert.equal(tile.empty, HABITS_TILE_NOTHING_DUE);
  assert.equal(tile.label, HABITS_TILE_PICKED_LABEL);
});

test("habits: no picks gives at most three due and not done, in Today's order", () => {
  const rows = [row("a"), row("b", { doneToday: true }), row("c", { skippedToday: true }), row("d"), row("e"), row("f"), row("g")];
  const tile = habitsTileRows(rows, []);
  assert.deepEqual(ids(tile.rows), ["a", "d", "e"]);
  assert.equal(tile.label, null);
});

test("habits: no picks counts a carried row as due and leaves out open, none and chores", () => {
  const rows = [
    row("carry", { dueState: "none", carriedFrom: carried }),
    row("open", { dueState: "open" }),
    row("none", { dueState: "none" }),
    row("chore", { kind: "chore" }),
    row("due"),
  ];
  assert.deepEqual(ids(habitsTileRows(rows, []).rows), ["carry", "due"]);
});

test("habits: empty line says All done only when something was due and all is done or skipped", () => {
  const allDone = habitsTileRows([row("a", { doneToday: true }), row("b", { skippedToday: true })], []);
  assert.deepEqual(allDone.rows, []);
  assert.equal(allDone.empty, HABITS_TILE_ALL_DONE);
});

test("habits: empty line says Nothing due today when nothing was due", () => {
  assert.equal(habitsTileRows([], []).empty, HABITS_TILE_NOTHING_DUE);
  const untouched = [row("a", { dueState: "none" }), row("b", { dueState: "open" }), row("c", { kind: "chore", doneToday: true })];
  assert.equal(habitsTileRows(untouched, []).empty, HABITS_TILE_NOTHING_DUE);
});

// --- Chores tile --------------------------------------------------------

test("chores: due, carried and done chores show; habits do not", () => {
  const rows = [
    row("due", { kind: "chore" }),
    row("carry", { kind: "chore", dueState: "none", carriedFrom: carried }),
    row("done", { kind: "chore", dueState: "none", doneToday: true }),
    row("habit"),
  ];
  const tile = choresTileRows(rows);
  assert.deepEqual(ids(tile.rows), ["due", "carry", "done"]);
  assert.equal(tile.empty, null);
  assert.equal(tile.label, null);
});

test("chores: undone skipped, week-skipped and vacation rows stay out", () => {
  const rows = [
    row("skipped", { kind: "chore", skippedToday: true }),
    row("week", { kind: "chore", skippedThisWeek: true }),
    row("vacation", { kind: "chore", onVacation: true }),
    row("open", { kind: "chore", dueState: "open" }),
  ];
  assert.deepEqual(ids(choresTileRows(rows).rows), []);
});

test("chores: a chore done today stays, vacation or week-skipped (decision 150)", () => {
  const rows = [
    row("doneOnVacation", { kind: "chore", doneToday: true, onVacation: true }),
    row("doneWeekSkipped", { kind: "chore", doneToday: true, skippedThisWeek: true }),
    row("doneAndSkipped", { kind: "chore", dueState: "none", doneToday: true, skippedToday: true }),
  ];
  assert.deepEqual(ids(choresTileRows(rows).rows), ["doneOnVacation", "doneWeekSkipped", "doneAndSkipped"]);
});

test("chores: empty says No chores today", () => {
  assert.equal(choresTileRows([]).empty, CHORES_TILE_EMPTY);
  assert.equal(choresTileRows([row("skipped", { kind: "chore", skippedToday: true })]).empty, CHORES_TILE_EMPTY);
});

// --- kept rows (decision 147) ------------------------------------------

test("keepShownRows: a row the server dropped stays as the last tap left it", () => {
  const held = row("a", { doneToday: true });
  const fresh = row("b");
  const out = keepShownRows(["a", "b"], [fresh], [], [held, row("b", { skippedToday: true })]);
  assert.deepEqual(out, [held, fresh]);
});

test("keepShownRows: the fresh row wins when the server still sends it", () => {
  const fresh = row("a", { skippedToday: true });
  assert.equal(keepShownRows(["a"], [fresh], [row("a")], [row("a")])[0], fresh);
});

test("keepShownRows: a new row never slides in, and shown order is kept", () => {
  const out = keepShownRows(["b", "a"], [row("a"), row("z"), row("b")], [], []);
  assert.deepEqual(ids(out), ["b", "a"]);
});

test("keepShownRows: three checked rows stay three, not All done", () => {
  const held = ["a", "b", "c"].map((id) => row(id, { doneToday: true }));
  const out = keepShownRows(["a", "b", "c"], [row("d")], [], held);
  assert.deepEqual(ids(out), ["a", "b", "c"]);
  assert.ok(out.every((r) => r.doneToday));
});

test("keepShownRows: an id with no fresh and no held row is gone", () => {
  assert.deepEqual(keepShownRows(["a", "x"], [], [], [row("a")]).map((r) => r.id), ["a"]);
});

test("keepShownRows: the server's Today row beats held (a fresher streak) for a row the tile filter dropped", () => {
  const today = row("a", { doneToday: true, skippedThisWeek: false });
  const held = row("a", { doneToday: true, skippedThisWeek: true });
  assert.equal(keepShownRows(["a"], [], [today], [held])[0], today);
});

test("keepShownRows: held is the fallback only when the server no longer has the row", () => {
  const held = row("a", { doneToday: true });
  assert.equal(keepShownRows(["a", "b"], [], [row("b")], [held])[0], held);
  assert.deepEqual(ids(keepShownRows(["a", "b"], [], [row("b")], [held])), ["a", "b"]);
});

// --- picker -------------------------------------------------------------

test("pickableHabits: kind habit, not archived, in the given order", () => {
  const items = [
    { id: "a", kind: "habit" as const, archived: false },
    { id: "b", kind: "chore" as const, archived: false },
    { id: "c", kind: "habit" as const, archived: true },
    { id: "d", kind: "habit" as const, archived: false },
  ];
  assert.deepEqual(pickableHabits(items).map((i) => i.id), ["a", "d"]);
});

// --- Planned today (decision 145) ----------------------------------------

test("planned today: only habits planned for today, in Today's order; chores stay in their tile", () => {
  const rows = [row("a"), row("p1", { plannedToday: true }), row("c", { kind: "chore", plannedToday: true }), row("p2", { plannedToday: true, doneToday: true })];
  assert.deepEqual(ids(plannedTodayRows(rows)), ["p1", "p2"]);
  assert.deepEqual(plannedTodayRows([row("a")]), []);
});

test("habits: rows already in Planned today stay out of the tile, picked or not", () => {
  const rows = [row("a"), row("p", { plannedToday: true }), row("b")];
  assert.deepEqual(ids(habitsTileRows(rows, []).rows), ["a", "b"]);
  assert.deepEqual(ids(habitsTileRows(rows, ["p", "b"]).rows), ["b"]);
});

test("habits: a tile whose only due habit is planned says nothing is due, not all done", () => {
  const tile = habitsTileRows([row("p", { plannedToday: true })], []);
  assert.deepEqual(tile.rows, []);
  assert.equal(tile.empty, HABITS_TILE_NOTHING_DUE);
});

// --- Hours habits (decision 197) -----------------------------------------

test("habits: an unmet hours habit takes a slot like a due one; a met one drops off", () => {
  const rows = [row("a"), row("calls", { dueState: "open", hours: { met: false } }), row("done", { dueState: "open", doneToday: true, hours: { met: true } })];
  assert.deepEqual(ids(habitsTileRows(rows, []).rows), ["a", "calls"]);
});

test("habits: picked hours habits show whenever Today shows them, met or not", () => {
  const rows = [row("calls", { dueState: "open", hours: { met: false } }), row("done", { dueState: "open", doneToday: true, hours: { met: true } })];
  assert.deepEqual(ids(habitsTileRows(rows, ["done", "calls"]).rows), ["done", "calls"]);
});

test("habits: with only a met hours habit the tile says all done, with only an open checks one it says nothing is due", () => {
  assert.equal(habitsTileRows([row("done", { dueState: "open", doneToday: true, hours: { met: true } })], []).empty, HABITS_TILE_ALL_DONE);
  assert.equal(habitsTileRows([row("c", { dueState: "open" })], []).empty, HABITS_TILE_NOTHING_DUE);
});

// --- style tiles (W3, decisions 284 to 289) ------------------------------

import { HABIT_STYLE_ROWS, habitBarLabel, habitBarName, habitFill, habitStyleRows, inPickedOrder } from "./habitsDashboard";
import { HABIT_WIDGET_WORDS } from "./habitVocabulary";

test("habitStyleRows: habits only, planned-today out, picked order, no limit or due filter", () => {
  const rows = [row("a"), row("b", { dueState: "open" }), row("c", { dueState: "none" }), row("d", { kind: "chore" }), row("e", { plannedToday: true }), row("f"), row("g"), row("h")];
  assert.deepEqual(ids(habitStyleRows(rows, [])), ["a", "b", "c", "f", "g", "h"]);
  assert.deepEqual(ids(habitStyleRows(rows, ["f", "a", "d", "e", "f", "zz"])), ["f", "a"]);
});

test("inPickedOrder: no picks returns the rows, picks give picked order once each", () => {
  const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.equal(inPickedOrder(rows, []), rows);
  assert.deepEqual(inPickedOrder(rows, ["c", "a", "c", "zz"]), [{ id: "c" }, { id: "a" }]);
});

test("HABIT_STYLE_ROWS: the row count of each style (decisions 287, 288)", () => {
  assert.deepEqual(HABIT_STYLE_ROWS, { rings: { m: 4, l: 8 }, bars: { m: 3, l: 6 }, barsGrid: 12, week: 6, weekReport: 8 });
});

type FillRow = Parameters<typeof habitFill>[0];
const fr = (o: Partial<FillRow> = {}): FillRow => ({ title: "Walk", doneToday: false, skippedToday: false, openKind: false, progress: null, ...o });
const prog = (count: number, target: number, label: "this week" | "this month" = "this week") => ({ count, target, label });

test("habitFill: daily done or not, an open schedule by count of target, capped, hours by fraction", () => {
  assert.equal(habitFill(fr({ doneToday: true, progress: prog(1, 7) })), 1);
  assert.equal(habitFill(fr({ progress: prog(0, 7) })), 0);
  assert.equal(habitFill(fr({ doneToday: true })), 1);
  assert.equal(habitFill(fr({ openKind: true, progress: prog(1, 1) })), 1);
  assert.equal(habitFill(fr({ openKind: true, progress: prog(0, 1, "this month") })), 0);
  assert.equal(habitFill(fr({ openKind: true, progress: prog(2, 3) })), 2 / 3);
  assert.equal(habitFill(fr({ openKind: true, progress: prog(5, 3) })), 1);
  assert.equal(habitFill(fr({ openKind: true, progress: prog(2, 3), hours: { fraction: 0.65, doneText: "x" } })), 0.65);
});

test("habitFill and habitBarLabel: an open row with a target of 0 falls back to today's done or skipped", () => {
  assert.equal(habitFill(fr({ openKind: true, doneToday: true, progress: prog(1, 0) })), 1);
  assert.equal(habitBarLabel(fr({ openKind: true, doneToday: true, progress: prog(1, 0) })), HABIT_WIDGET_WORDS.doneToday);
  assert.equal(habitFill(fr({ openKind: true, skippedToday: true, progress: prog(0, 0) })), 0);
  assert.equal(habitBarLabel(fr({ openKind: true, skippedToday: true, progress: prog(0, 0) })), HABIT_WIDGET_WORDS.skippedToday);
});

test("habitFill: weekdays done today gives 1", () => {
  assert.equal(habitFill(fr({ doneToday: true, progress: prog(3, 5) })), 1);
});

test("habitBarLabel: daily done today gives Done today; hours text; an open schedule counts, even a target of 1", () => {
  assert.equal(habitBarLabel(fr({ doneToday: true, progress: prog(1, 7) })), HABIT_WIDGET_WORDS.doneToday);
  assert.equal(habitBarLabel(fr({ hours: { fraction: 0.65, doneText: "6½ of 10 hours this week" } })), "6½ of 10 hours this week");
  assert.equal(habitBarLabel(fr({ openKind: true, progress: prog(2, 3) })), "2 of 3 this week");
  assert.equal(habitBarLabel(fr({ openKind: true, progress: prog(1, 1) })), "1 of 1 this week");
  assert.equal(habitBarLabel(fr({ openKind: true, progress: prog(0, 1, "this month") })), "0 of 1 this month");
  assert.equal(habitBarLabel(fr({ openKind: true, progress: prog(1, 1, "this month") })), "1 of 1 this month");
  assert.equal(habitBarLabel(fr({ skippedToday: true })), HABIT_WIDGET_WORDS.skippedToday);
  assert.equal(habitBarLabel(fr()), HABIT_WIDGET_WORDS.notYetToday);
});

test("habitBarName: the title, then the bar label", () => {
  assert.equal(habitBarName(fr({ title: "Read" })), `Read, ${HABIT_WIDGET_WORDS.notYetToday}`);
  assert.equal(habitBarName(fr({ title: "Run", openKind: true, progress: prog(2, 3) })), "Run, 2 of 3 this week");
});

test("habit widget words: exact text and no em or en dashes", () => {
  assert.equal(HABIT_WIDGET_WORDS.doneOfToday(2, 4), "2 of 4 today");
  assert.equal(HABIT_WIDGET_WORDS.doneOfTodayGrid(5, 12), "5 of 12 done today");
  assert.equal(HABIT_WIDGET_WORDS.reportTitle, "Habits this week");
  assert.equal(HABIT_WIDGET_WORDS.perfectDays(0), "No perfect days yet this week");
  assert.equal(HABIT_WIDGET_WORDS.perfectDays(1), "1 perfect day so far this week");
  assert.equal(HABIT_WIDGET_WORDS.perfectDays(3), "3 perfect days so far this week");
  for (const w of [HABIT_WIDGET_WORDS.reportTitle, HABIT_WIDGET_WORDS.doneToday, HABIT_WIDGET_WORDS.notYetToday, HABIT_WIDGET_WORDS.skippedToday]) assert.ok(!/[\u2013\u2014]/.test(w), w);
});
