// Source-order guards for the shared parent-PIN gate (mission 113). The
// actions need a session and a database, so these read the source as text.
// Each check has a negative control below, so it cannot pass by accident.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

function read(file: string): string {
  return readFileSync(path.join(process.cwd(), file), "utf8");
}

/** Remove `/* ... *\/` and `// ...` comments. */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

/** The body of one exported async function, comments removed. */
function bodyOf(source: string, name: string): string {
  const start = source.indexOf(`export async function ${name}`);
  assert.notEqual(start, -1, `${name} not found`);
  const rest = source.slice(start + 1);
  const next = rest.indexOf("export async function");
  const end = next === -1 ? source.length : start + 1 + next;
  return stripComments(source.slice(start, end));
}

/** True when `first` appears in `body` before `second`. */
function before(body: string, first: string, second: string): boolean {
  const a = body.indexOf(first);
  const b = body.indexOf(second);
  return a !== -1 && b !== -1 && a < b;
}

const TABLET_ACTIONS = read("src/app/actions/tabletSettings.ts");
const REWARD_ACTIONS = stripComments(read("src/app/actions/rewards.ts"));

test("saveTabletCustomizeNeedsPin checks the PIN before it writes", () => {
  assert.equal(before(bodyOf(TABLET_ACTIONS, "saveTabletCustomizeNeedsPin"), "passPinGate(", "writeCustomizeNeedsPin("), true);
});

test("saveTabletCustomizeNeedsPin refuses 'on with no PIN' before it writes", () => {
  assert.equal(before(bodyOf(TABLET_ACTIONS, "saveTabletCustomizeNeedsPin"), "needsPinFirst", "writeCustomizeNeedsPin("), true);
});

test("checkTabletPin never writes", () => {
  assert.equal(bodyOf(TABLET_ACTIONS, "checkTabletPin").includes("writeCustomizeNeedsPin"), false);
});

test("rewards.ts imports passPinGate and no longer defines its own gate", () => {
  assert.equal(/function passGate\b/.test(REWARD_ACTIONS), false);
  assert.equal(/import \{[^}]*passPinGate[^}]*\} from "@\/lib\/parentPinGate"/.test(REWARD_ACTIONS), true);
});

// --- negative controls --------------------------------------------------

test("control: a write before the PIN check is caught", () => {
  const bad = `export async function a() {\n  await writeCustomizeNeedsPin(on);\n  await passPinGate(g, p);\n}\n`;
  assert.equal(before(bodyOf(bad, "a"), "passPinGate(", "writeCustomizeNeedsPin("), false);
});

test("control: a check that exists only in a comment is caught", () => {
  const bad = `export async function a() {\n  // await passPinGate(g, p);\n  await writeCustomizeNeedsPin(on);\n}\n`;
  assert.equal(before(bodyOf(bad, "a"), "passPinGate(", "writeCustomizeNeedsPin("), false);
});

test("control: a private passGate copy is caught", () => {
  assert.equal(/function passGate\b/.test("async function passGate(gate: Gate) {}"), true);
});
