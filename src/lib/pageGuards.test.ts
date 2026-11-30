import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { callsLoginGuard } from "./testing/pageGuards";

// Every page under src/app/(app)/ checks the login itself, next to its data.
// The (app) layout deliberately does not redirect (see the comment there), so
// this test is what stops a new page from shipping unguarded.

const APP_DIR = path.join(process.cwd(), "src", "app", "(app)");

// Paths relative to (app)/. login is the sign-in page itself.
const ALLOWED_UNGUARDED = ["login/page.tsx"];

function pageFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...pageFiles(full));
    else if (/^page\.(ts|tsx|js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const IMPORT = 'import { requireVerifiedUser, requireRole } from "@/lib/dal";\n';

test("the guard check accepts an awaited requireVerifiedUser or requireRole call", () => {
  assert.equal(callsLoginGuard(IMPORT + "export default async function P() { await requireVerifiedUser(); }"), true);
  assert.equal(callsLoginGuard(IMPORT + 'export default async function P() { const u = await requireRole("admin"); }'), true);
  assert.equal(callsLoginGuard(IMPORT + "export default async function P() { const [a] = await Promise.all([1]); await requireVerifiedUser(); }"), true);
});

test("the guard check rejects a guard that only appears in a comment or a string", () => {
  assert.equal(callsLoginGuard(IMPORT + "// await requireVerifiedUser();\nexport default function P() {}"), false);
  assert.equal(callsLoginGuard(IMPORT + "/* await requireRole('admin') */\nexport default function P() {}"), false);
  assert.equal(callsLoginGuard(IMPORT + 'export default function P() { return "await requireVerifiedUser()"; }'), false);
  assert.equal(callsLoginGuard(IMPORT + "export default function P() { return `await requireRole()`; }"), false);
});

test("the guard check rejects getVerifiedUser alone, an un-awaited call, or a look-alike", () => {
  assert.equal(
    callsLoginGuard('import { getVerifiedUser } from "@/lib/dal";\nexport default async function P() { await getVerifiedUser(); }'),
    false,
  );
  assert.equal(callsLoginGuard(IMPORT + "export default async function P() { requireVerifiedUser(); }"), false);
  assert.equal(
    callsLoginGuard("async function requireVerifiedUser() {}\nexport default async function P() { await requireVerifiedUser(); }"),
    false,
  );
  assert.equal(
    callsLoginGuard('import { requireVerifiedUser } from "./elsewhere";\nexport default async function P() { await requireVerifiedUser(); }'),
    false,
  );
});

test("every page under src/app/(app)/ awaits requireVerifiedUser() or requireRole()", () => {
  const pages = pageFiles(APP_DIR).map((file) => path.relative(APP_DIR, file).split(path.sep).join("/"));
  assert.ok(pages.length > 40, `expected to find the app's pages, found ${pages.length}`);
  const unguarded = pages.filter(
    (page) =>
      !ALLOWED_UNGUARDED.includes(page) && !callsLoginGuard(readFileSync(path.join(APP_DIR, page), "utf8"), page),
  );
  assert.deepEqual(
    unguarded,
    [],
    `These pages do not await requireVerifiedUser() or requireRole() from "@/lib/dal": ${unguarded.join(", ")}`,
  );
});

test("every unguarded-page allowlist entry still exists", () => {
  for (const page of ALLOWED_UNGUARDED) {
    assert.ok(existsSync(path.join(APP_DIR, page)), `${page} is on the allowlist but does not exist: remove it`);
  }
});
