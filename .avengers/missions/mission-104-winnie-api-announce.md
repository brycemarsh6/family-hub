# Mission 104: Winnie hears about new API endpoints

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR #169 merged `81a5414`, production READY)
**Started:** 2026-11-30 · **Updated:** 2026-11-30
**Branch:** `claude/winnie-api-notifications-8e0d89` (worktree, cut from main 0d9c44e)

## Brief

- **Goal:** Marshee notices by itself when the Assistant API
  (`/api/assistant/v1`) gains or loses endpoints and sends Winnie one
  `api.updated` event naming each one, so she re-reads `openapi.json`.
  The first run announces the 7 Rewards endpoints from W1 (PR #131) and
  W2 (PR #139).
- **Done means:** a daily cron route, gated by `CRON_SECRET` first, compares
  today's endpoint list with the last one announced and sends one event
  only when they differ; a second run with no change sends nothing; the
  first production run names exactly the 7 Rewards endpoints; the pure
  "which endpoints are new" helper is tested; the gauntlet passes in both
  timezones; Vision and Captain PASS; merged; production READY;
  `git log origin/main..HEAD` empty; Bryce's phone test line in
  `.avengers/status.md`; CLAUDE.md's Winnie notifications paragraph and
  STRUCTURE.md's Winnie section name the new route.
- **Out of scope:** a Settings button (Bryce: automatic only); announcing
  a field change on an existing endpoint (see F4); any change to the
  Assistant API itself; Winnie's side (Bryce set it up once); a second
  sender (STRUCTURE.md: `winnieNotify.ts` stays the only one).

## Bryce's decisions (do not re-ask)

- Automatic, no Settings button. The message names each new endpoint.
- Winnie is set up on her side: `api.updated` means "re-read
  `/api/assistant/v1/openapi.json`".
- Hill is not used: this chat is not in bypass mode, and Hill never decides
  the wording.

## Fury's structure calls (Bryce asked Fury to recommend these)

- **F1. The fingerprint is the endpoint list itself.** Each registry row in
  `operations` (`src/lib/assistant/openapi.ts`) becomes the text
  `METHOD /path`, in registry order, duplicates dropped. That list is
  stored and compared as a set (order ignored), so no separate hash column:
  the two sets are equal or they aren't, and the stored list is what names
  the difference.
- **F2. A new cron path, `/api/cron/api-announce`, daily at `0 18 * * *`**
  (18:00 UTC = 11 AM Denver in winter, noon in summer; Hobby runs it
  somewhere in that hour). Why not ride an existing one:
  `calendar-pull` fires at about 3 AM Denver and Winnie drops anything
  before 9 AM without queueing it, so the announcement would be lost;
  `briefing` has its own 9 o'clock gate and per-adult loop, and sharing it
  would let one job's failure skip the other. Hobby allows up to 100 crons
  per project (mission 60), so a fourth costs nothing. The route checks
  `CRON_SECRET` first, then `isOwnerCopy()` (Winnie is owner-only), and
  gets its own exact `PUBLIC_ROUTES` entry in `src/proxy.ts`
  (STRUCTURE.md: `/api/cron/` is never a public prefix).
- **F3. First run (no row yet):** the "last announced" list is a frozen
  copy of the 67 endpoints that existed just before W1 (main at `1f079c5`,
  the parent of PR #131's merge `b4a7a72`), kept in code. Fury checked it:
  today's list minus that list is exactly the 7 Rewards endpoints, nothing
  removed. So the first run names those 7 and nothing else, and the frozen
  list is never used again once a row exists.
- **F4. What counts as a change:** an endpoint added or removed. A new
  field on an existing endpoint (W2's `stars` on `POST /habits` and
  `PATCH /habits/{id}`) is not detected. The first run still covers it,
  because the event tells Winnie to re-read the whole `openapi.json`, which
  includes the `stars` field. Detecting field changes would mean hashing
  each endpoint's schema, which a zod upgrade could change everywhere at
  once and flood her with false "changed" lines.
- **F5. Removed endpoints are mentioned**, on their own line, so Winnie
  stops calling something that now answers 404. An event with only
  removals is still sent.
- **F6. Never twice, and a failed send tries again tomorrow.** One small new
  table `WinnieApiAnnouncement` (additive migration): `id`, `followsId`
  (unique: the id of the announcement it follows, or `first-run`),
  `endpoints` (the sorted list as newline-separated text, like recipe
  ingredients, in registry order; the schema avoids `Json` and
  `String[]`), `eventId`,
  `status` (`sending` or `accepted`), `createdAt`. The route claims before
  it sends by inserting a row that follows the latest one; a second run at
  the same time hits the unique `followsId` and stops. If Winnie accepts,
  the row becomes `accepted`. If the send fails or Winnie isn't configured,
  the claim is deleted, so tomorrow's run tries again with the same list.
  A row stuck at `sending` (the function died mid-send) counts as sent,
  like the briefing's guard.

## Wording (decided by Bryce 2026-11-30, "Yes, use your picks")

Mock: https://claude.ai/artifact/KovTCukFRELGC9JDyqh52v (source
`.avengers/plans/mock-104-winnie-api-announce.html`). Bryce chose option A
for all three questions:

- **W1. One per line, instruction first.** Event `type` is `api.updated`.
- **W2. Every endpoint listed, no limit.**
- **W3. Removed endpoints on their own block; a different title when the
  only change is removals.**

Exact words (lines joined with `\n`, no trailing newline):

- Title: `Marshee has new things you can do` when at least one endpoint is
  new; `Some Marshee calls were removed` when the only change is removals.
- First line: `Re-read /api/assistant/v1/openapi.json before you use these.`
  when something is new; `Re-read /api/assistant/v1/openapi.json.` when
  only removals.
- If new: `New (N):` then one `METHOD /path` per line.
- If removed: `No longer available (N), stop using it:` when N is 1,
  `No longer available (N), stop using them:` when N is more than 1
  (Fury's grammar fill for the plural; the mock showed only N = 1), then
  one `METHOD /path` per line.
- Order: new endpoints in today's registry order (the order of
  `operations`, which matches the mock's first message exactly); removed
  endpoints in the order of the stored list they came from. Comparison
  ignores order, so reordering the registry never sends anything.

First message, exactly:

```
Marshee has new things you can do
---
Re-read /api/assistant/v1/openapi.json before you use these.
New (7):
GET /rewards
GET /rewards/history
GET /rewards/recent
POST /rewards
PATCH /rewards/{id}
DELETE /rewards/{id}
POST /rewards/adjustments
```

## Danger register

AGENTS.md in full. For this mission:
- `DATABASE_URL` host must be the dev branch `ep-hidden-pine-a6ajzk11-pooler`
  (Fury checked 2026-11-30, hostname only). Never print `.env` beyond it.
- Never `prisma migrate dev`, `db:seed` or `db:reset`. The migration is
  written by hand (or `prisma migrate diff --script`), its SQL shown to
  Bryce, then applied with `npx prisma migrate deploy`. Additive only.
- No agent ever sees the Assistant API token, `CRON_SECRET`,
  `WINNIE_WEBHOOK_URL` or `WINNIE_WEBHOOK_KEY`. The live test uses
  throwaway values in the dev server's process env only: a throwaway
  `CRON_SECRET`, `MARSHEE_OWNER_COPY=1`, and a webhook URL pointing at a
  local listener in the scratchpad with a throwaway key. Never a
  production URL.
- Live-test rows in `WinnieApiAnnouncement` (dev branch) are deleted by id
  at the end, with counts before and after.
- Stage by explicit path, then `git show --stat HEAD`. Untracked `.agents/`
  and `.codex/` stay out. No direct push to `main`. Stark never commits or
  pushes; Fury commits.
- CLAUDE.md is at its 250-line cap: the Winnie paragraph edit must not add
  lines (`wc -l CLAUDE.md` before committing).
- Mission numbers collide: 104 was free on origin/main at 0d9c44e; check
  again right before merging.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (count goes up)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`
- `grep -rn "@/app" src/lib/` prints nothing

## Assembled

- Stark + Vision (always).
- Captain: new files (a cron route, lib modules, a table), and STRUCTURE.md
  rules on cron routes, the one Winnie sender and `assistant/` imports.
- No Strange: nothing a person sees in the app changes.
- No Banner: Fury read the code inline (small, familiar).

## Contracts

Baseline source for C1: `scratchpad/baseline-registry-order.txt` (67 lines,
`npx tsx` over `operations` at commit `1f079c5`; Fury checked its sorted
set equals today's list minus the 7 Rewards endpoints, nothing removed).

### C1 - Pure helper, frozen baseline, tests

- **Objective:** pure code that turns the registry into an endpoint list,
  finds what was added and removed, and builds the event's title and body
  in Bryce's exact words (section "Wording").
- **Boundaries:** May touch: new `src/lib/assistant/apiAnnounce.ts`, new
  `src/lib/assistant/apiAnnounceBaseline.ts`, new
  `src/lib/assistant/apiAnnounce.test.ts`. Must not touch: everything else
  (`openapi.ts` and every `openapi*Paths.ts` included).
- **Shape.** `apiAnnounce.ts` (no `db`, env, clock or `server-only`; does
  not import `openapi.ts`, it takes the operations as an argument):
  `API_UPDATED_EVENT_TYPE = "api.updated"`;
  `endpointList(ops: readonly { method: string; path: string }[]): string[]`
  (`"METHOD /path"`, registry order, later duplicates dropped);
  `diffEndpoints(previous: readonly string[], current: readonly string[]): { added: string[]; removed: string[] }`
  (set comparison; `added` in `current` order, `removed` in `previous` order);
  `buildApiAnnouncement(diff): { title: string; body: string } | null`
  (`null` when both are empty; words exactly as "Wording").
  `apiAnnounceBaseline.ts`: `FIRST_RUN_BASELINE: readonly string[]`, the 67
  lines in file order, with a comment naming commit `1f079c5` (main just
  before PR #131) and saying it is read only while no announcement row
  exists.
- **Verification:** `apiAnnounce.test.ts` covers: registry order kept and
  duplicates dropped; added only; removed only (title and first line
  switch); both; no change gives `null`; reordering gives `null`; plural
  "them" versus singular "it"; a 12-endpoint list prints all 12;
  `diffEndpoints(FIRST_RUN_BASELINE, endpointList(operations))` gives
  exactly the 7 Rewards endpoints in the order shown under "Wording" and no
  removals; the built title and body equal the "First message, exactly"
  block character for character; every baseline line is unique.
  Then the full gauntlet, both timezones.
- **Evidence required:** the test file's case names, gauntlet output tails
  with counts (both timezones), `wc -l` of the three files.
- **Done:** gauntlet green; nothing outside the boundary changed
  (`git status --short`).

### C2 - Table, guard, cron route, wiring (no live test)

- **Objective:** the daily `CRON_SECRET`-gated route that claims, sends
  through `sendWinnieEvent`, and records the outcome; plus the migration
  file (not applied).
- **Boundaries:** May touch: `prisma/schema.prisma` (one new model at the
  end, next to `WinnieBriefingSent` style), new
  `prisma/migrations/20261130200000_winnie_api_announcement/migration.sql`,
  new `src/lib/apiAnnounceSent.ts`, new
  `src/app/api/cron/api-announce/route.ts`, `vercel.json` (one cron entry: path /api/cron/api-announce, schedule
  0 18 * * *),
  `src/proxy.ts` (one exact `PUBLIC_ROUTES` entry and the cron comment).
  Must not touch: `winnieNotify.ts`, `winnieEvents.ts`, `cronAuth.ts`,
  `copyConfig.ts`, the briefing and calendar-pull routes, everything in
  `src/lib/assistant/` except importing from it in the route.
- **Shape.**
  - Model `WinnieApiAnnouncement`: `id String @id @default(cuid())`,
    `followsId String @unique`, `endpoints String` (lines joined by `\n`),
    `eventId String`, `status String` (`sending` | `accepted`),
    `createdAt DateTime @default(now())`, with a `///` doc comment saying
    what it is and why `followsId` is unique.
  - Migration SQL: produced offline with `npx prisma migrate diff` from a
    temp copy of the old schema (`git show HEAD:prisma/schema.prisma`) to
    the new one with `--script`; CREATE TABLE plus its unique index only.
    **Never `prisma migrate dev`, never apply it, never `db push`.**
  - `src/lib/apiAnnounceSent.ts` (`server-only`, no auth, the only reader
    and writer of the table): `loadLastAnnouncement(): { id, endpoints: string[] } | null`
    (newest by `createdAt` then `id`); `claimAnnouncement(followsId, endpoints, eventId): string | null`
    (insert with status `sending`; `null` on a unique clash via
    `isUniqueViolationError`); `finishAnnouncement(id)` (status
    `accepted`); `releaseAnnouncement(id)` (`deleteMany` by id). It does its
    own `\n` join and split; it does not import `src/lib/assistant/`.
  - Route (GET, `dynamic = "force-dynamic"`, `maxDuration = 60`), modelled
    on `src/app/api/cron/briefing/route.ts`: `isAuthorized` first (401),
    then `isOwnerCopy()` (`{ sent: 0, skipped: "not-owner-copy" }`), then
    `current = endpointList(operations)`, `last = loadLastAnnouncement()`,
    `previous = last?.endpoints ?? FIRST_RUN_BASELINE`; no change gives
    `{ sent: 0, skipped: "no-change" }`; claim with
    `followsId = last?.id ?? "first-run"` (clash gives
    `{ sent: 0, skipped: "already-claimed" }`); build with
    `buildWinnieEvent` and send with `sendWinnieEvent`; accepted gives
    `finishAnnouncement` and `{ sent: 1, added, removed }` (counts); any
    other outcome or a thrown error gives `releaseAnnouncement` and
    `{ sent: 0, failed: reason }` so tomorrow retries. A failure to finish
    or release is caught and logged by eventId only (the row stays
    `sending` and counts as sent). Logs and answers carry counts, reasons
    and the eventId only, never the URL, key or secret.
- **Verification:** `npx prisma generate`, then the full gauntlet (both
  timezones, build). `grep -rn "fetch(" src/app/api/cron/api-announce src/lib/apiAnnounceSent.ts`
  prints nothing (the one sender stays `winnieNotify.ts`).
- **Evidence required:** the migration SQL in full, gauntlet tails with
  counts, `git diff --stat`, the `vercel.json` and `proxy.ts` hunks.
- **Done:** gauntlet green; boundaries held.

Preflight (Fury, 2026-11-30): `schema.prisma` over 650 is exempt
(STRUCTURE.md "Hard cap" names it); the REVIEW lines are settled by the
baseline check above and by the gates re-running the gauntlet.

### Fury between C2 and C3

Show Bryce the SQL, then `npx prisma migrate deploy` against the dev
branch (host checked first).

### C3 - Live test on the dev branch

- **Objective:** prove the route end to end with throwaway values.
- **Boundaries:** May touch: scratchpad files only, and rows of
  `WinnieApiAnnouncement` on the dev branch it creates (deleted by id).
  Must not touch: any repo file.
- **Setup.** A local listener script in the scratchpad (node `http` on
  port 3199) that records each POST body and answers 200. Start
  `next dev --port 3141` with process env only: `CRON_SECRET=<throwaway>`,
  `MARSHEE_OWNER_COPY=1`, `WINNIE_WEBHOOK_URL=http://127.0.0.1:3199/hook`,
  `WINNIE_WEBHOOK_KEY=<throwaway>`. Count rows before.
- **Checks:** (1) no `Authorization` gives 401 and no row; (2) the right
  bearer gives `{ sent: 1, added: 7, removed: 0 }`, the listener got one
  event with `type` `api.updated` and title and body equal to "First
  message, exactly"; one row, `accepted`, `followsId` `first-run`; (3) a
  second call gives `skipped: "no-change"` and the listener got nothing
  new; (4) delete the row by id, restart with the webhook env unset, call:
  `failed: "not-configured"`, zero rows left; (5) listener answering 400:
  `failed: "rejected"`, zero rows left. Stop both servers; rows before and
  after equal.
- **Evidence required:** each call's status and JSON, the listener's
  recorded body for check 2, row counts before and after, the ids deleted.

## Progress

- C1 committed `bb28df8` (13 tests; gauntlet green both timezones).
- C2 committed `2571749`; migration applied to the dev branch by Fury
  2026-11-30 (`prisma migrate deploy`, only this one pending; host checked).
- C3 live test (dev branch, throwaway env, local listener), all 5 checks
  passed: no auth 401 and no row; first call `{ sent: 1, added: 7,
  removed: 0 }` with title and body equal to "First message, exactly";
  second call `no-change`; webhook unset `not-configured` and no row;
  listener 400 `rejected` and no row. Rows before 0, after 0 (created row
  deleted by id). No repo file touched.
- Gates:
  - **Captain: PASS** (pass 1). NOTEs: STRUCTURE.md public-route, cronAuth
    and Winnie caller lists were stale (fixed by Fury with Captain's text,
    plus a new "Winnie's API announcements (mission-104)" entry);
    STRUCTURE.md is at 1,261 lines, 3 under the 1,264 housekeeping trigger;
    `OPENAPI_PATH` is the third hard-coded `/api/assistant/v1` base (later:
    one `ASSISTANT_API_BASE`); `ApiAnnouncementStatus` could be unexported.
  - **Vision pass 1: PASS** (gauntlet re-run: npm test 2702/2702, TZ=UTC
    2692 pass 10 skipped 0 fail, build lists the route). NOTE acted on: two
    tests compared the frozen baseline with the live registry, so the next
    PR adding any endpoint would turn CI red. Fury changed them: nothing
    removed and the 7 Rewards endpoints present in order; the first-message
    words test builds from a fixed list. Positive control: a fake extra
    endpoint gives 8 added, 0 removed, tests still green. Other NOTEs kept
    as accepted trade-offs of F6: a failed release leaves "sending" and that
    change is never announced; a send that reached Winnie but timed out
    three times repeats the next day with a new eventId; a thrown
    `buildWinnieEvent` would be labelled "unreachable"; removing an endpoint
    later needs the "removed: []" test edited.
  - **Vision pass 2: BLOCKER** on a false sentence in `.avengers/status.md`
    (no-change runs write no log line). Fixed with Vision's wording.
  - **Vision pass 3: PASS.** NOTE: a 401 also leaves no log line; Vercel's
    cron and Run button always send the secret.

## Delivery

- **PR #169** merged 2026-11-30 20:06 UTC as `81a5414` (merge-when-green
  after the Gauntlet passed; main merged in twice before it, no conflicts).
- **Production:** deployment `dpl_6MFXg19482WNXsWRq2dRa8xEHYqN` for
  `81a5414` is READY; its build log shows `Applying migration
  20261130200000_winnie_api_announcement`. The next production deploy
  (`1f8054e`, PR #168) is READY and includes it. `git log
  origin/main..HEAD` was empty on the mission branch after the merge.
- **Not ours:** the production deploy for PR #171 (`99aa57b`, mission 105,
  whose PR title says "Mission 104") failed with Prisma P1002, a migration
  advisory lock timeout, because it built at the same moment as PR #168.
  Nothing in mission 104 is involved; reported to Bryce.
- **First real run:** 2026-12-01, 18:00 to 18:59 UTC (11 AM to noon
  Denver). Bryce's check is in `.avengers/status.md`.
- **Deliberate leftovers (NOTEs):** one `ASSISTANT_API_BASE` for the three
  hard-coded `/api/assistant/v1` strings (Captain); `ApiAnnouncementStatus`
  could be unexported (Captain); skipped runs and 401s write no log line
  (Vision); removing an endpoint later needs the test's "removed: []"
  check edited (Vision); STRUCTURE.md is 3 lines under its housekeeping
  trigger (Captain).
