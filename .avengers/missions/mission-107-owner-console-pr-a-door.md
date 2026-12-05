# Mission 107: Owner console PR A, the read-only support door

(Numbered at merge: main's highest was 105 and open PR 170 claims 106.)

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR #179 merged as 63bff23; production Ready)
**Started:** 2026-11-30 · **Updated:** 2026-11-30

## Brief

- **Goal:** build PR A of `.avengers/plans/owner-console-v1.md` (the plan is in PR 177,
  branch `claude/owner-console-plan`, not yet on main when this started): a locked,
  read-only API in every relative's copy that Bryce's copy will later call
  (`GET /api/owner/v1/status`, `GET /api/owner/v1/accounts`). Accounts only, never
  family data.
- **Done means:**
  - Both routes answer 404 when `isOwnerCopy()` is true or `OWNER_SUPPORT_KEY` is
    unset or shorter than 32 characters; 401 for a missing or wrong key (constant-time
    check); 429 over the rate limit; all before any database work. The key is never logged.
  - With the right key on a relative's copy, the answers carry exactly the allowed
    fields (below) and nothing else, and a test fails if a field outside the list ever appears.
  - Exact entries for both paths in `src/proxy.ts` `PUBLIC_ROUTES`.
  - `src/lib/ownerSupport/*.test.ts` is in `package.json`'s test glob and in AGENTS.md's
    direct `TZ=UTC` command, in the same commit.
  - `.env.example` has `OWNER_SUPPORT_KEY` as a placeholder; `docs/structure/owner-support.md`
    holds the rules and STRUCTURE.md points to it.
  - Gauntlet green.
- **Out of scope:** console screens (PR B), any POST action, any migration, the runbook
  `docs/new-family-copy.md` (the rehearsal chat owns it), `FamilyCopy`/`OwnerSupportLog` tables.

### The allowed answers (Fury, from the plan's table and Bryce's screen decisions 2 and 3)

`GET /status` → exactly:
```
{ familyName: string, version: string | null, setupFinished: boolean,
  setupFinishedDay: "YYYY-MM-DD" | null, lastSignInDay: "YYYY-MM-DD" | null,
  ai: { spentCents: number, allowanceCents: number },
  googleCalendarsLinked: number, adults: number, kids: number }
```
`GET /accounts` → exactly:
```
{ adults: [{ name: string, role: "admin" | "parent", hasPassword: boolean,
             turnedOff: boolean, lastSignInDay: "YYYY-MM-DD" | null }],
  kids: number }
```
Definitions: `familyName` = `familyName(savedFamilyName() ?? process.env.FAMILY_NAME)` (the
existing rule in `feedbackForward.ts`). `version` = first 7 characters of
`VERCEL_GIT_COMMIT_SHA`, or null. Days are household-zone days (`HOUSEHOLD_TIME_ZONE`), never
a time. `adults` = role admin or parent; `kids` = role kid; the Tablet ("device") is in
neither. Counts in `/status` are active people only (no `deactivatedAt`); `/accounts` lists
turned-off adults too, with `turnedOff: true`. `ai.spentCents` = this household month's
`loadAiMonthSummary` micro-dollars rounded to cents; `allowanceCents` = `allowanceCents()`.
`googleCalendarsLinked` = `LinkedCalendar` rows whose `direction` is not `"off"`. No ids, no
emails, no hashes in either answer.

**Last sign-in, an honest limit (Fury's structure call, reported to the parent chat):** there
is no last-sign-in column. The only record is `LoginAttempt` (success rows), and
`recordLoginAttempt` deletes rows older than 24 hours on every successful sign-in. So the
household's newest success always survives (accurate `status.lastSignInDay`), but one
adult's newest success can be swept by someone else's sign-in a day later: their
`lastSignInDay` is then null, meaning "not known". PR A reports what exists and does not
change login code or add a column. A durable per-person day needs an additive column, which
belongs in PR B or C (they carry migrations).

**Rate limit (Fury's structure call):** no table may be added and the door must not write,
so the limit is an in-memory counter per running server instance: 30 requests per rolling
60 seconds across both routes. It only counts requests that already passed the key check.
Honest limit: Vercel can run several instances, so the real ceiling is 30 per instance. A
durable limit can ride on PR C's `OwnerSupportLog` table.

## Danger register

- Local dev runs against the Neon `dev` branch, a copy of real family data (names, password
  hashes). Reads only. Never print names or rows into chat or reports; counts only.
- If a `DATABASE_URL` host is not the dev branch endpoint, stop and say so.
- `npm run db:seed` / `db:reset` forbidden. No clean script for `User`. No migrations in this PR.
- Never print or log `OWNER_SUPPORT_KEY` or any secret. Test keys are generated in the shell
  (`openssl rand -hex 24`) and never echoed.
- Stage by explicit path, never `git add -A`. No push except Fury at delivery.
- Do not touch `docs/new-family-copy.md`.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`
- GitHub's **Gauntlet** check on the PR.

## Assembled

- Stark + Vision (always).
- Captain: new folder `src/lib/ownerSupport/`, new route tree, a new public route.
- No Strange: nothing a person sees changes.
- No Banner: Fury read the pattern files inline (feedback inbox, proxy, AI meter, settings reader, LoginAttempt).

## Contracts

### C1: build the read-only support door with its pure rules, tests, proxy entries and docs
- **Status:** DONE
- **Boundaries:** may touch (new): `src/lib/ownerSupport/` (pure rules + tests, plus one
  `server-only` file for the key check, rate counter and loaders), `src/app/api/owner/v1/status/route.ts`,
  `src/app/api/owner/v1/accounts/route.ts`, `docs/structure/owner-support.md`.
  May touch (small edits): `src/proxy.ts`, `package.json` (test glob only), `AGENTS.md`
  (the `TZ=UTC` command only), `.env.example`, `STRUCTURE.md` (pointer entry, proxy row,
  bearer-route list), `src/lib/householdSettingsRead.ts` (one added reader for
  `setupFinishedAt`, since it is that table's only reader), `src/lib/loginRateLimit.ts` (one
  added reader of newest successful sign-ins, since it owns `LoginAttempt`),
  `src/lib/linkedCalendarsRead.ts` (one added count), this mission file's C1 Report line.
  Must not touch: `prisma/`, `docs/new-family-copy.md`, `CLAUDE.md`, any page or component,
  `src/lib/feedbackForward.ts`, `src/lib/feedbackInbox.ts`, `src/lib/aiMeter.ts`,
  `src/lib/copyConfig.ts`, login/session code other than the one added reader.
- **Verification:** the Gauntlet commands above, all green; `npm test` count rises by the new tests.
- **Evidence required:** the command outputs (tails); test names; `git diff --stat`; the
  list of answer fields as built; a short live check against `next dev` with the dev DB:
  404 without key set, 404 with `MARSHEE_OWNER_COPY=1`, 401 wrong key, 200 right key
  (report keys of the JSON only, never values), 429 after 30 calls.
- **Done criteria:** Vision re-runs the gauntlet and the attack checks himself and passes;
  Captain passes.
- **Report:** Stark, 2026-11-30: DONE. Gauntlet green (tsc, eslint 0 errors, npm test 2753/2753, TZ=UTC run 0 fail, build). 14 new tests in `src/lib/ownerSupport/`. Live check on `next dev` against the dev DB: 404 (no key, and owner copy), 401 (missing, wrong), 200 with exactly the allowed keys, 429 from the 31st request on, key never in the dev log; row counts unchanged.

### C2: Captain pass 1 fixes (people, days, docs)
- **Status:** DONE
- **Boundaries:** may touch: `src/lib/ownerSupport/door.ts`, `rules.ts`, `answers.ts` and their
  tests, `docs/structure/owner-support.md`, `docs/structure/feedback.md` (the family-label
  "only" sentence), `STRUCTURE.md` (one sentence under the owner-only rule), `AGENTS.md`
  ("five-directory" wording only), this mission file's C2 Report line. Must not touch:
  `src/lib/personInfo.ts`, `src/lib/householdPeople.ts`, `src/lib/householdDate.ts`,
  `src/lib/aiMeterPolicy.ts` (import only), `docs/new-family-copy.md`, `prisma/`.
- **Fixes:** (1) adults read with `PERSON_SELECT` + `toPersonInfo` (`hasPassword = hasAccount`), no
  `passwordHash` select in the door; (2) active counts from `loadHouseholdPersonInfos()`, split by
  `MANAGER_ROLES` vs kid; the `/accounts` adult list (turned-off included) queries
  `role in MANAGER_ROLES` with `PERSON_SELECT`, in household order (`familyOrder`, then
  createdAt) with turned-off adults last; (3) `dayInZone` built from `calendarDateInZone` +
  `formatCalendarDate`; (4) feedback.md names both family-label builders, owner-support.md
  "Reads" adds it; NOTEs: `MICRO_USD_PER_CENT` imported, STRUCTURE.md relatives-only sentence,
  AGENTS.md glob wording, `rateLimited` reuses `pruneStamps`.
- **Verification:** full Gauntlet green; privacy tests still pass; a short live recheck (200 keys,
  401, 404 owner copy) with row counts unchanged.
- **Report:** Stark, 2026-11-30: DONE. Door uses `loadHouseholdPersonInfos()` (counts) and `PERSON_SELECT` + `toPersonInfo` (adults, turned-off last); `dayInZone` uses `calendarDateInZone` + `formatCalendarDate`; `MICRO_USD_PER_CENT` imported; `rateLimited` reuses `pruneStamps`; docs and AGENTS.md wording fixed. Gauntlet green (tsc, eslint 0 errors, npm test 2753/2753, TZ=UTC 0 fail, build). Live recheck: 200 with allowed keys on both routes, 401 wrong key, 404 owner copy, status adults/kids 2/3 equal accounts active adults/kids.

### C3: Captain pass 2 fix (household order not restated)
- **Status:** DONE
- **Boundaries:** may touch: `src/lib/ownerSupport/door.ts`, `answers.ts`, `answers.test.ts`, this mission file's C3 Report line. Must not touch anything else.
- **Fix:** active adults come from `loadHouseholdPersonInfos()` (already in household order) filtered by `MANAGER_ROLES`; one extra query for turned-off adults only (`deactivatedAt: { not: null }`, `orderBy: { createdAt: "asc" }`, `PERSON_SELECT`, `toPersonInfo`); the active-then-off join is a pure helper in `answers.ts` with a test (Vision pass 2 NOTE).
- **Verification:** full Gauntlet green; short live recheck (200 keys, active counts equal).
- **Report:** Stark, 2026-11-30: DONE. Active adults come from `loadHouseholdPersonInfos()` filtered by `MANAGER_ROLES`; one query for turned-off adults only (`createdAt` asc); join is `activeThenTurnedOff` in answers.ts with an order test. Gauntlet green with real exit codes (tsc 0, eslint 0, npm test 2754/2754, TZ=UTC 0 fail, build 0). Live: 200 same keys on both routes, 401 wrong key, status adults/kids 2/3 equal accounts active 2/3.

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | PASS | none | kids in /accounts are active only (intended, matches /status); per-person last sign-in can be null (known) |
| 1 | Captain | BLOCKED | personInfo second definition; household people filter re-written; own day formatting instead of householdDate.ts; runbook settings table not updated (family-copies.md rule) vs contract's "don't touch the runbook"; feedback.md "only" sentence now false | MICRO_USD_PER_CENT, relatives-only sentence, familyOrder ordering, AGENTS.md "five-directory" wording |
| 2 | Vision | PASS | none | runbook row approval recorded below; turned-off-last order proven by reasoning only (C3 adds a test); 401s not rate limited (no DB work) |
| 2 | Captain | BLOCKED | /accounts restates the household orderBy (HOUSEHOLD_ORDER_BY is not exported; rule: never a second orderBy) | runbook step 13 row count now off by one when the key is skipped (outside the approved one row: passed to the parent chat); VERCEL_* vars need no runbook row (a clause could be added to family-copies.md with Bryce's yes) |
| 3 | Captain | PASS | none | runbook step 13 count wording (passed to the parent chat); proposed `VERCEL_*` clause for family-copies.md (needs Bryce) |
| 3 | Vision | PASS | none | turned-off adults ordered by createdAt (as contracted); unknown role reads as kid via shared `toRole` (pre-existing) |

## Handoff log

- 2026-11-30: mission opened on branch `claude/owner-console-pra-door-9ec91d` from main 3819692. C1 written and dispatched to Stark.
- 2026-11-30: C1 built (dc69b44). Vision PASS, Captain BLOCKED (5). Merged origin/main (plan PR 177 landed). C2 dispatched; runbook row question sent to the parent chat.
- 2026-11-30: parent chat answered (a): add the one OWNER_SUPPORT_KEY row to section 2 of docs/new-family-copy.md; the earlier "don't touch the runbook" limit was the parent chat's, not Bryce's, and the house rule wins. Added in 62a6dba ("Fresh for every copy" table). Gate pass 2: Vision PASS, Captain one BLOCKER. C3 dispatched.

- 2026-11-30: gate pass 3 all PASS at c33dc43. Merged origin/main (Quick Lists L1): test glob conflict in package.json and AGENTS.md resolved keeping both `lists` and `ownerSupport`; Fury also added `ownerSupport` to the two timezone legs in `.github/workflows/ci.yml`, which keep their own copy of the list and would otherwise have skipped these tests in CI. After `npx prisma generate`: tsc 0, eslint 0 errors, npm test 2800/2800, TZ=UTC 2790 pass 10 skipped 0 fail, build 0. Numbered 107.

## Delivery

- **Shipped:** PR #179 merged as 63bff23 (GitHub auto-merge after the Gauntlet passed, on Bryce's "Check and merge"). Vercel production deployment `dpl_84gLBx9ap85umuTfABHaw7k1oubs` for 63bff23 is READY. Live check on Bryce's copy (owner copy): `GET /api/owner/v1/status` with no key and `/accounts` with a made-up key both answer 404, as designed.
- **Shipped check:** `git log origin/main..HEAD` on the PR branch after the merge: empty.
- **Deliberate leftovers:**
  - One adult's `lastSignInDay` can be null: `LoginAttempt` rows are pruned after 24 hours on any successful sign-in. A durable column belongs in PR B or C.
  - The rate limit is in memory, 30 a minute per server instance; wrong-key 401s are not counted (they do no database work). A durable limit can use PR C's `OwnerSupportLog`.
  - `docs/new-family-copy.md` step 13's row count ("one fewer if you left out `AI_ALLOWANCE_CENTS`") is now one short when `OWNER_SUPPORT_KEY` is skipped. Passed to the parent chat for the rehearsal chat, which owns that file.
  - Captain's proposed clause for `docs/structure/family-copies.md` ("Variables Vercel sets itself (`VERCEL_*`) are not settings and need no row") needs Bryce's yes.
  - Unknown role strings read as kid through the shared `toRole` (pre-existing, Vision note).
