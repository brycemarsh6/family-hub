# Mission 111: Habits filter remembers (Who's viewing, Build 1)

**Project:** family-hub (Marshee)
**Status:** AT-THE-GATES
**Started:** 2026-12-01 · **Updated:** 2026-12-01
**Plan:** `.avengers/plans/tablet-whos-viewing-v1.md`, "Build 1: Habits filter remembers"
**Branch:** `claude/habits-filter-memory-9427c9`, reset to `origin/main` 6f202aa2 (PR 189, the plan)

## Brief

- **Goal:** On Habits & Chores the Filter sheet's People ticks are remembered
  per login, per device, the way the Calendar filter is (mission 78). Bryce
  hides Eleanor and Lucy on the wall tablet once and they stay hidden.
- **Done means:** on the Tablet login (and a phone login), hide two people in
  the Filter sheet, leave Habits & Chores, come back or reload: they are still
  hidden, the Filter badge still counts the People group. Seen in the browser
  preview at an iPad landscape size on the dev database. Gauntlet green, PR
  merged, production deploy READY.
- **Out of scope:** "Time of day" and "Together only" (they still reset each
  visit; Bryce approved, plan call 3). The viewer ("who's viewing") in the key
  (Build 5). Any database column. The Report page's own filters.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev runs on the Neon `dev` branch only (`ep-hidden-pine-a6ajzk11-pooler`,
  checked 2026-12-01). Never `npm run db:seed` or `db:reset`. No clean script
  for `User`. No migrations in this mission.
- The dev branch holds real family data: private.
- Stage by explicit path, never `git add -A` / `git add .`; `git show --stat HEAD` after each commit.
- `npm test` pins Denver; UTC is proven only by the direct command below.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`
- CI: the Gauntlet check on the PR

## Assembled

- Stark + Vision (always).
- Strange: the Filter sheet's People chips and the bar's Filter badge are what
  Bryce sees change.
- Captain: out. One new store module plus its doc, under 300 lines; Vision
  carries the small structure checks (file length, the STRUCTURE.md pointer,
  the test glob).
- Banner: out. Fury read the code inline (below).

## What exists today (Fury, 2026-12-01)

- `src/components/HabitsDayView.tsx:63`: `hiddenPeople` is plain `useState<string[]>([])`;
  line 73 `stillHiddenPeople(hiddenPeople, people)` drops ids not on the page;
  line 151 the sheet's `onTogglePerson` toggles the raw list.
- `src/lib/habitsReportScope.ts:172` `stillHiddenPeople` (tested in
  `habitsReportScope.test.ts:182`).
- `src/app/(app)/habits/page.tsx` passes `viewerId={user.userId}` (the Tablet
  login's own id on the tablet; it always shows the Whole family page). The
  Calendar page passes `user.userId` the same way, so both stores key on the
  login id.
- `src/lib/calendarFilterStore.ts`: key `marshee:calendar-filter:<viewerId ?? "device">`,
  one-slot raw-string cache, same-tab change event, `useSyncExternalStore` with
  an empty server snapshot. It has no try/catch; this store adds one.
- The Mine page has no People group (`people` is `[]`), so the stored list
  hides nothing there and is left untouched.

## Contracts

### C1 - The habits filter store and its wiring
- **Status:** DONE (Stark, 2026-12-01). New store 79 lines, test 39, doc 39;
  `HabitsDayView.tsx` 157 to 159; STRUCTURE.md one pointer line. Stark's
  Gauntlet: tsc 0, eslint 0 errors (1 old warning in `WeeklyPlanSession.tsx`),
  Denver 2927 to 2933 pass, UTC 2917 to 2923 pass plus 10 skipped, build exit 0.
  Fury read the store and doc: no dashes, key built only in `habitsFilterKey`.
- **Objective:** The Habits People filter reads from and writes to browser
  storage per login per device, through one key function.
- **Boundaries:**
  - may touch: new `src/lib/habitsFilterStore.ts`, new `src/lib/habitsFilterStore.test.ts`, new `docs/structure/habits-filter.md`
  - may touch: `src/components/HabitsDayView.tsx` (the hidden-people state and the sheet's toggle only), `STRUCTURE.md` (one pointer line beside the Calendar filter entry; it is a constitution, over the code cap by design, and docs/structure pointers are its sanctioned pattern)
  - must not touch: `src/lib/calendarFilterStore.ts`, `src/lib/calendarFilter.ts`, `src/lib/habitsReportScope.ts`, `src/components/HabitFilterSheet.tsx`, `package.json`, `prisma/`, anything else
- **Design (Fury's, structure):**
  - `habitsFilterKey(viewerId: string | null): string` returns
    `marshee:habits-filter:<viewerId ?? "device">`. The ONLY place the key is
    built (Build 5 adds the viewing person here).
  - Stored value: JSON `{"hiddenPeople": string[]}`; nothing hidden removes the key.
  - `parseStoredHiddenPeople(raw: string | null): string[]`: null, bad JSON,
    not an object, `hiddenPeople` missing / not an array / any non-string entry
    all give `[]`. Duplicates dropped.
  - No new toggle helper: `calendarFilter.ts` already exports a
    `toggleHiddenPerson` (for the Calendar filter shape), and a second
    function of that name would be confusing. `HabitsDayView` keeps its
    existing inline toggle, applied to the STORED list, so an id not on
    today's page is never dropped.
  - Every `localStorage` read and write in try/catch: a throwing read gives
    `[]`, a throwing write changes nothing and never breaks the tap.
  - getSnapshot returns the same array while the raw string is unchanged; the
    cache is per key (a Map), so Build 5's several keys need no rework.
  - Same-tab change event `marshee:habits-filter-changed`; server snapshot `[]`.
  - Hook: `useHabitsHiddenPeople(viewerId: string | null): [string[], (next: string[]) => void]`.
  - `HabitsDayView`: replace the `useState` with the hook (passing `viewerId`);
    keep `stillHiddenPeople` for what is shown and counted; the toggle writes
    the stored list with that one id added or removed.
  - Doc `docs/structure/habits-filter.md` (short, beside `calendar-filter.md`):
    what is stored, where, the key function rule, the live rule, what is NOT
    remembered. STRUCTURE.md: one line beside "The Calendar filter".
  - Tests in `src/lib/habitsFilterStore.test.ts` (already covered by the
    `src/lib/*.test.ts` glob): key for an id and for null; parse of good,
    null, bad JSON, wrong shapes, mixed entries, duplicates.
- **Preflight (2026-12-01):** one hard failure, accepted: STRUCTURE.md is
  "over the 650 hard cap". That cap is for code files; STRUCTURE.md is the
  constitution and has been 1000+ lines with docs/structure pointers for
  many missions (mission 78 met the same line). No other failures.
- **Verification:** the full Gauntlet above, all green; `wc -l` of every touched file.
- **Evidence required:** the diff; test counts before and after in both zones; tsc, lint and build output tails.
- **Done criteria:** Fury re-runs the Gauntlet; `grep -rn "marshee:habits-filter" src` shows the key string only inside `habitsFilterKey`; the browser check in Done means.

## Gate log

(none yet)

## Delivery

(not yet)
