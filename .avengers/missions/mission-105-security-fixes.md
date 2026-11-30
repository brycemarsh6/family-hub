# Mission 105: Security fixes 1, 2 and 4

(Started as "Mission 104"; the Winnie API announce mission merged first under 104, so this one was renumbered to 105 at merge. Commit messages still say "Mission 104 C1" to "C4".)

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR #171 merged as 99aa57b; live in production, see Delivery)
**Started:** 2026-11-30 · **Updated:** 2026-11-30

## Brief

- **Goal:** fix three items from the 2026-11-28 security review (kept on the
  unpushed branch `claude/security-org-review-f04cfe`, not copied here) before
  relatives get their own copies: (1) update Next.js 16.2.12 to 16.4.6,
  (2) make every signed-in page check the login itself, (4) turn the Winnie
  API off on any copy that is not Bryce's.
- **Done means:**
  - `next` and `eslint-config-next` are 16.4.6 in `package.json` and the lockfile;
    `npm audit` no longer lists any `next` advisory; the gauntlet passes.
  - Every `page.tsx` under `src/app/(app)/` except `/login` calls
    `requireVerifiedUser()` or `requireRole()`, and a test fails if a future
    page forgets.
  - Every `/api/assistant/v1/*` route returns 404 when `isOwnerCopy()` is false,
    before the token is checked, and a test proves it.
- **Out of scope:** review fixes 3 (sign out other devices on a password
  change) and 5 (stale docs); `zod` and `@vercel/blob` updates; security
  headers; anything under `/settings/calendars` or `docs/new-family-copy.md`
  (open PRs 8 and 10 own those).

### Fury's verification of the review's claims (2026-11-30, on main e705825)

- `package.json:47` `"next": "16.2.12"`, `:62` `"eslint-config-next": "16.2.12"`. Confirmed.
- `src/lib/assistant/assistantRoute.ts:94` checks only `ASSISTANT_API_TOKEN_HASH`; no
  `isOwnerCopy()` anywhere in `src/lib/assistant/`. Voice (`route.ts:49`) and
  Alexa (`route.ts:112`) return 404 when not the owner copy. Confirmed.
- `src/app/(app)/layout.tsx:80` reads `getVerifiedUser()` and carries on when it is
  null. Confirmed. **The gap is wider than the review said:** not 4 pages but
  every page below that calls `getVerifiedUser()` and reads data with a null
  user, or has no check at all:
  - no check, reads data: recipes `(browse)`, `[id]/edit`, `[id]/print`,
    `cookbooks/[id]`, `new`
  - `getVerifiedUser()` only, reads data anyway: `(home)` (treats a null user
    as the tablet!), `calendar`, `kitchen/shopping`, `kitchen/inventory`,
    `kitchen/expiring`, `kitchen/cooking/meal-plan`, `recipes/[id]`
  - no check, no data: `recipes/new/{link,manual,paste,photo}`, `lists`
- **Decision (Fury, structure call): no redirect in the layout.** Two reasons.
  `/login` lives under the same `(app)` layout, so "redirect when there is no
  user" there would loop forever for a phone holding an old cookie; and the
  Next.js 16 auth guide (`node_modules/next/dist/docs/01-app/02-guides/authentication.md:1348-1354`)
  says layouts don't re-run on navigation, so the check belongs in each page
  next to the data. In its place: every page guards itself, and a test fails
  the build if a page forgets. Reported to the planning chat.

## Danger register

From AGENTS.md, absolute for every agent:
- Local `.env` points at the Neon **dev** branch, which holds a real snapshot of
  family data (password hashes included). Never `npm run db:seed` / `db:reset`.
  No script that cleans the `User` table. No migrations in this mission.
- No secrets in chat, git or code. Never print `.env` values.
- Never `git add -A` / `git add .`; stage by explicit path, then `git show --stat HEAD`.
- No pushing by Stark or the gates. Only Fury pushes, after all gates pass.
- `npm install` may only change `package.json` and `package-lock.json`.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`
- `npm audit --omit=dev` (no `next` advisory left)

## Assembled

- Stark + Vision (always).
- Captain: two new files (a test helper and a test) and edits across 16 pages.
- Strange: **out.** Nothing a signed-in person sees changes; a signed-out phone
  with an old cookie now lands on the existing login page.
- Banner: out. Fury read the code inline (small, familiar area).

## Contracts

C1 runs first (it changes `node_modules`, which C2 and C3 build against).
C2 and C3 then run in parallel: their file lists are disjoint.

### C1 - Update Next.js to 16.4.6

- **Status:** DONE (commit "Mission 104 C1"). Stark: next 16.4.6 listed once; audit --omit=dev 18 (1 critical) to 15 (0 critical, no next entry); tsc, eslint, Denver 2689/2689, UTC 2689 run 2679 pass 0 fail, build all green. Needed `npx prisma generate` (stale local client, not a Next issue). Upgrade notes: two removed experimental flags, neither used here.
- **Boundaries:** may touch: `package.json` (the `next` and `eslint-config-next` lines only), `package-lock.json`, plus small source fixes only if 16.4.6 breaks the build or types (each listed in the report with the reason) · must not touch: `prisma/`, `.env`, `src/lib/assistant/`, `src/app/(app)/**/page.tsx`, every other dependency version
- **Objective:** move `next` and `eslint-config-next` from 16.2.12 to exactly 16.4.6
  and keep the whole gauntlet green.
- **Steps:** `npm install next@16.4.6 eslint-config-next@16.4.6 --save-exact`
  (keep the exact pins the file already uses). Then read the upgrade notes in
  `node_modules/next/dist/docs/` (search for "16.3", "16.4", "upgrad", "deprecat")
  and report anything that touches this app (`proxy.ts`, Server Actions,
  `after()`, route handlers, caching).
- **Verification:** the full gauntlet above; `npm ls next` shows 16.4.6 once.
- **Evidence required:** `git diff --stat`; the version lines of the diff; the
  tail of each gauntlet command with pass counts; `npm audit --omit=dev` before
  and after (counts and the `next` lines); a short list of upgrade notes read
  and whether each applies.
- **Done criteria:** gauntlet green, no `next` advisory left. **If 16.4.6 breaks
  something that needs more than a small fix, stop, revert, and report
  BLOCKED with the error.**

### C2 - Every signed-in page checks the login itself

- **Status:** DONE (commit "Mission 104 C2"). 17 pages await `requireVerifiedUser()` first; `pageGuards.ts` checks the syntax tree for an awaited guard imported from `@/lib/dal` (stricter than asked); test walks all 51 `(app)` pages. Negative control: removing the print page guard failed the test naming that page. Denver 2698/2698, UTC 2688 pass + 10 suite skips, tsc, eslint green. Builder did not capture a clean build exit code: gate must re-run. Note from Stark: "Only to decide whether Edit/Delete render" comments on several pages are now slightly stale; `lists` became dynamic.
- **Boundaries:** may touch: `src/app/(app)/(home)/page.tsx`, `src/app/(app)/calendar/page.tsx`, `src/app/(app)/lists/page.tsx`, `src/app/(app)/kitchen/shopping/page.tsx`, `src/app/(app)/kitchen/inventory/page.tsx`, `src/app/(app)/kitchen/expiring/page.tsx`, `src/app/(app)/kitchen/cooking/meal-plan/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/(browse)/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/[id]/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/[id]/edit/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/[id]/print/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/cookbooks/[id]/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/new/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/new/link/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/new/manual/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/new/paste/page.tsx`, `src/app/(app)/kitchen/cooking/recipes/new/photo/page.tsx`, `src/app/(app)/layout.tsx` (comment only: point at the new test, say why the layout does not redirect), new `src/lib/testing/pageGuards.ts`, new `src/lib/pageGuards.test.ts` · must not touch: `src/lib/dal.ts`, `src/proxy.ts`, `src/app/(app)/login/page.tsx`, `package.json`, `src/lib/assistant/`, `src/app/(app)/settings/calendars/`
- **Objective:** every `page.tsx` under `src/app/(app)/` except `login/page.tsx`
  calls `requireVerifiedUser()` or `requireRole()` from `src/lib/dal.ts` before
  it reads any data, with a test that fails if a page forgets.
- **How:** where a page does `const user = await getVerifiedUser();` and then
  handles null (`user !== null && ...`, `user?.x ?? default`), switch to
  `requireVerifiedUser()` and drop the null handling, keeping behaviour for a
  real user identical. Note `(home)` today treats a null user as the tablet
  (`user?.isDevice ?? true`); that becomes `user.isDevice`. Put the guard
  before any `db.` call or loader in the page, or inside the same
  `Promise.all` only if it can't delay the redirect past a data read (simplest:
  await it first; `loadSessionUser` is `cache()`d and the layout already ran
  it, so this costs no extra database trip).
- **The test:** `pageGuards.ts` exports a pure function that, given a page's
  source text, says whether it calls `requireVerifiedUser(` or `requireRole(`
  outside comments and strings (reuse the comment/string stripping idea in
  `src/lib/testing/assistantRouteGate.ts`; import from it if it exports a
  helper, don't copy it). `pageGuards.test.ts` (a) unit-tests that function
  (accepts a real call; rejects a call only in a comment or a string; rejects
  `getVerifiedUser(` alone) and (b) walks every `page.tsx` under `src/app/(app)/`
  and asserts each passes, except an explicit allowlist `["login/page.tsx"]`,
  and asserts every allowlist entry exists (so a stale allowlist fails too).
  `src/lib/*.test.ts` is already in the test glob: no `package.json` change.
- **Verification:** gauntlet; plus a **negative control**: temporarily remove
  the guard from one page, show `npm test` fails naming that page, restore it,
  show it passes.
- **Evidence required:** `git diff --stat`; the guard line of each page; the
  negative-control output; gauntlet tails with counts.
- **Done criteria:** all 17 non-login pages guarded; test passes and is proven
  to catch a missing guard.

### C3 - Winnie's API is off on relatives' copies

- **Status:** DONE (commit "Mission 104 C3"). `assistantApiOpen()` is a type guard in `authPolicy.ts` (stays pure); the wrapper builds a `gate` object so the hash narrows without a cast. `ownerGateViolations()` syntax-tree check that `isOwnerCopy()` and `assistantApiOpen(` run before `parseBearer(`. Negative control: `ownerCopy: true` failed with "never calls isOwnerCopy()". Gauntlet green.
- **Boundaries:** may touch: `src/lib/assistant/assistantRoute.ts`, `src/lib/assistant/authPolicy.ts`, `src/lib/assistant/authPolicy.test.ts`, `src/lib/testing/assistantRouteGate.ts`, `src/lib/assistant/routeGate.test.ts`, `src/proxy.ts` (comment only: the gate's first step is now the owner check) · must not touch: `src/lib/copyConfig.ts`, `src/lib/ownerCopyFlag.ts`, `src/app/api/assistant/v1/**`, `package.json`, `src/app/(app)/**/page.tsx`
- **Objective:** every `/api/assistant/v1/*` route returns an empty 404 when
  `isOwnerCopy()` is false, as its very first step, before the token-hash and
  bearer checks, with a test.
- **How:** add a pure `assistantApiOpen({ ownerCopy, tokenHash })` to
  `authPolicy.ts` (true only when `ownerCopy` is true **and** `tokenHash` is a
  non-empty string). In `assistantRoute.ts` replace the hash-only check with
  `if (!assistantApiOpen({ ownerCopy: isOwnerCopy(), tokenHash: expectedHash })) return Response.json({}, { status: 404 });`
  keeping the same 404 shape as today, and update the order comment at the top
  of the file. Then `expectedHash` is narrowed for `isTokenValid` (use a
  non-null value the type system accepts without a cast if possible).
- **The tests:** (a) `authPolicy.test.ts`: the four combinations of owner
  copy true/false and hash set/missing, plus an empty-string hash. (b) a
  source check (in `routeGate.test.ts`, helper in `assistantRouteGate.ts` if
  needed) that `assistantRoute.ts` calls `isOwnerCopy()` and
  `assistantApiOpen(` and that this comes before `parseBearer(` in the file,
  so a refactor that drops or reorders the gate fails CI.
- **Verification:** gauntlet; negative control: remove `isOwnerCopy()` from the
  call, show the test fails, restore.
- **Evidence required:** the diff of `assistantRoute.ts`; test output; negative control.
- **Done criteria:** a copy without `MARSHEE_OWNER_COPY=1` cannot reach any
  Winnie route, proven by tests; owner copy behaviour unchanged.

### C4 - Make the comments and rules tell the truth after C2 and C3

- **Status:** DONE (commit "Mission 104 C4"). Comments and docs only, 10 files. Fury then fixed three STRUCTURE.md sentences from Vision pass 2 (cron order, Weekly Planning page redirects, pageGuards checks presence not position).
- **Boundaries:** may touch (comments only in code files): `src/app/(app)/kitchen/cooking/recipes/[id]/page.tsx`, `src/app/(app)/kitchen/cooking/meal-plan/page.tsx`, `src/app/(app)/kitchen/shopping/page.tsx`, `src/app/(app)/kitchen/inventory/page.tsx`, `src/app/(app)/kitchen/expiring/page.tsx`, `src/app/(app)/calendar/page.tsx`, `src/app/(app)/(home)/page.tsx`, `src/app/(app)/layout.tsx`, `STRUCTURE.md`, `README.md` · must not touch: any non-comment code, `src/lib/`, `src/proxy.ts`, `package.json`, `AGENTS.md`, `CLAUDE.md`, `next.config.ts`
- **Objective:** fix the gate NOTEs about comments and rules that are now false or missing:
  1. Each "Only to decide whether X renders" comment on the six kitchen/recipe/calendar pages: say the line also sends a signed-out visitor to `/login` (enforced by `src/lib/pageGuards.test.ts`), then what it decides, then that the action is the real server-side gate. Match the wording style already at `(home)/page.tsx:54`.
  2. `(home)/page.tsx` JSDoc that says the real login gate is `proxy.ts` plus the shared `(app)` layout: now each page's own guard.
  3. `layout.tsx` lines saying the real protection is "the DAL's per-action guard": make it "per-action and per-page guards".
  4. `STRUCTURE.md` guard-form rule (after "Pages use the redirecting guards ... never the null-returning ones."): add Captain's amendment 1 (every `page.tsx` under `src/app/(app)/` awaits one, imported from `@/lib/dal`, before reading data; the `(app)` layout never redirects because `/login` lives under it and layouts don't re-run on navigation; `src/lib/pageGuards.test.ts` enforces it; `login/page.tsx` is the only allowlist entry and a new entry needs its reason beside it; mission-104). In the "Hiding UI is never the gate" bullet, `getVerifiedUser()` becomes `requireVerifiedUser()`.
  5. `STRUCTURE.md` Route Handler paragraph near line 46: `/api/assistant/v1/` "(whose gate is the shared `assistantRoute` wrapper; its first step is the owner-copy check)", and a new Boundary-rules bullet after that paragraph per Captain's amendment 2: owner-only features check `isOwnerCopy()` (`src/lib/copyConfig.ts`) first, answering 404 for a route or not rendering for a page or menu row on a relative's copy; instances `/api/voice`, `/api/alexa`, `/api/feedback-inbox`, `/api/cron/briefing`, Weekly Planning (`canUseWeeklyPlanning`), and `/api/assistant/v1/` through `assistantApiOpen` in `src/lib/assistant/authPolicy.ts`, pinned first in the wrapper by `ownerGateViolations` (`src/lib/assistant/routeGate.test.ts`); a new owner-only feature without it is a BLOCKER (mission-104). Verify every name you write exists with grep before writing it.
  6. `README.md` "Turn it off" bullet near line 122: add that the API also answers 404 on any copy without `MARSHEE_OWNER_COPY=1` (relatives' copies, and Vercel Preview).
  No em dashes or en dashes in any new text (Bryce's rule).
- **Verification:** `git diff` shows only comment and doc lines changed in code files (`git diff -U0 -- 'src/**' | grep '^[-+]' | grep -v '^[-+][-+]'` lines are all comments); `npx tsc --noEmit`, `npx eslint .`, `npm test` green; `grep -n "[–—]"` on the new lines finds none.
- **Evidence required:** the full diff; the grep checks for every name written into STRUCTURE.md; gauntlet tails.
- **Done criteria:** no comment says the layout or proxy is the login gate; STRUCTURE.md names the page-guard and owner-gate rules; tests still green.

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | PASS | 0 | gauntlet re-run all green, build exit 0, audit 15 / 0 critical / no next; boundaries clean; no loop on /login; no assistant route bypasses the wrapper |
| 2 | Vision | PASS | 0 | C4 is comments/docs only; tsc, eslint, 2698/2698; three wording NOTEs, fixed by Fury in the delivery commit |
| 1 | Captain | PASS | 0 | placement, naming, purity, sizes fine; proposed two STRUCTURE.md amendments; stale comments |

Notes kept for later (not this mission):
- Vision: Next 16.3 made the new scroll handler default (focus unchanged after navigation); watch calendar and drawer on Bryce's next phone test.
- Vision: eslint-config-next 16.4.6 adds a warning at `src/components/WeeklyPlanSession.tsx:146` (deliberate full reload); a reasoned disable comment later.
- Vision: Turbopack CSS warning on a literal `@min-[Nrem]` class text somewhere Tailwind scans; harmless.
- Vision: `agentRules` is on by default from 16.3. Fury checked: AGENTS.md already carries the `nextjs-agent-rules` markers, so `next dev` updates that block in place, no duplicate. Left on.
- Vision: `pageGuards` proves a guard exists, not that it comes before the first data read; all current pages put it first. Optional tightening later.
- Captain: `parse` in `assistantRouteGate.ts` now has a second caller; move it to `src/lib/testing/tsSource.ts` if a third appears.
- Preview deployments now 404 the Winnie API (no `MARSHEE_OWNER_COPY` there). Nothing depends on it.

## Handoff log

- 2026-11-30 Fury: verified claims, wrote C1 to C3.
- 2026-11-30 Fury: C1 done and committed. C2 and C3 dispatched in parallel.
- 2026-11-30 Fury: C2 and C3 done and committed. Vision and Captain pass 1 dispatched.
- 2026-11-30 Fury: both gates PASS. C4 (comments and rules from the NOTEs) dispatched; Vision pass 2 after.
- 2026-11-30 Fury: Vision pass 2 PASS; three STRUCTURE.md wording NOTEs fixed; phone test added to status.md; merged origin/main; pushing.
- 2026-11-30 Fury: PR 171 Gauntlet green, then main gained another mission 104 (Winnie API announce). Renumbered this mission to 105, merged main again, added `/api/cron/api-announce` to the owner-only rule instances.
- 2026-11-30 Fury: PR 171 merged (99aa57b); production build failed on the migration lock; Bryce chose a delivery PR. The 99aa57b redeploy and PR 172 both went Ready first; production confirmed serving the fixes.

## Delivery

- **Shipped:** Next.js 16.4.6 (no critical audit entry left); every `(app)` page
  except `/login` awaits `requireVerifiedUser()` (17 pages changed, test
  `src/lib/pageGuards.test.ts`); Winnie's API 404s on any copy without
  `MARSHEE_OWNER_COPY=1` (`assistantApiOpen`, tests in `authPolicy.test.ts`
  and `routeGate.test.ts`); STRUCTURE.md page-guard and owner-only rules.
- **Changed from the brief:** no redirect in the `(app)` layout (see Brief, Decision).
- **Merged:** PR #171, merge commit 99aa57b, after three Gauntlet runs (main
  moved twice while it ran: the Winnie API announce mission and PR 10).
- **First production build failed:** `prisma migrate deploy` timed out on the
  Postgres advisory lock (P1002, 10 s), most likely because PR 10's production
  build was migrating at the same moment. The two builds before it
  (81a5414, 1f8054e) were Ready. No code cause. A manual redeploy from Claude
  was refused by the permission check, and Bryce chose a small delivery PR
  (#174, this record). Before it merged, the 99aa57b build was redeployed
  from Vercel and went Ready, and PR 172 (2284380) merged on top. Production
  was confirmed on 2026-11-30 serving deployment `dpl_5op4vPjtPAzPbdrbvYdZzhPiHsM8`
  (commit 2284380, state READY, alias marshee.themarshandco.com), which
  contains 99aa57b (`git merge-base --is-ancestor`).
- **Lesson:** two merges a few minutes apart can collide on the migration
  lock. When several chats merge at once, check each production build, not
  just the last.
- **Phone test:** `.avengers/status.md`, "Security fixes 1, 2, 4 (mission 105)".
- **Deliberate leftovers:** the NOTEs under the Gate ledger; review fixes 3 and 5.
