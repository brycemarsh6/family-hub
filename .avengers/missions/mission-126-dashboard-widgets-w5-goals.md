# Mission 126: Dashboard widgets v2, step W5 (Goals widgets)

**Project:** family-hub (Marshee)
**Status:** DELIVERING (all gates PASS 2026-12-06: Vision 2, Strange 2, Captain 2)
**Started:** 2026-12-06 · **Updated:** 2026-12-06
**Branch:** `claude/w5-goals-widgets-71d1af` (from `origin/main` at `5dc087bb`)
**Plan:** `.avengers/plans/dashboard-widgets-v2.md`, step W5

## Brief

- **Goal:** Goals gets the sizes the plan names: Small = one goal's
  progress ring, Medium = this week (today's tile), Large = the goals list
  with bars. Reuses `loadGoalsTile`, `GoalsTile` and `ProgressBar`.
- **Done means:** in Customize a person can add Goals at each size; each
  saves and survives a reload; each draws at 375, 390, 820 and 1180 in
  light and dark; saved layouts open unchanged; the Gauntlet passes (both
  timezones); gates pass; PR merged; production deploy READY; phone and
  iPad check in `.avengers/status.md`.
- **Out of scope:** new goal fields or migrations; Lists widgets; the
  habits carry-overs from mission 108; W4 follow-ups.

## Danger register

From AGENTS.md, absolute for every agent:
- Never `npm run db:seed` / `db:reset`; scoped `db:seed-*` / `db:clean-*` only.
- Never a clean/reset script for `User`. Dev branch holds real family data: private.
- No migration (layout is JSON text).
- Never `git add -A` / `git add .`; stage by path; `git show --stat HEAD` after.
- No direct push to `main`; branch, PR, Gauntlet green, merge.
- Secrets never in git, chat or code.
- Hill only in bypass permissions mode; otherwise ask Bryce.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npx next build`

## Assembled

- Stark + Vision (always). Strange (new visible UI). Captain (new tile
  files, registry change). No Banner: the Goals code is small and Fury read
  it inline (`goalsRead.ts` `loadGoalsTile`/`goalsTileFor`, `GoalsTile.tsx`,
  `GoalCard.tsx`, `ProgressBar.tsx`, `HabitRing.tsx`, registry).

## Mock

https://claude.ai/artifact/UyRq9vBS5MAG2EFZvnDSfm (version 1, 2026-12-06).
Six questions, each with Fury's recommendation:
1. Small shows the first picked goal, else the nearest target date.
2. Ring fills by the goal's number percent; a goal without a number fills
   by this week's check-offs; behind pace draws the ring in `warn`.
3. Large: up to 5 goals (picks, else soonest first), name, bar, percent or
   "N of M this wk", Together pill, "+N more"; a row opens its goal, the
   header opens Goals.
4. No Extra large (the plan names none; W4's Shopping and Expiring skipped it).
5. Tablet: all three sizes, Together goals only (as Medium does today).
6. Kind label "Goals"; Medium keeps the title "Goals this week".

## Decisions (Bryce, 2026-12-06)

Bryce, relayed word for word by the planning chat: "yes to all" (mock
version 1). So these are Bryce's decisions, not Hill's.

- **303:** Small shows one goal: the first picked goal still in scope,
  else the first in-scope goal (in-scope order is soonest target date first).
- **304:** the ring fills by the goal's number percent (`goal.progress`)
  with "current of target" under it; a goal without a number fills by this
  week's habit check-offs for that goal ("N of M", "this week"), and with
  none this week it shows an empty ring and "No habits this week". Behind
  pace (`pace === "behind"`) draws the ring and the word "behind" in `warn`.
- **305:** Large lists up to 5 goals (picks in picked order, else in-scope
  order), each a row of at least 48px (mock 52) with name, Together pill,
  percent or "N of M this wk", "behind" in warn, and a `ProgressBar`; "+N
  more" when there are more. A row opens `/plans/goals/{id}`; the header
  opens `/plans`.
- **306:** no Extra large for Goals.
- **307:** all three sizes on the tablet, same reader as today (Together
  goals only through `throughTablet`). Wording corrected at Delivery: the Tablet's Everyone view shows every non-private goal (same reader as Medium).
- **308:** the kind label is "Goals"; Medium keeps the title "Goals this
  week". Small and Large say "Goals". Kind id `goals` kept.

## Contracts

### C1 — Goals widgets (registry, pure view helper, tiles, previews, wiring)

- **Objective:** Goals draws at Small (one goal ring), Medium (today's
  tile, unchanged) and Large (goal list with bars) as decisions 303 to 308
  say, live, on phone, iPad and the tablet.
- **Work:**
  1. `src/lib/dashboardWidgets.ts`: `goals` becomes label "Goals", sizes
     `["s", "m", "l"]`, default `m`, onTablet true. Update the tests that
     pin the label and sizes (`dashboardWidgets.test.ts`, and any other
     dashboard test that breaks) to the new truth.
  2. A pure helper (no React, no db), in a new `src/lib/goalsWidget.ts`
     with `goalsWidget.test.ts`: from `GoalsTileData.inScope` (GoalView[])
     and one widget's picks, return the ordered goals for Small/Large
     (picks first via `inPickedOrder` from `habitsDashboard.ts` after
     `keepOwnPicks`-style filtering to in-scope ids, else in-scope order),
     a `limit` and the `more` count; and per goal a view: `{ id, title,
     together, fraction (0..1), kind: "number" | "week" | "none",
     percentLabel, detail, behind }`. "number" when unit, target and
     current are all set (fraction = `goal.progress`, label "62%", detail
     `formatMeasure(current)` "of" `formatMeasure(target, unit)` the way
     GoalCard words it); "week" when `weekSummary([goal]).total > 0`
     (fraction done/total, label "N of M"); else "none" (fraction 0). Any
     user-facing words go in one `GOALS_WIDGET_WORDS` block in
     `goalVocabulary.ts`. Tests: pick order, stale picks dropped, no
     picks, limit and more, each kind, behind, a fraction past 1 clamps.
     Also move `weekTodoForGoals` onto `inPickedOrder` if it is a one-line
     swap with its tests still green (the `inPickedOrder` line in
     docs/structure/dashboard.md says W5 does this); say so either way.
  3. New `src/components/GoalsWidgetTile.tsx` (client only if needed;
     prefer server-safe): Small = `DashboardTile` link to
     `/plans/goals/{id}` (or `/plans` when no goal), a ring drawn in rem
     like `HabitRing` (accent fill, `warn` when behind, `surface-2` track,
     percent or "N of M" in the middle), name (one line, ellipsis) and
     the detail line under it; empty state "No goals yet" linking
     `/plans`. Large = `DashboardTile shape="panel"` to `/plans`, rows as
     `Link`s min-h-12 (48px) to each goal: name truncating, Together pill
     (`bg-accent-soft text-accent`, `GOAL_OWNERSHIP_LABELS.together`),
     right side label (warn and "behind ·" when behind), `ProgressBar`
     (tone warn when behind) under; "+N more" in muted. No inner scroll;
     5 rows fit at 375 wide phone Large; if they do not at Largest text,
     fewer rows plus "+N more" (measure, do not guess). rem sizes only.
  4. `src/app/(app)/(home)/page.tsx`: the `goals` case picks by
     `widget.size`: `m` keeps `GoalsTile` exactly as now; `s` and `l` use
     the new tile. page.tsx must stay at or under 300 lines.
  5. `src/components/DashboardWidgetPreview.tsx`: Small and Large Goals
     previews (placeholder shapes: a ring, and bar rows). If the file
     would pass 330 lines, move the Goals preview bodies into a new
     `src/components/GoalsWidgetPreview.tsx`.
  6. `GoalsTile.tsx` title stays "Goals this week" (do not read the
     registry label there).
- **Boundaries:**
  - May touch: `src/lib/dashboardWidgets.ts`, dashboard tests under
    `src/lib/`, new `src/lib/goalsWidget.ts` (+test),
    `src/lib/goalVocabulary.ts` (words block only), `src/lib/goalsProgress.ts`
    (only the `weekTodoForGoals` swap) and its test,
    `src/lib/goalsRead.ts` (only if the tile data needs a field it lacks;
    say why), new `src/components/GoalsWidgetTile.tsx`, new
    `src/components/GoalsWidgetPreview.tsx`,
    `src/components/DashboardWidgetPreview.tsx`,
    `src/app/(app)/(home)/page.tsx`.
  - Must not touch: `prisma/`, `package.json`, `CLAUDE.md`, `STRUCTURE.md`,
    `DESIGN.md`, `docs/`, any Server Action, any Assistant route,
    `GoalsTile.tsx`, `GoalCard.tsx`, `ProgressBar.tsx`, `HabitRing.tsx`.
- **Verification:** `npx tsc --noEmit` 0 errors; `npx eslint .` 0 errors;
  `npm test` all pass; the UTC command from AGENTS.md all pass;
  `npx next build` compiles; `wc -l` of every touched file.
- **Evidence required:** command summary lines; new test names; line
  counts; a list of each size and the component drawing it.
- **Done criteria:** green Gauntlet; one commit staged by explicit path;
  `git show --stat HEAD` pasted. Fury checks it in the browser at 375,
  390, 820 and 1180 before the gates.

### F1 — gate pass 1 fixes

- **Objective:** every pass-1 BLOCKER (Captain 1, Strange 3) is fixed,
  plus the cheap notes named here.
- **Work:**
  1. Naming (Captain): rename the export `GoalsBody` in
     `GoalsWidgetPreview.tsx` to `GoalsWidgetPreview`; update its import and
     call in `DashboardWidgetPreview.tsx`.
  2. Small behind (Strange 1): in `SmallGoal`, the warn word comes first:
     "behind · 4.2 mi of 13.1 mi", so truncation never eats it.
  3. Week ring label (Strange 2): for `kind === "week"` draw `done` large and
     "of M" on a second `text-xs` line, both inside the ring hole. This needs
     the two numbers separately: add `done`/`total` (or equivalent) to the
     view rather than parsing the label.
  4. Ring size: `RING = 72` (stroke 7 or 8, measure clearance) to bring the
     Small tile closer to its cell; recheck the percent and week labels fit
     with 4px+ clearance a side at default and Largest text (state the math).
  5. Preview (Strange 3): the Small preview ring fits its box: reuse
     `MiniRing` from `DashboardWidgetPreview.tsx` if exported, else
     `h-6 w-6 border-[3px]`.
  6. Large rows `min-h-14` (56px), matching Lists and Shopping Large and
     DESIGN.md's list rows (decision 305 says at least 48).
  7. Small none kind detail uses `WORDS.noHabitsShort` ("No habits") when
     it would show under the ring; or keep one word set, your call, but no
     truncation at 375.
  8. Captain notes: `together: goalOwnership(goal) === "together"` (import
     from `goals.ts`); the "of" and "N of M" phrases become helpers in
     `GOALS_WIDGET_WORDS` (e.g. `measure(current, target)`,
     `count(done, total)`); drop the redundant generic on `goalsWidgetFor`.
     Update tests for every changed shape.
- **Boundaries:** may touch `src/components/GoalsWidgetTile.tsx`,
  `src/components/GoalsWidgetPreview.tsx`,
  `src/components/DashboardWidgetPreview.tsx` (import, call, and exporting
  `MiniRing` only), `src/lib/goalsWidget.ts` (+test),
  `src/lib/goalVocabulary.ts` (the words block). Must not touch anything
  else.
- **Verification:** full Gauntlet; `wc -l` of touched files.
- **Done criteria:** green Gauntlet; one commit staged by path;
  `git show --stat HEAD` pasted.

### C2 — docs (Fury)

`docs/structure/dashboard.md` (Goals sizes, new helper and tile file,
the `inPickedOrder` line), CLAUDE.md Current status.

## Gates

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | PASS | 0 | Gauntlet re-run green (3150; UTC 3140 + 10 skipped). Notes: `weekTodoForGoals` deviation correct (empty picks differ); picker hint "shows up to three habits" is wrong under Small/Large (wording for Bryce); decision 307's "Together only" is wrong wording: the Tablet's Everyone view shows every non-private goal, same reader as Medium today (ask Bryce); Large at 375 Largest text unmeasured (grid grows rows, nothing clips); `rowLabel` extra field fine |
| 1 | Captain | BLOCKED | 1: `GoalsWidgetPreview.tsx` exports only `GoalsBody` (STRUCTURE.md Naming: the file name must name an export); rename the function | `together` should call `goalOwnership`; "of" / "N of M" typed in lib, move to `GOALS_WIDGET_WORDS` helpers; second ring beside `HabitRing` (one `ProgressRing` on the next ring touch; DESIGN.md:825 now stale); "behind" short form of `PACE_LABELS.behind` (say so in dashboard.md); `inPickedOrder` now has a Goals caller (move to `dashboardPicks.ts` later); redundant generic in `goalsWidgetFor`; DashboardWidgetPreview at 321 (next preview in its own file); `KitchenWidgetTile.tsx` same naming debt; dashboard.md content list for C2 |
| 1 | Strange | BLOCKED | 3: (1) Small behind: "behind" cut off by the ellipsis at every width (decision 304 wants the word); (2) week ring label "10 of 14" touches the stroke (0.9px clearance); (3) Customize Small preview ring clipped by 1px | Large rows 48px (siblings and DESIGN.md use 56); Small tile 198px tall (ring 72 would help); "No habits this week" truncates at 375; empty dark track nearly invisible (existing tokens); tablet Everyone view shows everyone's non-private goals, rows show no owner (for Bryce); contrast all pass both themes; tablet draws all sizes; harness removed, nothing written |
| 2 | Captain | PASS | 0 | blocker fixed (`GoalsWidgetPreview` export); `goalOwnership`, word helpers, generic done. NOTE: `goalWidgetView`'s none-kind `detail` ("No habits this week") is unused since the tile shows `noHabitsShort` (follow-up); open pass-1 notes handled in C2 docs or listed as follow-ups |
| 2 | Vision | PASS | 0 | Gauntlet re-run green (3151; UTC 3141 + 10 skipped); done/total, wording pins, Together, rename all checked. NOTE: Small "none" now says "No habits" (decision 304 said "No habits this week"; shortened so it does not truncate at 375; told Bryce) |
| 2 | Strange | PASS | 0 | measured in the app: ring 72 (hole 58), worst label clearance 3.3px default / 5.0px Largest (line-box corners, glyphs clearly inside); "behind" visible at every width; Small 186px, Large rows 56px, 5 rows + "+2 more" no scroll; preview ring fits; contrast passes both themes. NOTES: on phones the measure now truncates after "behind"; dark empty track faint (shared tokens); tablet rows show no owner |

## Delivery

- All gates PASS on pass 2 (Vision, Strange, Captain). Gauntlet on the
  branch: tsc 0, eslint 0 errors (1 old warning), npm test 3151 pass, UTC
  3141 pass + 10 skipped, `next build` compiled. No migration.
- C2 docs (Fury): `docs/structure/dashboard.md` Goals entry and the
  `inPickedOrder` line; DESIGN.md's fraction-drawing lines name the Goals
  ring; STRUCTURE.md size trend; CLAUDE.md status; Bryce's check in
  `.avengers/status.md` ("Goals widgets").
- Departures from the mock, told to Bryce in status.md: Large rows 56px
  (mock 52); Small none kind says "No habits" (decision 304 said "No habits
  this week"); decision 307's "Together only" was wrong wording, the
  Tablet's Everyone view shows every non-private goal (same reader as
  Medium, unchanged); Pick's hint describes Medium only.
- **Follow-ups (gate notes, not done here):**
  - Bryce answered both (2026-12-06, "I agree with your recs", relayed by
    the planning chat): (1) tablet scope stays as built, every non-private
    goal, no change; (2) Pick's hint gets per-size words for Small and
    Large in a later small fix, after his phone check, so he can judge
    them on the real screen;
  - one `ProgressRing` shared by `HabitRing` and the Goals ring on the next
    ring touch;
  - move `inPickedOrder` to `dashboardPicks.ts`;
  - `goalWidgetView`'s none-kind `detail` is unused (set it to the short
    word or retire `noHabits`);
  - the tablet's Large rows show no owner for personal goals;
  - dark-mode empty track is faint (shared `surface-2` token);
  - `KitchenWidgetTile.tsx` exports no `KitchenWidgetTile` (naming debt);
  - `DashboardWidgetPreview.tsx` at 321: the next preview body gets its own
    file.
