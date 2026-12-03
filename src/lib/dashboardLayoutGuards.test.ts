// Guards for the two dashboard-layout actions: saveDashboardLayout in
// preferences.ts and saveTabletLayout in tabletLayout.ts (mission 112, moved 114).
// They read the source as text, because the actions need a session and a
// database. The rule: a phone layout is never written from the wall tablet,
// and the tablet's layout is never written by anyone but the tablet. Each
// check has a negative control below, so it cannot pass by accident.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const SOURCE = readFileSync(path.join(process.cwd(), "src/app/actions/preferences.ts"), "utf8");
const TABLET_SOURCE = readFileSync(path.join(process.cwd(), "src/app/actions/tabletLayout.ts"), "utf8");

/** Remove `/* ... *\/` and `// ...` comments. Good enough for this file: no `//` inside strings that matter. */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

/** The body of one exported async function: from its `export async function NAME` to the next one (or the end), comments removed. */
function bodyOf(source: string, name: string): string {
  const start = source.indexOf(`export async function ${name}`);
  assert.notEqual(start, -1, `${name} not found`);
  const rest = source.slice(start + 1);
  const next = rest.indexOf("export async function");
  const end = next === -1 ? source.length : start + 1 + next;
  return stripComments(source.slice(start, end));
}

/** True when `guard` appears in `body` before the first `db.`. */
function guardBeforeWrite(body: string, guard: RegExp): boolean {
  const g = guard.exec(body);
  const w = body.indexOf("db.");
  return g !== null && w !== -1 && g.index < w;
}

const DEVICE_GUARD = /if \(user\.isDevice\)\s*\{\s*return \{ error/;
const TABLET_GUARD = /if \(!tabletMayCustomizeDashboard\(user\.role\)\)/;
const PIN_STEP = /passPinGate\(/;

/** True when the PIN step comes after the tablet-rule guard. */
function pinStepAfterGuard(body: string): boolean {
  const g = TABLET_GUARD.exec(body);
  const p = PIN_STEP.exec(body);
  return g !== null && p !== null && g.index < p.index;
}

test("saveDashboardLayout refuses the device before it touches the database", () => {
  assert.equal(guardBeforeWrite(bodyOf(SOURCE, "saveDashboardLayout"), DEVICE_GUARD), true);
});

test("saveDashboardLayout never mentions the tablet's table", () => {
  assert.equal(bodyOf(SOURCE, "saveDashboardLayout").includes("tabletDashboardLayout"), false);
});

test("saveTabletLayout checks the tablet rule before it touches the database", () => {
  assert.equal(guardBeforeWrite(bodyOf(TABLET_SOURCE, "saveTabletLayout"), TABLET_GUARD), true);
});

test("saveTabletLayout checks the PIN after the tablet rule and before it touches the database", () => {
  const body = bodyOf(TABLET_SOURCE, "saveTabletLayout");
  assert.equal(guardBeforeWrite(body, PIN_STEP), true);
  assert.equal(pinStepAfterGuard(body), true);
});

test("saveTabletLayout writes only the tablet's table, never a person's preferences", () => {
  const body = bodyOf(TABLET_SOURCE, "saveTabletLayout");
  assert.equal(body.includes("db.tabletDashboardLayout"), true);
  assert.equal(body.includes("db.userPreferences"), false);
  const writes = body.match(/db\.\w+/g) ?? [];
  assert.deepEqual([...new Set(writes)], ["db.tabletDashboardLayout"]);
});

test("saveTabletLayout takes whose row to write from the server's lens, never from the input", () => {
  const body = bodyOf(TABLET_SOURCE, "saveTabletLayout");
  assert.match(body, /readTabletLens\(/);
  assert.match(body, /tabletViewKey\(lens\?\.id \?\? null\)/);
  assert.match(body, /where: \{ viewKey: key\.viewKey \}/);
  assert.equal(/viewKey[^\n]*\binput\b/.test(body), false);
  assert.equal(/tabletViewKey\([^)]*\binput\b/.test(body), false);
  // The guards still come first: the lens is read after the PIN step and before the write.
  assert.equal(body.indexOf("passPinGate(") < body.indexOf("readTabletLens("), true);
  assert.equal(body.indexOf("readTabletLens(") < body.indexOf("db."), true);
});

test("saveTabletLayout refuses a view that is not the server's lens, before it writes", () => {
  const body = bodyOf(TABLET_SOURCE, "saveTabletLayout");
  assert.match(body, /\(viewId \?\? null\) !== \(lens\?\.id \?\? null\)/);
  assert.equal(body.indexOf("readTabletLens(") < body.indexOf("viewId ??"), true);
  assert.equal(body.indexOf("viewId ??") < body.indexOf("db."), true);
  // The refusal returns, so the write below it is not reached.
  assert.match(body, /\{\s*return \{ error: TABLET_FACES_WORDS\.staleViewSave, staleView: true \}/);
});

test("preferences.ts no longer defines saveTabletLayout", () => {
  assert.equal(SOURCE.includes("function saveTabletLayout"), false);
  assert.equal(TABLET_SOURCE.includes("export async function saveTabletLayout"), true);
});

// --- negative controls: the checks above must fail on bad code ----------

const GOOD = `export async function a() {\n  if (user.isDevice) {\n    return { error: "no" };\n  }\n  await db.x.upsert({});\n}\n`;

test("control: a view check placed after the write is caught", () => {
  const goodBody = `export async function s(viewId) {\n  const lens = await readTabletLens(u);\n  if ((viewId ?? null) !== (lens?.id ?? null)) return 1;\n  await db.x.upsert({});\n}\n`;
  const lateBody = `export async function s(viewId) {\n  const lens = await readTabletLens(u);\n  await db.x.upsert({});\n  if ((viewId ?? null) !== (lens?.id ?? null)) return 1;\n}\n`;
  const before = (src: string) => src.indexOf("viewId ??") < src.indexOf("db.");
  assert.equal(before(bodyOf(goodBody, "s")), true);
  assert.equal(before(bodyOf(lateBody, "s")), false);
});

test("control: a guard placed after the write is caught", () => {
  const late = `export async function a() {\n  await db.x.upsert({});\n  if (user.isDevice) {\n    return { error: "no" };\n  }\n}\n`;
  assert.equal(guardBeforeWrite(bodyOf(GOOD, "a"), DEVICE_GUARD), true);
  assert.equal(guardBeforeWrite(bodyOf(late, "a"), DEVICE_GUARD), false);
});

test("control: a guard that exists only in a comment is caught", () => {
  const commented = `export async function a() {\n  // if (user.isDevice) { return { error: "no" }; }\n  /* if (user.isDevice) { return { error: "no" }; } */\n  await db.x.upsert({});\n}\n`;
  assert.equal(guardBeforeWrite(bodyOf(commented, "a"), DEVICE_GUARD), false);
});

test("control: the cutter stops at the next exported function", () => {
  const two = `export async function a() {\n  await db.x.upsert({});\n}\n\nexport async function b() {\n  await db.tabletDashboardLayout.upsert({});\n}\n`;
  assert.equal(bodyOf(two, "a").includes("tabletDashboardLayout"), false);
  assert.equal(bodyOf(two, "b").includes("tabletDashboardLayout"), true);
});

test("control: a tablet action that also writes preferences is caught", () => {
  const bad = `export async function t() {\n  await db.tabletDashboardLayout.upsert({});\n  await db.userPreferences.upsert({});\n}\n`;
  const writes = bodyOf(bad, "t").match(/db\.\w+/g) ?? [];
  assert.notDeepEqual([...new Set(writes)], ["db.tabletDashboardLayout"]);
});

test("control: a PIN step after the write, before the guard, or missing is caught", () => {
  const good = `export async function a() {\n  if (!tabletMayCustomizeDashboard(user.role)) {\n    return { error: "no" };\n  }\n  await passPinGate(g, pin);\n  await db.x.upsert({});\n}\n`;
  const late = `export async function a() {\n  if (!tabletMayCustomizeDashboard(user.role)) {\n    return { error: "no" };\n  }\n  await db.x.upsert({});\n  await passPinGate(g, pin);\n}\n`;
  const early = `export async function a() {\n  await passPinGate(g, pin);\n  if (!tabletMayCustomizeDashboard(user.role)) {\n    return { error: "no" };\n  }\n  await db.x.upsert({});\n}\n`;
  const missing = `export async function a() {\n  if (!tabletMayCustomizeDashboard(user.role)) {\n    return { error: "no" };\n  }\n  await db.x.upsert({});\n}\n`;
  assert.equal(guardBeforeWrite(bodyOf(good, "a"), PIN_STEP) && pinStepAfterGuard(bodyOf(good, "a")), true);
  assert.equal(guardBeforeWrite(bodyOf(late, "a"), PIN_STEP), false);
  assert.equal(pinStepAfterGuard(bodyOf(early, "a")), false);
  assert.equal(guardBeforeWrite(bodyOf(missing, "a"), PIN_STEP), false);
});

test("control: a write key built from the input is caught", () => {
  const bad = `export async function t(input) {\n  const lens = await readTabletLens(user);\n  await db.tabletDashboardLayout.upsert({ where: { viewKey: input.viewKey } });\n}\n`;
  const body = bodyOf(bad, "t");
  assert.equal(/viewKey[^\n]*\binput\b/.test(body), true);
  assert.equal(/tabletViewKey\(lens\?\.id \?\? null\)/.test(body), false);
});
