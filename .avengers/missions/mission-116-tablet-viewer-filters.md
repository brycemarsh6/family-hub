# Mission 116: Filters remembered per viewer (Who's viewing, Build 5)

**Project:** family-hub (Marshee)
**Status:** DELIVERED
**Started:** 2026-12-03 · **Updated:** 2026-12-03
**Plan:** `.avengers/plans/tablet-whos-viewing-v1.md` ("Build 5", and "Calls Fury made" items 1 and 3)
**Follows:** `.avengers/missions/mission-114-tablet-faces.md` (the lens), `mission-115-tablet-faces-wording.md`
**Branch:** `claude/tablet-viewer-filters-917618`, from `origin/main` 3f632779

## Brief

- **Goal:** on the Tablet login, the Calendar filter and the Habits & Chores
  People filter are remembered separately for each face ("who's viewing").
  Everyone keeps exactly the filter it has today. A face with nothing saved
  starts as "just that person"; widening it is remembered for that face.
- **Done means:**
  - Everyone's storage keys are unchanged (`marshee:calendar-filter:<loginId>`,
    `marshee:habits-filter:<loginId>`), proved by a test, so the tablet's
    current filters are kept. Phones and every other login behave as today
    (no face, so always the Everyone key).
  - Under a face, the key adds the face (`...:<loginId>:viewing:<personId>`).
    Nothing saved there means "just that person": every other person on the
    page is hidden. A change under a face is always written, even "nothing
    hidden", so a face widened to everyone stays widened.
  - Only the People filter is remembered on Habits; "Time of day" and
    "Together only" still reset. The Calendar keeps remembering its
    calendars too, per key, exactly as today.
  - The calendar store's one-slot cache is one slot per key.
  - Every Calendar filter rule stays in `src/lib/calendarFilter.ts`.
  - In the preview at iPad landscape, signed in as the Tablet: Everyone keeps
    its filter; a face shows only that person on Calendar and Habits;
    widening, leaving and coming back keeps the widened filter for that
    face; Everyone's filter is unchanged.
  - Gauntlet green in both time zones.
- **Out of scope:** narrowing the dashboard Calendar tile or To-do to a face
  (Build 6 for To-do; the tile ignores the filter by Bryce's call); habit
  days on the Calendar under a face (the Calendar page still reads as the
  Tablet); any new words or controls.

## Danger register

From AGENTS.md, absolute for every agent:
- Never `npm run db:seed` / `npm run db:reset`. No clean or reset script for `User`.
- No migrations in this mission (browser storage only). None expected.
- The dev branch holds real family data: private.
- Never `git add -A` / `git add .`; stage by explicit path; `git show --stat HEAD` after.
- Direct pushes to `main` are blocked; branch, PR, Gauntlet, merge.
- Secrets never in git, chat or code.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .` (0 errors)
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`

## Assembled

- Stark + Vision (always).
- Strange: the filters change what a person sees on two pages (short pass,
  Calendar and Habits on the Tablet at iPad landscape).
- Captain: out. One new test file in an existing folder (glob already covers
  `src/lib/*.test.ts`), small diff; Vision carries file length and
  dependency direction.
- Banner: out. Fury read the five files inline.

## Calls Fury made (structure; no content or design call needed)

1. **The face comes from `useTabletViewing()?.viewingId`** (the provider's
   value, already checked by the server against active faces). It is called
   in the two components (`CalendarViews.tsx`, `HabitsDayView.tsx`) and
   passed down, because `src/lib` must never import `components/`.
2. **"Nothing saved" is `null`, not an empty list,** only under a face. The
   Everyone key keeps today's behaviour (nothing hidden removes the key).
3. **The one "just that person" rule** is `lensStartingHidden` in
   `src/lib/tabletLens.ts` (the lens owner, pure). The Calendar's starting
   filter is built from it in `calendarFilter.ts`; Habits uses it directly.
   No second copy.
4. **Server render under a face is "nothing saved"** (so the first paint is
   "just that person", not the whole family then a jump).
5. **Literal rule for an edge:** a face whose person has no column on the
   page (for example no habits) starts with everyone else hidden, so the
   page is empty with the Filter circle showing the count. That is what
   "just that person" says; Bryce can ask for a different default.

## Contracts

### C1: per-viewer keys, the starting rule, the wiring and tests
- **Status:** DONE
- **Objective:** both filter stores key by login plus face, a face with
  nothing saved starts as just that person, and the two pages pass the face in.
- **Boundaries:**
  - may touch: `src/lib/calendarFilterStore.ts`, `src/lib/habitsFilterStore.ts`,
    `src/lib/calendarFilter.ts`, `src/lib/tabletLens.ts`,
    `src/lib/useCalendarFilterView.ts`, `src/components/CalendarViews.tsx`
    (only the `useCalendarFilterView` call and one `useTabletViewing` read),
    `src/components/HabitsDayView.tsx`, tests:
    `src/lib/calendarFilterStore.test.ts` (new), `src/lib/habitsFilterStore.test.ts`,
    `src/lib/calendarFilter.test.ts`, `src/lib/tabletLens.test.ts`; docs:
    `docs/structure/calendar-filter.md`, `docs/structure/habits-filter.md`.
  - must not touch: `src/components/TabletViewingProvider.tsx`,
    `src/lib/tabletLensRead.ts`, any server action, `prisma/`, `package.json`,
    `CLAUDE.md`, `STRUCTURE.md`, `DESIGN.md`, `HabitFilterSheet.tsx`,
    `CalendarFilterSheet.tsx`, `habitsReportScope.ts`.
- **What to build:**
  1. `tabletLens.ts`: `lensStartingHidden(personIds: readonly string[], viewingId: string): string[]`
     = every id but `viewingId`, order kept, no duplicates. Doc comment cites plan call 1.
  2. `calendarFilter.ts`: `startingCalendarFilter(personIds, viewingId: string | null): CalendarFilter`
     = `EMPTY_CALENDAR_FILTER` when null, else `{ hiddenPeople: lensStartingHidden(...), hiddenCalendars: [] }`.
  3. `calendarFilterStore.ts`: export `calendarFilterKey(viewerId, viewingId)`
     (viewingId null: today's exact string; else `marshee:calendar-filter:<viewerId ?? "device">:viewing:<viewingId>`),
     the ONLY place the key is built. Export pure `readStoredCalendarFilter(raw, viewingId): CalendarFilter | null`
     (null only when `viewingId` is set and `raw` is null; else `parseStoredFilter(raw)`)
     and `calendarFilterToStore(filter, viewingId): string | null` (null means remove: only when
     `viewingId` is null and the filter is empty; else the JSON). Cache becomes a
     `Map` keyed by storage key, as in `habitsFilterStore.ts`. Wrap every storage
     call in try/catch like the habits store. `useCalendarFilter(viewerId, viewingId)`
     returns `[CalendarFilter | null, set]`; server snapshot: `null` under a face,
     `EMPTY_CALENDAR_FILTER` otherwise (both stable references).
  4. `habitsFilterStore.ts`: same shape. `habitsFilterKey(viewerId, viewingId)`
     (viewingId null: today's exact string; else `marshee:habits-filter:<viewerId ?? "device">:viewing:<viewingId>`),
     `readStoredHiddenPeople(raw, viewingId): string[] | null`, `hiddenPeopleToStore(hidden, viewingId): string | null`,
     `useHabitsHiddenPeople(viewerId, viewingId)` returns `[string[] | null, set]`, server snapshot as above.
     `parseStoredHiddenPeople` unchanged.
  5. `useCalendarFilterView.ts`: takes `viewingId`; `stored = saved ?? startingCalendarFilter(personIds, viewingId)`
     (memoised); every toggle, count and live filter reads `stored` as before.
  6. `CalendarViews.tsx`: `const viewingId = useTabletViewing()?.viewingId ?? null;` passed to the hook. Nothing else.
  7. `HabitsDayView.tsx`: read the face the same way; `useHabitsHiddenPeople(viewerId, viewingId)`;
     `saved ?? lensStartingHidden(people ids, viewingId)` when a face is set (else `[]`);
     the toggle starts from that effective list. Keep the "remembered" comment true.
  8. Docs: both rules files gain a short "Per face (Build 5)" section: keys, starting rule,
     "nothing hidden" is written under a face, Everyone unchanged.
- **Verification:** the Gauntlet; `grep -rn "calendar-filter:\|habits-filter:" src` shows the key
  strings only in the two key builders (and tests); `wc -l` on every touched file.
- **Evidence required:** command outputs (tsc, eslint, both test runs with counts, build);
  the grep; test names that prove: Everyone keys unchanged; face keys differ per face and from
  Everyone; nothing saved under a face is null and under Everyone is empty; "nothing hidden" under
  a face is written, under Everyone removed; malformed under a face is the empty filter;
  `lensStartingHidden` keeps only the viewer shown and handles a viewer not in the list;
  `startingCalendarFilter(…, null)` is empty.
- **Done criteria:** Fury and Vision re-run the Gauntlet green; the two Everyone key strings are
  byte-identical to today's; no calendar predicate outside `calendarFilter.ts`.
- **Report:** Stark DONE. tsc 0; eslint 0 errors (1 old warning, WeeklyPlanSession.tsx); Denver 3021 pass; UTC 3011 pass + 10 skipped; build 0. Key strings only in the two key builders and tests. 12 files changed + 1 new test file. Ran `npm ci` and `npx prisma generate` locally (no lockfile change, no db). Fury read the diff: matches the contract.

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | PASS | 0 | Re-ran the Gauntlet green (tsc 0; eslint 0 errors, 1 old warning; Denver 3021 pass; UTC 3011 pass + 10 skipped; build 0). Boundaries clean. Everyone keys byte-identical to origin/main. Six scratch mutations each turned a test red. Notes: the mission file rides in C1's commit (Fury's record); a face's first tap freezes the people list, so someone added later shows under that face; the `saved ?? starting` wiring in the two components has no unit test (pure helpers do); STRUCTURE.md's CalendarViews count was stale (Fury fixed it: 533); habitsFilterStore.ts line 4 runs long; the optimistic face switches the filter before the refresh (harmless). |
| 1 | Strange | PASS | 0 | Judged from the code only: no agent can sign in as the Tablet (real password). Filter circle count, "Filtered" state and "Filter · 1" tell the truth under a face; no first-paint jump for a fresh face (server snapshot is null). Notes: a full reload on a widened face paints narrow, then wide (same kind of jump Everyone already has; a cookie would cure it, later); Calendar counts people hidden while Habits counts 1 group, side by side every day; plan call 5 cannot happen today (every face has a Habits column), and if it ever did the old "No one to show yet." line would be untrue (older than this mission); a person added later shows under a face that saved a filter; Calendar habit days still follow the Tablet's own tick (out of scope). |

Budget: 3 passes per gate, then stop and surface.

## Handoff log

- 2026-12-03: mission written, C1 contracted. Next: dispatch Stark on C1.
- 2026-12-03: C1 DONE (Stark), committed. Next: Vision and Strange pass 1 (run side by side; neither edits).
- 2026-12-03: Vision PASS, Strange PASS (pass 1 each). Fury refreshed STRUCTURE.md's CalendarViews count. Preview at iPad landscape as the Tablet not possible (agents never use the Tablet's real password, same as Build 4): the tablet check goes to Bryce in `.avengers/status.md`. Next: push, PR, Gauntlet, merge.
- 2026-12-04: PR 201 merged (auto-merge on green, at the planning chat's request, per the standing merge rule). Production deploy building; Delivery written on `claude/mission-116-delivery`.
- 2026-12-04: production deploy for 09c1933c READY (Vercel). Delivery PR 202 set to auto-merge.

## Delivery

- **Shipped:** PR 201 (https://github.com/brycemarsh6/family-hub/pull/201),
  merged 2026-12-04 02:20 UTC as merge commit 09c1933c. Gauntlet check
  passed (3m16s). Production deploy `dpl_6Zog7v1fPkUASZgtBoY8uTB5EkB6`
  (commit 09c1933c) is READY.
- **Gates:** Vision PASS (pass 1), Strange PASS (pass 1, from code). Captain
  not assembled.
- **Shipped check:** `git log origin/main..HEAD` on the mission branch was
  empty after the merge; this Delivery record ships in its own small PR.
- **Bryce's tablet test:** at the top of `.avengers/status.md`, "Filters per
  face (Who's viewing build 5, mission 116)". Not run by an agent: the
  Tablet login's password is real, so the iPad-landscape preview check in
  the Brief could not be done here.
- **Deliberate leftovers (gate notes, none blocking):**
  1. A full reload on a widened face paints "just that person", then the
     saved filter (Everyone has the same kind of jump since missions 78 and
     111). A cookie the server can read would cure it; a later structure call.
  2. Calendar's chip counts people hidden while Habits counts one group
     ("Filter · 1"); both true, now side by side every day.
  3. Once a face saves a filter, a person added later shows under that face
     (same as Everyone).
  4. Calendar habit days under a face still follow the Tablet's own tick
     (out of scope; the Calendar page reads as the Tablet).
  5. The old "No one to show yet." line in `HabitFamilyView.tsx` and
     `HabitFamilyWide.tsx` would be untrue if every column were filtered out
     (cannot happen today: every face has a column).
  6. The `saved ?? starting` wiring in the two components has no unit test
     (the pure helpers do).
