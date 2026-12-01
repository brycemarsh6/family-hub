// Pins listItemChanges.ts: what each tap shows before the server answers.

import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_TILE_SETS, TEMP_PREFIX, applyItemChange, holdTileItems, isTempId, settleTileSets, tileItemsLeft, trackTileChange, type ItemChange, type TileSets } from "./listItemChanges";
import { splitItems } from "./listRules";
import type { ListItemRow } from "../listsRead";

function row(id: string, over: Partial<ListItemRow> = {}): ListItemRow {
  return {
    id,
    text: id,
    note: null,
    checkedAt: null,
    checkedById: null,
    sortOrder: 0,
    createdAt: new Date("2026-11-30T12:00:00Z"),
    ...over,
  };
}

const NOON = new Date("2026-11-30T12:00:00Z");

test("add puts the new row at the end and leaves the others alone", () => {
  const start = [row("a")];
  const next = applyItemChange(start, { type: "add", item: row("b") });
  assert.deepEqual(next.map((item) => item.id), ["a", "b"]);
  assert.equal(start.length, 1);
});

test("toggle checks an item, and toggling back unchecks it", () => {
  const checked = applyItemChange([row("a"), row("b")], { type: "toggle", id: "a", checkedAt: NOON });
  assert.equal(checked[0].checkedAt, NOON);
  assert.equal(checked[1].checkedAt, null);
  const unchecked = applyItemChange(checked, { type: "toggle", id: "a", checkedAt: null });
  assert.equal(unchecked[0].checkedAt, null);
});

test("edit changes the text and the note of one item", () => {
  const next = applyItemChange([row("a"), row("b")], { type: "edit", id: "b", text: "Eggs", note: "a dozen" });
  assert.equal(next[1].text, "Eggs");
  assert.equal(next[1].note, "a dozen");
  assert.equal(next[0].text, "a");
});

test("delete removes just that item", () => {
  const next = applyItemChange([row("a"), row("b")], { type: "delete", id: "a" });
  assert.deepEqual(next.map((item) => item.id), ["b"]);
});

test("clear drops the checked items and keeps the open ones", () => {
  const next = applyItemChange([row("a", { checkedAt: NOON }), row("b"), row("c", { checkedAt: NOON })], {
    type: "clear",
  });
  assert.deepEqual(next.map((item) => item.id), ["b"]);
});

test("a restored item added back lands in its old place once the rows are split", () => {
  const rows = [row("a", { sortOrder: 0 }), row("c", { sortOrder: 2 })];
  const next = applyItemChange(rows, { type: "add", item: row("b", { sortOrder: 1 }) });
  assert.deepEqual(splitItems(next).open.map((item) => item.id), ["a", "b", "c"]);
});

test("a temp row is drawn like any other, and is gone once the saved rows replace it", () => {
  const shown = applyItemChange([row("a")], { type: "add", item: row(`${TEMP_PREFIX}1`) });
  assert.deepEqual(shown.filter((item) => isTempId(item.id)).map((item) => item.id), ["temp-1"]);
  // useOptimistic drops the reducer's output when the server's rows arrive: the saved item has a real id.
  const saved = [row("a"), row("real-1")];
  assert.equal(saved.some((item) => isTempId(item.id)), false);
});

test("isTempId is true only for ids that start with the temp prefix", () => {
  assert.equal(isTempId("temp-7"), true);
  assert.equal(isTempId("cm123temp-"), false);
  assert.equal(isTempId(""), false);
});

test("confirm swaps a temp id for the real one and keeps the rest of the row", () => {
  const start = [row("a"), row(`${TEMP_PREFIX}1`, { text: "new" })];
  const next = applyItemChange(start, { type: "confirm", tempId: `${TEMP_PREFIX}1`, id: "real-1" });
  assert.deepEqual(next.map((item) => item.id), ["a", "real-1"]);
  assert.equal(next[1].text, "new");
  assert.equal(start[1].id, `${TEMP_PREFIX}1`);
});

test("confirm when the real row is already there only drops the temp row", () => {
  const start = [row("a"), row("real-1"), row(`${TEMP_PREFIX}1`)];
  const next = applyItemChange(start, { type: "confirm", tempId: `${TEMP_PREFIX}1`, id: "real-1" });
  assert.deepEqual(next.map((item) => item.id), ["a", "real-1"]);
});

test("applyItemChange works on a slimmer row than ListItemRow (the dashboard tile's)", () => {
  const slim = [{ id: "a", text: "a", note: null, checkedAt: null as Date | null }];
  const next = applyItemChange(slim, { type: "toggle", id: "a", checkedAt: NOON });
  assert.equal(next[0].checkedAt, NOON);
});

// The dashboard list tile (L4): a ticked row is held until the page reloads.
type T = { id: string; checkedAt: Date | null };
const open = (...ids: string[]): T[] => ids.map((id) => ({ id, checkedAt: null }));
const ticked = (id: string): T => ({ id, checkedAt: NOON });
const added = (...ids: string[]): TileSets => ({ ...NO_TILE_SETS, added: new Set(ids) });
const idsOf = (rows: T[]) => rows.map((r) => r.id + (r.checkedAt ? "*" : ""));

test("holdTileItems: the first time, the server rows up to the limit and the rest as more", () => {
  const out = holdTileItems([], open("a", "b", "c", "d"), 3);
  assert.deepEqual(idsOf(out.rows), ["a", "b", "c"]);
  assert.equal(out.more, 1);
});

test("holdTileItems: a row ticked here that the server dropped returns at its old place, still ticked", () => {
  const prev = [open("a")[0], ticked("b"), open("c")[0]];
  const out = holdTileItems(prev, open("a", "c", "d", "e"), 3);
  assert.deepEqual(idsOf(out.rows), ["a", "b*", "c"]);
  // The limit counts the held row, so the tile does not grow: d and e are left out.
  assert.equal(out.more, 2);
});

test("holdTileItems: a held row's old index is clamped when the server has fewer rows now", () => {
  const out = holdTileItems([open("a")[0], open("b")[0], ticked("c")], open("a"), 5);
  assert.deepEqual(idsOf(out.rows), ["a", "c*"]);
  assert.deepEqual(idsOf(holdTileItems([open("x")[0], open("y")[0], ticked("z")], [], 5).rows), ["z*"]);
});

test("holdTileItems: a row ticked here that the server still lists (save in flight) stays ticked in the server's place", () => {
  const out = holdTileItems([ticked("a"), open("b")[0]], open("a", "b", "c"), 5);
  assert.deepEqual(idsOf(out.rows), ["a*", "b", "c"]);
  assert.equal(out.more, 0);
});

test("holdTileItems: a pending temp row stays at the end until its real id arrives", () => {
  const temp = { id: `${TEMP_PREFIX}1`, checkedAt: null };
  const out = holdTileItems([open("a")[0], temp], open("a", "b"), 5);
  assert.deepEqual(idsOf(out.rows), ["a", "b", `${TEMP_PREFIX}1`]);
  // Once confirmed (a real id the server lists) nothing is pinned, so the server's row is the one shown.
  const after = holdTileItems([open("a")[0], { id: "n", checkedAt: null }], open("a", "b", "n"), 5);
  assert.deepEqual(idsOf(after.rows), ["a", "b", "n"]);
});

test("holdTileItems: an unticked row the server no longer has is dropped", () => {
  const out = holdTileItems([open("a")[0], open("gone")[0]], open("a", "b"), 5);
  assert.deepEqual(idsOf(out.rows), ["a", "b"]);
});

test("holdTileItems: an unticked-again row is the server's row, and several held rows keep their order", () => {
  const out = holdTileItems([ticked("a"), open("b")[0], ticked("c")], open("a", "b", "d"), 5);
  assert.deepEqual(idsOf(out.rows), ["a*", "b", "c*", "d"]);
  const back = holdTileItems([open("a")[0], ticked("b")], open("a", "b"), 5);
  assert.deepEqual(idsOf(back.rows), ["a", "b*"]);
  const unticked = holdTileItems([open("a")[0], open("b")[0]], open("a", "b"), 5);
  assert.deepEqual(idsOf(unticked.rows), ["a", "b"]);
});

test("holdTileItems: held rows never push the tile past the limit, and a limit of 0 shows only held rows", () => {
  const out = holdTileItems([ticked("a"), ticked("b")], open("c", "d", "e"), 3);
  assert.deepEqual(idsOf(out.rows), ["a*", "b*", "c"]);
  assert.equal(out.more, 2);
  assert.deepEqual(idsOf(holdTileItems([ticked("a")], open("b"), 0).rows), ["a*"]);
});

test("tileItemsLeft: every open row the server sent, not only the shown ones", () => {
  const server = open(..."abcdefghijkl".split(""));
  const first = holdTileItems<T>([], server, 5);
  assert.equal(first.rows.length, 5);
  assert.equal(tileItemsLeft(first.rows, server), 12);
  const afterTick = first.rows.map((r) => (r.id === "a" ? ticked("a") : r));
  assert.equal(tileItemsLeft(afterTick, server), 11);
});

test("tileItemsLeft: a pending add counts, a confirmed one is counted once, a held tick does not", () => {
  const server = open("a", "b");
  assert.equal(tileItemsLeft([...open("a", "b"), { id: `${TEMP_PREFIX}1`, checkedAt: null }], server), 3);
  assert.equal(tileItemsLeft(open("a", "b", "n"), open("a", "b", "n")), 3);
  assert.equal(tileItemsLeft([ticked("a"), ticked("gone"), ...open("b")], server), 1);
});

test("holdTileItems: a confirmed add the server now lists last on a full tile is shown, and a server row is cut instead", () => {
  const prev = open("a", "b", "c", "n");
  const out = holdTileItems(prev, open("a", "b", "c", "d", "n"), 4, added("n"));
  assert.deepEqual(idsOf(out.rows), ["a", "b", "c", "n"]);
  assert.equal(out.more, 1);
});

test("holdTileItems: a confirmed add the server does not list yet stays at the end", () => {
  const out = holdTileItems(open("a", "b", "n"), open("a", "b", "c"), 3, added("n"));
  assert.deepEqual(idsOf(out.rows), ["a", "b", "n"]);
  assert.equal(out.more, 1);
  // Without the set it is an unticked row the server dropped, so it goes.
  assert.deepEqual(idsOf(holdTileItems(open("a", "b", "n"), open("a", "b", "c"), 3).rows), ["a", "b", "c"]);
});

test("holdTileItems: a pending temp on a full tile keeps the total at the limit", () => {
  const temp = { id: `${TEMP_PREFIX}1`, checkedAt: null };
  const out = holdTileItems([...open("a", "b", "c"), temp], open("a", "b", "c", "d", "e"), 3, added(temp.id));
  assert.deepEqual(idsOf(out.rows), ["a", "b", temp.id]);
  assert.equal(out.more, 3);
});

test("tileItemsLeft: a confirmed add the server does not list yet counts, and once listed counts once", () => {
  const server = open("a", "b");
  assert.equal(tileItemsLeft(open("a", "b", "n"), server, added("n")), 3);
  assert.equal(tileItemsLeft(open("a", "b", "n"), open("a", "b", "n"), added("n")), 3);
  assert.equal(tileItemsLeft(open("a", "b", "n"), server), 2);
});

test("holdTileItems and tileItemsLeft: an empty addedHere is the old behavior", () => {
  const prev = [ticked("a"), open("b")[0], { id: `${TEMP_PREFIX}1`, checkedAt: null }];
  const server = open("a", "b", "c");
  assert.deepEqual(holdTileItems(prev, server, 3, NO_TILE_SETS), holdTileItems(prev, server, 3));
  assert.equal(tileItemsLeft(prev, server, NO_TILE_SETS), tileItemsLeft(prev, server));
});

// The panel's whole state step, as the panel runs it: track the change, apply it, hold.
type Tile = { rows: T[]; more: number; sets: TileSets; server: T[] };
function step(state: Tile, change: ItemChange<T & { text: string; note: string | null }>, limit = 10): Tile {
  const sets = trackTileChange(state.sets, change);
  const rows = holdTileItems(applyItemChange(state.rows as never, change as never) as T[], state.server, limit, sets);
  return { ...rows, sets, server: state.server };
}
const tick = (id: string) => ({ type: "toggle", id, checkedAt: NOON }) as never;
const untick = (id: string) => ({ type: "toggle", id, checkedAt: null }) as never;
const start = (...ids: string[]): Tile => ({ ...holdTileItems([], open(...ids), 10), sets: NO_TILE_SETS, server: open(...ids) });
const IDS = "abcdefghij".split("");

test("an unticked row the server dropped stays in place, and N left goes back up", () => {
  let state = step(start(...IDS), tick("a"));
  const afterReply = { ...state, server: open(...IDS.slice(1)) };
  state = { ...afterReply, ...holdTileItems(state.rows, afterReply.server, 10, state.sets) };
  assert.deepEqual(idsOf(state.rows).slice(0, 2), ["a*", "b"]);
  assert.equal(tileItemsLeft(state.rows, state.server, state.sets), 9);
  state = step(state, untick("a"));
  assert.deepEqual(idsOf(state.rows).slice(0, 2), ["a", "b"]);
  assert.equal(tileItemsLeft(state.rows, state.server, state.sets), 10);
});

test("the server listing an unticked row again shows it once, in the server's place", () => {
  let state = step(start(...IDS), tick("a"));
  state = { ...state, server: open(...IDS.slice(1)) };
  state = step(state, untick("a"));
  const fresh = open(...IDS);
  const settled = settleTileSets(state.sets, fresh);
  assert.equal(settled.untickedHere.size, 0);
  const out = holdTileItems(state.rows, fresh, 10, settled);
  assert.deepEqual(idsOf(out.rows), IDS);
  assert.equal(tileItemsLeft(out.rows, fresh, settled), 10);
});

test("a failed untick (the revert toggle) puts the row back, struck, at its place", () => {
  let state = step(start(...IDS), tick("a"));
  state = { ...state, server: open(...IDS.slice(1)) };
  state = step(state, untick("a"));
  state = step(state, tick("a"));
  assert.deepEqual(idsOf(state.rows).slice(0, 2), ["a*", "b"]);
  assert.equal(state.sets.untickedHere.size, 0);
  assert.equal(tileItemsLeft(state.rows, state.server, state.sets), 9);
});

test("a row added on the tile keeps its place when ticked then unticked, instead of jumping to the end", () => {
  let state = start("a", "b", "c");
  state = step(state, { type: "add", item: { id: "temp-1", text: "n", note: null, checkedAt: null } } as never);
  state = step(state, { type: "confirm", tempId: "temp-1", id: "n" } as never);
  state = { ...state, server: open("a", "b", "c") };
  // Not listed yet: tick, then untick; it stays where it is (the end), and the server later lists it in the middle.
  state = step(state, tick("n"));
  state = step(state, untick("n"));
  assert.deepEqual(idsOf(state.rows), ["a", "b", "c", "n"]);
  // Held at the front: tick it when the server has it first, the server then drops it, untick keeps index 0.
  let first = start("n", "a", "b");
  first = step(first, tick("n"));
  first = { ...first, server: open("a", "b") };
  first = step(first, { type: "add", item: { id: "z", text: "z", note: null, checkedAt: null } } as never);
  first = step(first, untick("n"));
  assert.deepEqual(idsOf(first.rows).slice(0, 2), ["n", "a"]);
  assert.equal(tileItemsLeft(first.rows, first.server, first.sets), 4);
});

test("a plain tick and untick on a row the server still lists is unchanged", () => {
  let state = step(start("a", "b", "c"), tick("b"));
  assert.deepEqual(idsOf(state.rows), ["a", "b*", "c"]);
  state = step(state, untick("b"));
  assert.deepEqual(idsOf(state.rows), ["a", "b", "c"]);
  assert.equal(tileItemsLeft(state.rows, state.server, state.sets), 3);
});

test("trackTileChange: add, confirm and delete move the added ids, toggle moves untickedHere, edit and clear leave both", () => {
  let sets = trackTileChange(NO_TILE_SETS, { type: "add", item: { id: "temp-1", text: "n", note: null, checkedAt: null } });
  assert.deepEqual([...sets.added], ["temp-1"]);
  sets = trackTileChange(sets, { type: "confirm", tempId: "temp-1", id: "n" });
  assert.deepEqual([...sets.added], ["n"]);
  sets = trackTileChange(sets, { type: "toggle", id: "n", checkedAt: null });
  assert.deepEqual([...sets.untickedHere], ["n"]);
  assert.deepEqual(trackTileChange(sets, { type: "edit", id: "n", text: "x", note: null }), sets);
  assert.deepEqual(trackTileChange(sets, { type: "clear" }), sets);
  sets = trackTileChange(sets, { type: "toggle", id: "n", checkedAt: NOON });
  assert.equal(sets.untickedHere.size, 0);
  sets = trackTileChange(trackTileChange(sets, { type: "toggle", id: "n", checkedAt: null }), { type: "delete", id: "n" });
  assert.equal(sets.added.size + sets.untickedHere.size, 0);
  assert.equal(NO_TILE_SETS.added.size, 0, "the shared empty sets are never mutated");
});
