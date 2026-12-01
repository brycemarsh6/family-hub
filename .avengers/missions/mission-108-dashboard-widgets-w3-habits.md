# Mission 108: Dashboard widgets v2, step W3 (Habits and chores styles)

**Project:** family-hub (Marshee)
**Status:** DELIVERING (all gates PASS 2026-11-30: Vision 3, Captain 3, Strange 2; Bryce away in bypass mode, Hill decided design calls for him)
**Started:** 2026-11-30 · **Updated:** 2026-11-30
**Branch:** `claude/relaxed-edison-eb7777` (from `origin/main` at `42420bc`)
**Plan:** `.avengers/plans/dashboard-widgets-v2.md`, step W3

## Brief

- **Goal:** the Habits widget gains styles per size (Small one ring; Medium
  rings or bars; Large rings, bars or a week of dots; Extra large a bars
  grid or a week report) beside today's list look, which stays. Chores keeps
  its list at Medium and Large.
- **Done means:** in Customize a person picks any Habits size and style; each
  saves and survives a reload; every style draws at 375, 390, 820 and 1180
  wide in light and dark; a Customize row's second line names size and style
  and numbers same-reading widgets (decision 212); saved layouts open
  unchanged (Medium and Large stay List); the Gauntlet passes; gates pass;
  PR merged; production checked; phone test in `.avengers/status.md`.
- **Out of scope:** per-habit colors (unless Bryce says otherwise); chores
  styles beyond List; kitchen (W4); goals (W5); Lists widgets; any
  migration.

## Mock

https://claude.ai/artifact/VvRM6BJCCRztvz7LfTdSsE (version 1, 2026-11-30).
Six questions, each with Fury's recommendation: (1) one sage color, no
per-habit color; (2) tap a ring to check off, Rings only; (3) fill = this
period's progress, streak under the ring; (4) Large Rings shows 8 (4x2);
(5) Bars grid = bars in 3 columns on iPad, 2 on a phone, up to 12;
(6) style names List, Ring, Rings, Bars, Week, Bars grid, Week report.

## Decisions (Bryce, 2026-11-30)

Bryce, relayed word for word by the Quick Lists planning chat: "Yes, all
six". So these are Bryce's decisions, not Hill's.

- **284:** one sage (accent) color for every ring and bar; no per-habit
  color and no new field. The habit's icon tells rings apart.
- **285:** tapping a ring checks the habit off (Rings and the Small Ring
  only, through `habitRowTaps`; an hours habit's ring opens the hours log).
  Bars, Week and Week report are not tap-to-check; their tile opens Habits.
- **286:** a ring or bar fills by this period's progress: a daily habit is
  empty or full for today, a "3 a week" habit fills by count of target, an
  hours habit by minutes toward its weekly goal. The streak shows under the
  ring.
- **287:** Large Rings shows 8 (4 across, 2 down), then "+N more".
- **288:** Bars grid is every habit's bar in 3 columns on a wide tile and 2
  on a phone, up to 12, then "+N more".
- **289:** style names: List, Ring, Rings, Bars, Week, Bars grid, Week
  report. Chores keeps List only, at Medium and Large. Customize row second
  line = size, then the style ("Large, Week"); if two rows still read the
  same, later ones are numbered in list order ("Habits 2") (decision 212).
- Mock details Bryce saw and approved with these: Medium Rings 4, Medium
  Bars 3, Large Bars 6, Large Week 6 habits Sun to Sat, Extra large Week
  report with a "2 of 3" count column and the line "N perfect days so far
  this week"; the Small Ring is the first picked habit, else the first on
  Today; List stays the default so saved layouts do not change.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev uses the Neon `dev` branch. A `DATABASE_URL` whose host is not
  the dev endpoint: stop and say so. No agent edits `.env`.
- `npm run db:seed` and `npm run db:reset` are forbidden. No clean or
  reset script for `User`. No migration in this mission.
- The dev branch holds real family data: private.
- Never `git add -A` / `git add .`; stage by explicit path;
  `git show --stat HEAD` after each commit.
- Direct pushes to `main` are blocked; branch, PR, Gauntlet green, merge.

## Gauntlet

- `npx tsc --noEmit`
- `npm run lint`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`

## Assembled

- Stark + Vision (always); Strange (the dashboard and Customize change
  visibly); Captain (new style components and a registry change).

## Fury's calls

- **The week runs Monday to Sunday,** not Sunday to Saturday as the mock
  drew it. Every week Marshee tracks runs Monday to Sunday (weekly-planning
  plan decision 12, mission 99), and the Report's Week view does too, so
  the Week and Week report styles use the same week and the same counts as
  the Report. A correction of the mock, told to Bryce in chat.
- **Week and Week report read the Report's own loader:**
  `loadHabitReport(viewer, parseReportParams({}, today), today)`, the
  habit section only, loaded only when a Habits widget with one of those
  two styles is on the layout. No second reader of the week's cells.
- **Perfect days use the Stats page's rule** (`perfectDayEntries` +
  `perfectDaysInRange`, habits only, hours habits and chores excluded),
  counted Monday through today. No second definition.
- **Style is a new optional field on a widget,** `style?`, in the same JSON
  (no migration). The registry lists each kind's styles per size, the first
  being that size's default; a missing or not-allowed style means the
  size's default. Habits' Medium and Large default to List, so saved
  layouts look the same.
- **The ring's tap state comes from one hook** extracted out of
  `HabitTileRows`, so List and Rings share one optimistic, held-rows and
  star-flight path.

## Contracts

### C1 - the pure engine (styles in registry and layout, row names, fill rules)
- **Status:** DONE (2816 tests, Fury re-ran; tsc 0 errors after `npx prisma generate` refreshed a stale local client. `HABIT_WIDGET_WORDS` lives in `habitVocabulary.ts` by the spec's own fallback: `habitsDashboard.ts` may import only that file. NOTE: `habitVocabulary.ts` was 462 lines before, 479 now, over the 350 soft cap)
- **Boundaries:** may touch: `src/lib/dashboardWidgets.ts`,
  `src/lib/dashboardLayout.ts`, `src/lib/dashboardWidgetOptions.ts`,
  `src/lib/habitsDashboard.ts`, `src/lib/habitVocabulary.ts` (new words
  only), the existing tests `src/lib/dashboardWidgets.test.ts`,
  `src/lib/dashboardLayoutParse.test.ts`,
  `src/lib/dashboardLayoutEdits.test.ts`,
  `src/lib/dashboardWidgetOptions.test.ts`, `src/lib/habitsDashboard.test.ts`,
  and new test files in `src/lib/` named for their module and concern ·
  must not touch: anything under `src/app/`, `src/components/`, `prisma/`,
  `package.json`, any other file under `src/lib/`.
- **Spec:**
  - `dashboardWidgets.ts`: `WIDGET_STYLES = ["list","ring","rings","bars",
    "week","barsGrid","weekReport"] as const`, `WidgetStyle`,
    `WIDGET_STYLE_LABELS` (List, Ring, Rings, Bars, Week, Bars grid, Week
    report; decision 289). `DashboardWidgetDef` gains optional
    `styles?: Partial<Record<WidgetSize, readonly WidgetStyle[]>>`, each
    list non-empty, first = that size's default. Habits: `sizes` s, m, l,
    xl (default l, unchanged); styles s `["ring"]`, m `["list","rings",
    "bars"]`, l `["list","rings","bars","week"]`, xl `["barsGrid",
    "weekReport"]`. Chores: styles m `["list"]`, l `["list"]`, sizes
    unchanged. Every other kind: no styles. Add `HABIT_WIDGET_WORDS` for
    every new tile string: rings aside `doneOfToday(done, total)` "2 of 4
    today", bars-grid aside `doneOfTodayGrid(done,total)` "5 of 12 done
    today", report title "Habits this week", `perfectDays(n)` "1 perfect
    day so far this week" / "N perfect days so far this week" (0 gives "No
    perfect days yet this week"), bar labels `doneToday` "Done today",
    `notYetToday` "Not yet today", `skippedToday` "Skipped today". Pure
    helpers: `stylesFor(kind, size): readonly WidgetStyle[]` (empty when the
    kind has none) and `defaultStyle(kind, size): WidgetStyle | undefined`.
  - `dashboardLayout.ts`: `DashboardWidget` gains `style?: WidgetStyle`.
    Parser v2: keep `style` only when it is in `stylesFor(kind, size)`
    (after size snapping); otherwise drop it. v1 upgrade sets no style.
    `widgetStyleOf(widget)`: the stored style if allowed, else
    `defaultStyle(kind, size)` (undefined for kinds without styles). New
    edit `setWidgetLook(layout, uid, size, style?)`: snaps size as
    `resizeWidget` does, keeps `style` only if allowed at the snapped size.
    `resizeWidget` keeps the widget's style when still allowed at the new
    size, else drops it. `addWidget(layout, kind, size, style?)` same
    rule. Serialization unchanged apart from carrying `style`.
  - `dashboardWidgetOptions.ts`: `widgetRowDetail` = size, then `, Style`
    for a kind with styles (`"Medium, List"`, `"Large, Week"`), then the
    calendar's `, Tasks only` as today. New `widgetRowNames(widgets)`
    returning `Record<uid, string>`: the kind's label, and for a widget
    whose label and detail match an earlier widget's in list order, the
    label plus " 2", " 3" by how many came before (decision 212: "Habits
    2"). Imports only `dashboardWidgets.ts` (STRUCTURE rule).
  - `habitsDashboard.ts` (pure): `habitStyleRows(rows, picks)`: the
    viewer's `kind === "habit"` rows, excluding the rows `habitsTileRows`
    drops as planned-today, in picked order when picks exist (only picked
    ones), else Today's order; no 3-row limit, no due filter.
    `habitFill(row)`: 0..1; hours rows `row.hours.fraction`; a row whose
    `progress.target > 1` gives `min(1, count / target)`; otherwise 1 when
    `doneToday`, else 0 (decision 286). `habitBarLabel(row)`: hours rows
    their existing "X of Y hours" text (reuse `hoursDoneText` or the row's
    `hours.doneText`, whichever reads "6½ of 10 hours"); `target > 1`:
    `${count} of ${target} ${label}` ("2 of 3 this week"); else Done
    today / Skipped today / Not yet today from `HABIT_WIDGET_WORDS`.
    `doneCount(rows)`: rows with `habitFill === 1` or skipped today. If
    `habitsDashboard.ts` cannot import `HABIT_WIDGET_WORDS` without
    breaking the dependency rule in `docs/structure/dashboard.md`, put the
    words in `habitVocabulary.ts` instead and say so.
  - No em or en dashes anywhere. Every file under 350 lines.
- **Verification:** `npm test` passes; new tests cover: registry styles
  (every list non-empty, every style named, defaults: habits m and l give
  list); parser keeps an allowed style, drops a disallowed one, drops a
  style on a kind without styles, keeps it through a size snap only when
  still allowed; `setWidgetLook`, `resizeWidget` style rule, `addWidget`
  with style; `widgetRowDetail` for habits, chores, calendar with Tasks
  only, inventory; `widgetRowNames` (two Habits Small Ring give "Habits"
  and "Habits 2"; Habits Small Ring and Habits Large Week both "Habits";
  three same give "Habits 3"); `habitStyleRows` picks and order;
  `habitFill` for daily done, daily not done, 2 of 3, 5 of 3 (caps at 1),
  hours; `habitBarLabel` each branch. `npx tsc --noEmit` errors only in
  files outside your boundary (list them by file).
- **Evidence required:** test tail with counts (before and after); tsc
  error list by file; line counts of touched files; `git status --short`.
- **Done criteria:** Fury re-runs `npm test` and reads the parser and
  `widgetRowNames` diffs.

### C2 - the habit style tiles (page wiring, hook, rings, bars, week, report)
- **Status:** DONE per Stark (tsc, lint, 2821 tests, UTC run and build green, not yet re-run by Fury; not driven in a browser). Stark's notes: Week tile day columns sit in a fixed w-44 box, check fit and letter alignment at 375; Medium Rings is grid-cols-4 with no container query; perfect days live in `buildHabitReport` as `HabitReport.perfectDays` (week view only).
- **Boundaries:** may touch: `src/app/(app)/(home)/page.tsx`,
  `src/components/HabitsTile.tsx`, new `src/components/useHabitTileState.ts`,
  new `src/components/HabitRingsTile.tsx`, new `src/components/HabitRing.tsx`,
  new `src/components/HabitBarsTile.tsx`, new `src/components/HabitWeekTile.tsx`,
  `src/lib/habitsReport.ts` and `src/lib/habitsStatsRead.ts` (the week
  view's perfect-day count only), `src/lib/habitsDashboard.ts` and its test
  (only if a pure helper is missing), new tests in `src/lib/` · must not
  touch: `src/components/Dashboard*.tsx`, `src/lib/dashboardLayout.ts`,
  `src/lib/dashboardWidgets.ts`, `src/lib/dashboardWidgetOptions.ts`,
  `src/components/HabitDayCell.tsx` (use it as is), `src/components/ReportWeek.tsx`,
  `prisma/`, `package.json`.
- **Spec:**
  - `useHabitTileState.ts` (client hook): lift the state out of
    `HabitTileRows` unchanged in behavior (`shownIds`, `held`, `firstEmpty`,
    `keepShownRows`, `useOptimistic` with `applyHabitChange`,
    `useOptimisticRun`, `useStarFlight`, the hours `loggingId`, `keep`).
    Returns what both renders need. `HabitTileRows` keeps its props and
    output byte for byte in the DOM; it now calls the hook. The hours log
    sheet stays one component both use.
  - `HabitRing.tsx`: one SVG ring (track `--accent-soft` or `surface-2`,
    fill `--accent`, round cap, rotated to start at 12 o'clock), the habit's
    icon (`HabitIcon`) centered, a check icon instead once full. Sizes:
    Small 76px, Rings 56px; the button is the whole ring, at least 56px
    (48px floor holds). `aria-pressed` = done, accessible name = title plus
    the bar label. Tap = `habitRowTaps(row, keep, openLog, stars).onToggle(
    buttonEl)` (decision 285); an hours ring opens the log sheet. Name under
    it (one line, ellipsis), then the streak: the Flame icon and the count
    in `text-streak` when `showStreaks` and `streakLabel` is non-null
    (chores never), else nothing.
  - `HabitRingsTile.tsx`: Small (`size === "s"`): a plain card the size of
    the cell (no DashboardTile header): the first row of
    `habitStyleRows`, a 76px ring, name, streak, and a 44px link under them
    to `/habits` (the name and streak are that link's text). Medium Rings:
    panel `DashboardTile` (href `/habits`, ListChecks icon, title
    "Habits", aside `doneOfToday`), 4 rings in one row. Large Rings: 8 in a
    4 by 2 grid (decision 287). More rows than shown: the muted
    `DASHBOARD_WIDGET_WORDS.moreRows(n)` line. No rows: the tile's empty
    line (`HABITS_TILE_NOTHING_DUE`).
  - `HabitBarsTile.tsx`: panel tile; each row icon, title (ellipsis), the
    `habitBarLabel` at the right in muted tabular text, `ProgressBar` under
    it (fraction `habitFill`, label = title plus bar label). Medium 3,
    Large 6, Extra large (`barsGrid`) up to 12 in a container-query grid:
    2 columns, 3 from a 40rem container (decision 288). Aside for barsGrid
    `doneOfTodayGrid`. Read only: no row is a button (decision 285).
  - `HabitWeekTile.tsx`: from the Report's habit section (picks applied:
    picked ids only, picked order). Week (Large): header "Habits", aside
    the Report's week range text (reuse the Report's own week title
    helper), one weekday letter row Monday first (`TRACKING_WEEKDAYS`,
    `WEEKDAY_LETTERS`), then up to 6 rows: icon, title, 7 compact
    `HabitDayCell`s; "+N more". Week report (Extra large): title "Habits
    this week", the `perfectDays(n)` line, rows with the Report's count
    text column and 7 cells, up to 8 rows then "+N more"; when the tile is
    narrow (a phone, under a 40rem container) the count column hides.
    The tile header opens `/habits/report`; cells read only.
  - `habitsReport.ts` / `habitsStatsRead.ts`: the week view also returns
    the viewer's perfect days Monday through today using
    `perfectDayEntries` and `perfectDaysInRange` (the Stats rule; no second
    definition). Load only what that needs, inside the existing week
    branch. The Report page's output is otherwise unchanged.
  - `page.tsx`: pass each Habits widget's size and `widgetStyleOf(widget)`.
    `list` renders today's `HabitsTile` exactly as before (limit 3 at
    Medium). `ring`/`rings` render `HabitRingsTile`; `bars`/`barsGrid`
    render `HabitBarsTile`; `week`/`weekReport` render `HabitWeekTile`.
    Add the report load to the one `Promise.all`, only when the layout has
    a Habits widget whose style is week or weekReport and the viewer is not
    a device. Chores unchanged. page.tsx must not grow past 300 lines: put
    the habits case in a small helper beside it if needed.
  - Words only from `HABIT_WIDGET_WORDS`, `DASHBOARD_WIDGET_WORDS`,
    `WIDGET_STYLE_LABELS` and the habit vocabulary; none inline. Lucide
    icons only. Job tokens only. No nested scroll in any tile.
- **Verification:** the full Gauntlet passes; `HabitTileRows` renders the
  same as before (a List widget looks unchanged); new pure helpers tested.
- **Evidence required:** each Gauntlet command's tail; line counts; `git
  status --short`; a note of every word added and where.
- **Done criteria:** Fury drives the dashboard at 375 and 820 with a
  Habits widget in each style.

### C3 - Customize: style previews, look picking, row names
- **Status:** DONE per Stark (tsc, lint, 2816 tests green; build not run by design; not driven in a browser)
- **Boundaries:** may touch: `src/components/DashboardWidgetGallery.tsx`,
  `src/components/DashboardWidgetPreview.tsx`,
  `src/components/DashboardWidgetEditor.tsx`,
  `src/components/DashboardAddWidget.tsx`,
  `src/components/DashboardCustomizeSheet.tsx`,
  `src/components/DashboardWidgetList.tsx` · must not touch: `src/lib/`,
  `src/app/`, every other component, `prisma/`, `package.json`.
- **Spec:**
  - Gallery: one card per allowed (size, style) pair, sizes in order, each
    size's styles in registry order (kinds without styles: one card per
    size, as today). Selected = the widget's size and `widgetStyleOf`.
    Accessible name "Large, Week" (size label, then style label when the
    kind has styles); the caption under each card the same text. Callback
    `onSelect(size, style?)`.
  - Preview: takes `style`; draws a style miniature: List the neutral
    lines as today; Ring one circle outline; Rings 4 (Medium) or 8 (Large)
    small circles; Bars 3 or 6 short thick lines with a filled part; Week a
    small dot grid of 7 columns; Bars grid two columns of bars; Week report
    a dot grid with a narrow count column. Job tokens, `aria-hidden`,
    shapes per size as today.
  - Editor: the gallery saves size and style together through a new
    `onLook(size, style?)` (`setWidgetLook`). Its title is the row name
    (`widgetRowNames`), so "Habits 2" is named the same everywhere.
  - Add widget: the kind view's gallery picks size and style; Add passes
    both (`addWidget(layout, kind, size, style)`).
  - Sheet list rows: name from `widgetRowNames(widgets)`, second line
    `widgetRowDetail(widget)`; `SortableList`'s label uses the same name.
  - `DashboardWidgetList`: wire `onLook` through `change()` like resize.
  - Words from the registry only; each file under 350 lines.
- **Verification:** the full Gauntlet passes (tsc may fail only on C2's
  files if C2 is mid-flight: list them).
- **Evidence required:** Gauntlet tails, line counts, `git status --short`.
- **Done criteria:** Fury picks Habits Large Week in the sheet at 375,
  reloads, and it is still Large Week.

### F1 - gate fixes, pass 1: rules, words and docs
- **Status:** DONE (2840 tests, Fury re-ran; tsc errors only in the two tiles still calling `doneCount`, F2's; `HABIT_STYLE_ROWS` lives in `habitsDashboard.ts`, Fury confirms; CLAUDE.md 250 lines)
- **Boundaries:** may touch: `src/lib/habitChanges.ts`, `src/lib/habitsToday.ts`
  (the `openKind` flag only), `src/lib/habitsDashboard.ts`, `src/lib/habitsRead.ts`
  (`habitsTileFor` only), `src/lib/dashboardLayout.ts`, `src/lib/dashboardWidgetOptions.ts`,
  `src/lib/dashboardWidgets.ts` (words only), `src/lib/habitVocabulary.ts` (words only),
  their existing tests, `src/lib/habitChanges*.test.ts`, `src/lib/dashboardLayoutItems.test.ts`,
  `src/lib/habitsReport.test.ts` and `src/lib/habitsReportPerfectDays.test.ts` (headers only),
  `docs/structure/dashboard.md`, `docs/structure/habits.md`, `STRUCTURE.md` (size
  trend line only), `DESIGN.md` (the two entries of 296 only), `CLAUDE.md` (the
  Dashboard bullet swap only) · must not touch: `src/components/`, `src/app/`,
  `prisma/`, `package.json`, any other file.
- **Spec:**
  1. `habitsToday.ts`: `HabitRowView` gains `openKind: boolean` (true for
     weekly and monthly schedules, from `isOpenKind`), set where `progress`
     is built. Every place that builds a `HabitRowView` (and test fixtures)
     sets it.
  2. `habitChanges.ts`: `HabitRowState` gains optional `progress?: { count:
     number; target: number; label: string; ... } | null` (structural; keep
     the real `WindowProgress` fields). In `changeRow`, when the viewer's
     `doneToday` goes false to true, `progress.count + 1`; true to false,
     `- 1` floored at 0; skip and unskip leave it. Tests: check, uncheck,
     floor, skip unchanged, a row with no progress.
  3. `habitsDashboard.ts`: `habitFill`: hours as today; `openKind` with
     progress: `min(1, count / target)` at any target; otherwise 1 when
     `doneToday`, else 0. `habitBarLabel`: hours as today; `openKind` with
     progress: `${count} of ${target} ${label}` at any target ("0 of 1
     this week", "1 of 1 this month"); otherwise Done today / Skipped today /
     Not yet today. Add `habitBarName(row)` = `${title}, ${habitBarLabel(row)}`
     (the ring's and bar's accessible name). Add `inPickedOrder(rows, picks)`
     (empty picks returns rows; else picked order, deduped) and use it in
     `habitsTileRows` and `habitStyleRows`. Delete `doneCount` and its
     tests. Add `HABIT_STYLE_ROWS` (one record: rings m 4, l 8; bars m 3,
     l 6; barsGrid 12; week 6; weekReport 8) beside
     `HABITS_TILE_DEFAULT_LIMIT`. Fix the fixtures: real daily progress is
     target 7; add tests "daily done today gives 1 and Done today", "weekly
     1 of 1", "monthly 0 of 1", "weekdays done today gives 1".
  4. `habitsRead.ts`: `habitsTileFor` also returns `own` (picks after
     `keepOwnPicks`) and `styleRows: habitStyleRows(data.rows, own)`.
  5. `dashboardLayout.ts`: delete `resizeWidget`; its tests call
     `setWidgetLook(layout, uid, size, widget.style)`; fix test headers.
  6. `dashboardWidgetOptions.ts`: export `widgetLookLabel(kind, size,
     style?)` ("Large, Week"; size only for a kind without styles) and build
     `widgetRowDetail` on it.
  7. Words: `DASHBOARD_WIDGET_WORDS.sizeAndStyle` "Size and style" (292).
  8. Test headers per Captain blocker 4 (exact lines in the Captain row).
  9. Docs, exact text from Captain pass 1 (his report is summarized in the
     gate table; the exact text is in F1's dispatch prompt): `docs/structure/habits.md`
     dependency sentence and size line; `docs/structure/dashboard.md`
     style shape, Styles paragraph, edits list, habitsDashboard list (add
     `inPickedOrder`, `habitFill`, `habitBarLabel`, `habitBarName`,
     `HABIT_STYLE_ROWS`), third reader sentence, `habitRowTaps` users, the
     `useHabitTileState` sentence; STRUCTURE.md size trend with real
     counts; CLAUDE.md Dashboard bullet swapped line for line (stays at 250
     lines); DESIGN.md decision 296 text exactly.
- **Verification:** `npm test` and the UTC run pass; `npx tsc --noEmit`
  errors only in `src/components/` or `src/app/` (F2 fixes them: list
  them); `wc -l CLAUDE.md` is 250 or less.
- **Evidence required:** test tails, tsc list by file, line counts,
  `git status --short`.

### F2 - gate fixes, pass 1: tiles, gallery and page
- **Status:** DONE per Stark (tsc 0, lint, 2840 tests, UTC run green; build by Fury). Notes: HabitIcon wrapped in a rem box (HabitIcon takes px only); `kindHasStyles` lives in the Gallery file (a lib home beside `stylesFor` would be cleaner); Small Ring plain shell is p-4 (was p-3); Week report renders both layouts and a container query shows one
- **Boundaries:** may touch: `src/app/(app)/(home)/page.tsx`,
  `src/components/HabitRing.tsx`, `HabitRingsTile.tsx`, `HabitBarsTile.tsx`,
  `HabitWeekTile.tsx`, `HabitsTile.tsx`, `HabitRow.tsx` (export a shared
  streak flame only), `DashboardTile.tsx` (a `plain` shape only),
  `DashboardWidgetGallery.tsx`, `DashboardWidgetPreview.tsx`,
  `DashboardWidgetEditor.tsx`, `DashboardAddWidget.tsx` · must not touch:
  `src/lib/` (F1 owns it; if a lib helper is missing, report it),
  `ReportWeek.tsx`, `HabitDayCell.tsx`, `prisma/`, `package.json`, docs.
- **Spec:**
  1. `page.tsx`: use `habitsTileFor`'s `own` and `styleRows` (no repeated
     `keepOwnPicks` line); Week tiles get `inPickedOrder(habit section
     rows, own)` (Vision B2, Captain B5); the literal `3` becomes
     `HABITS_TILE_DEFAULT_LIMIT`. Stays under 300 lines.
  2. `HabitWeekTile.tsx`: drawing only (no `picks` prop). Week report: the
     week range aside (293); from a 64rem-wide tile, two columns of rows,
     each with its own Monday-first letter row and count column, picked
     order down the left then the right, odd extra on the left, cap 8 then
     "+N more" under both; the perfect-days line full width above (290).
     Under 64rem one column as built. The 18px letter-row spacer becomes
     rem. Row caps from `HABIT_STYLE_ROWS`.
  3. `HabitRing.tsx`: sizes in rem (`${px / 16}rem`), the SVG
     `width="100%" height="100%"` with viewBox maths unchanged (Strange
     B4); track stays `surface-2` (295); accessible name `habitBarName`;
     the streak through the shared flame from `HabitRow.tsx`.
  4. `HabitRingsTile.tsx` and `HabitBarsTile.tsx`: asides from
     `doneCounts(rows)` (`@/lib/habitsFamily`) into `doneOfToday` /
     `doneOfTodayGrid` (Captain B2); row caps from `HABIT_STYLE_ROWS`; the
     Small Ring card uses `DashboardTile shape="plain"`. Bars: default thin
     `ProgressBar` (294); in a Bars grid cell, title (one line), the label
     on its own muted line, then the bar (291); Medium and Large keep the
     label at the right. Accessible names `habitBarName`.
  5. `DashboardTile.tsx`: a third shape `plain`: the same card shell, no
     header, children only (DESIGN.md one shell, one prop).
  6. Gallery: card labels from `widgetLookLabel`. Editor and Add: the strip
     heading is `DASHBOARD_WIDGET_WORDS.sizeAndStyle` when
     `stylesFor(kind, any size)` is non-empty, else `size` (292). Preview:
     Small Ring circle `shrink-0` and no header (matches the real tile);
     Week report preview puts the count column left of the dots; Rings and
     Bars preview counts from `HABIT_STYLE_ROWS`.
  7. No inline words, rem not px for anything sized, no em or en dashes,
     every file under 350 lines.
- **Verification:** the whole Gauntlet except the build (Fury runs it):
  tsc 0 errors, lint, `npm test`, the UTC run.
- **Evidence required:** tails, line counts, `git status --short`.

### F3 - gate fixes, pass 2
- **Status:** DONE (2843 tests; Vision re-ran tsc, lint, both test runs)
- **Boundaries:** may touch: `src/lib/habitsDashboard.ts`, `src/lib/habitsDashboard.test.ts`,
  `src/lib/habitChanges.ts`, `src/lib/habitChanges.test.ts`,
  `src/lib/habitChangesProgress.test.ts` (delete), `src/lib/dashboardWidgets.ts`,
  `src/lib/dashboardWidgets.test.ts`, `src/components/DashboardWidgetGallery.tsx`,
  `src/components/DashboardWidgetEditor.tsx`, `src/components/DashboardAddWidget.tsx`
  (the `kindHasStyles` import only), `docs/structure/dashboard.md`,
  `docs/structure/habits.md`, `DESIGN.md` (the DashboardTile entry's last
  sentence only) · must not touch: anything else.
- **Spec:**
  1. Vision B1: `habitFill` and `habitBarLabel` take the open branch only
     when `row.openKind && row.progress && row.progress.target > 0`; tests:
     `prog(1, 0)` done gives 1 and "Done today"; skipped with `prog(0, 0)`
     gives 0 and "Skipped today".
  2. `changeRow` leaves `progress` alone when the row has `carriedFrom`
     (a late check belongs to the missed day's period; Vision note). Test.
  3. `progress` on `HabitRowState` is typed as `Pick<WindowProgress,
     "count" | "target" | "label" | "doneToday">` via `import type` from
     `./habits/progress` (Captain note).
  4. Captain B1: move the progress tests and fixture into
     `habitChanges.test.ts`; delete `habitChangesProgress.test.ts`; same
     test count (plus F3's new tests).
  5. Captain B2: `kindHasStyles(kind)` moves to `dashboardWidgets.ts` after
     `defaultStyle`, with a test (habits true, chores true, calendar
     false); Editor and Add import it from there; the Gallery no longer
     exports it.
  6. Docs, exact text from Captain pass 2: dashboard.md the
     `kindHasStyles` sentence, the `plain` shape sentence, the
     `inPickedOrder` wording; habits.md the `applyHabitChange` progress
     sentence and the `doneCounts` users; DESIGN.md the DashboardTile
     entry's last sentence.
- **Verification:** tsc 0, lint, `npm test`, the UTC run (no build: Fury).
- **Evidence required:** tails with test counts before and after, `git status --short`.

## Resume here (next session)

1. Re-run the whole Gauntlet yourself (tsc, lint, `npm test`, the UTC
   command, build). Run `npx prisma generate` first if tsc shows Prisma
   field errors (a stale local client, not this mission).
2. Drive the dashboard at 375 and 820 (preview server from
   `.claude/launch.json`, dev branch data): a Habits widget in every style,
   a ring tap checks off and survives reload, Customize "Habits 2" naming,
   pick Large Week, reload, still Large Week.
3. Gates: Vision, then Strange and Captain (batch fixes before re-gating).
4. Deliver: sync with `main` (Quick Lists L4 will touch the widget
   registry), PR, Gauntlet green, merge, check production, phone test in
   `.avengers/status.md`, then offer W4 as a New task card.

## Fury's checks after resume (2026-11-30)

- Merged `origin/main` (`da157f3`), no conflicts. Gauntlet re-run by Fury:
  tsc clean, lint clean, `npm test` 2828 pass, UTC run 2818 pass + 10
  skipped, build exit 0.
- Drove 375 on the dev branch (test account, zz habits): added one Habits
  widget per new style through Customize; rows read "Small, Ring" ...
  "Extra large, Week report"; all survived a reload. A Medium Rings tap
  filled the ring (1 of 7), survived reload, Bars tile agreed; tapped again
  to undo (back to 0 of 7). Week header "Nov 30 to Dec 6", Monday first.
- Seen: Extra large Bars grid at 375 squeezes each title to one letter
  and clips "0 of 10 hours this w" (2 columns of about 150px). For the
  gates.

## Hill's decisions (2026-11-30, decided for Bryce)

Bryce, away in bypass mode: "I want Agent hill to step in for me while im
away". Hill ran from `.claude/agents/hill.md` through a general-purpose
agent on Opus (high effort).

- **290 (low):** Extra large Week report from a 64rem-wide tile: rows in
  two columns, each with its own Monday-first letter row and count column;
  picked order down the left then the right, odd extra on the left; cap
  stays 8 (4 and 4) then "+N more" under both; the perfect-days line stays
  full width above. Narrower: one column as built.
- **291 (low):** Bars grid keeps 2 columns on a phone (288). In a grid cell,
  at every width: title (one line), the bar label on its own muted line,
  then the bar. Medium and Large Bars keep the label at the right.
- **292 (low):** the edit and Add strip heading reads "Size and style" for a
  kind with styles (Habits, Chores); others keep "Size" (207).
- **293 (low):** the Week report shows the week range (`report.pager.title`)
  at the right of "Habits this week", as the Large Week tile does.
- **294 (low):** every Bars style uses the default thin `ProgressBar`; no
  DESIGN.md change.
- **295 (medium):** the empty ring track stays `surface-2`, same family as
  `ProgressBar`; Bryce judges it on his phone test, light and dark.
- **296 (low):** DESIGN.md gets a `HabitRing` entry and the `ProgressBar`
  line names it as the one exception (exact text in the F1 contract).

For Bryce first: 295.

## Fury's structural calls after pass 1

- Captain BLOCKER 2: the tiles' "x of y today" uses Today's one rule,
  `doneCounts`, so the dashboard and Today never disagree.
- `habitChanges.ts` (shared with Today) gains `progress` on
  `HabitRowState`, and `changeRow` moves its count on a check or uncheck,
  so count-filled rings and Today's "2 of 3 this week" are instant. Purely
  additive.
- A habit row says whether its schedule is open (weekly, monthly) through
  a new `openKind` flag set beside `progress` in `habitsToday.ts`, from
  `isOpenKind`; fill and label branch on it, not on the target.
- The Small Ring card becomes a third `DashboardTile` shape (`plain`, no
  header), per DESIGN.md "one shell, one prop".
- Captain's cheap notes are taken now: one `widgetLookLabel`, one
  `habitBarName`, one `HABIT_STYLE_ROWS` (page.tsx's literal 3 becomes
  `HABITS_TILE_DEFAULT_LIMIT`), one shared streak flame. The weekday letter
  row (ReportWeek) and the page.tsx habits helper wait for W4.

## Gates

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCKED | 2: (1) `habitFill`/`habitBarLabel` treat target > 1 as count-of-target, but daily habits have a week target of 7, so a daily habit checked today is 1/7 of a ring, "1 of 7 this week", never counted done (breaks 286); (2) Week tiles get raw picks, not `keepOwnPicks` (archived pick gives an empty tile; breaks docs/structure/dashboard.md Picks) | dashboard.md out of date (styles, setWidgetLook, widgetRowNames, hook, perfectDays, third habit reader); carried, vacation and quit rings have no cue; 3-a-week checked ring is pressed but a third full; hours-only picks give an empty Week tile (consistent with 197); perfect days correct; parser, names, hook, star flight, tablet all checked clean |
| 1 | Captain | BLOCKED | 5: (1) habitsReport.ts imports habits/perfectDays and habitsFamily outside habits.md:307 list (amend the rule); (2) `doneCount` is a second x-of-y rule and decides skipped outside weekOverrides (use `doneCounts` from habitsFamily); (3) `resizeWidget` has no app caller (delete, tests use setWidgetLook); (4) split test headers do not name module and sibling; (5) Week tiles skip `keepOwnPicks` and hold a third picked-order flatMap (add `inPickedOrder`) | docs due: dashboard.md (style, edits list, styles paragraph, third reader, hook), habits.md size line, STRUCTURE.md size trend, CLAUDE.md Dashboard bullet swap; one `widgetLookLabel`; one `habitBarName`; shared streak flame; weekday letter row twice; row counts in tiles and previews; habitVocabulary 282 code lines near its 300 seam; page.tsx 295; DESIGN.md: HabitRing as a second fraction drawing, `thick` ProgressBar, Small Ring card copies the tile shell |
| 1 | Strange | BLOCKED | 4: (1) count-filled rings and the heading wait about 1s for the server (`changeRow` never updates `progress`); (2) weekly and monthly habits say "Not yet today" (target > 1 test; mock drew "0 of 1 this week"); (3) Week report rows stretch 1133px at 1180 (706px gap; DESIGN.md row width rule); (4) ring size in px, not rem (Text size) | Bars grid at 375 label overflow (Hill call); heading count rule (resolved by Fury: `doneCounts`); faint empty track 1.24:1; ring names cut at 375 (fine per 284); gallery Small Ring oval (shrink-0) and header; gallery Week report count column on the wrong side; strip heading "Size" (Hill); Week report lacks the week range aside (Hill); Week tile 18px spacer; not verified: Habits 2, streak under a ring, hours ring log, empty state, real Text size |
| 2 | Captain | BLOCKED | 3 new (all 5 from pass 1 fixed): (1) `habitChangesProgress.test.ts` splits a 118-line test file (merge into `habitChanges.test.ts`); (2) `kindHasStyles` is a pure helper in a component file (move to `dashboardWidgets.ts` with a test, dashboard.md line); (3) Small Ring `plain` shape contradicts dashboard.md's "controls inside use panel" and DESIGN.md's DashboardTile entry (docs only, exact text given) | `inPickedOrder` "the one" overclaims (Goals still orders itself until W5); habits.md: applyHabitChange moves progress, doneCounts third user; `progress` type should Pick from WindowProgress; page.tsx 298 (W4 helper, `needsWeek` twice, ReportWeekRow cast); sizes habitsRead 419, habitsToday 390; size-trend conflict expected on sync; headings count shown rows only; weekday letter row and doubled Week report rows wait for W4 |
| 2 | Vision | BLOCKED | 1 new (both pass-1 blockers fixed, probed with the real `buildTodayRows` across every schedule): an open every-other-week habit checked in its off week has target 0, so tiles read "1 of 0 this week" (and 0/0 gives NaN when skipped); guard `target > 0` | carried-row late check moves this period's count optimistically (briefly too high when the carried day is in the last period; skip when `carriedFrom`); uncheck of a late check routing predates; Together/Each fan-out correct; hours-only Rings reads "0 of 0 today" like Today; inPickedOrder, resizeWidget gone, plain shape, two Week report layouts, StreakFlame all clean |
| 3 | Captain | PASS | 0 | B1 test merge, B2 `kindHasStyles` in lib, B3 `plain` doc text all resolved; DESIGN.md one hunk only; habits.md:75 carried-row wording (Fury applied it); W4 carry-overs unchanged (page.tsx 298, habitsRead 419, habitsToday 390, letter row) |
| 3 | Vision | PASS | 0 | pass-2 "1 of 0" fixed on every surface (probed 8 schedules x 2 days x 3 log states via `buildTodayRows`); carried rows keep progress on check/uncheck/skip; boundaries exact; NOTE `carriedFrom: unknown \| null` could tighten to `CalendarDate \| null` in W4 |
| 2 | Strange | PASS | 0 | 4 pass-1 blockers fixed (optimistic rings, period labels, Week report 2 columns at 1180, rem rings 76/95px at 16/20px root); Hill 290 to 294 at 375/390/820/1180 light and dark; Small Ring 171x162 fits, ring 76px; gallery and "Habits 2" correct. NOTES for W4: other tiles showing the same habit catch up on server reply (per-tile state); gallery first dot never lights (pick 0 at scrollLeft<=1); hours label truncates in Bars grid at 375/390; Week report monthly row says "0 this week" vs Bars "0 of 1 this month"; two heading phrasings; dark empty track faint (Hill 295, Bryce's phone test). Not verified: streak under ring, hours ring log, empty state, real Text size setting, Customize dark |

## Delivery

- Opened as PR #185 on 2026-11-30, after all gates passed and the Gauntlet
  was green on the branch with main merged in (tsc, lint, 2850 tests, the
  UTC run 2840 pass and 10 skipped, `next build`). Merges once the PR's
  Gauntlet check is green; Fury checks the production deploy after. No
  migration.
- Main merged in once (the grocery Undo PR), with no conflicts.
- Bryce's phone test is in `.avengers/status.md` ("Habits widget styles").
  It includes Hill's 295 (the dark empty track) and the items Strange could
  not verify: streak under a ring, an hours ring opening its log, the tile
  empty state, the real Text size setting.
- **Carried to W4** (from the gate notes):
  - share habit tile state so a second tile showing the same habit updates
    on the tap, not on the server reply;
  - the gallery's first dot never lights (pick index 0 at `scrollLeft <= 1`);
  - hours labels truncate in the Bars grid at 375 and 390;
  - the Week report says "0 this week" for a monthly habit where Bars says
    "0 of 1 this month";
  - a `page.tsx` habits helper (it is at 298 lines), the shared weekday
    letter row, `habitsRead.ts` (419) and `habitsToday.ts` (390) over the
    soft cap, `carriedFrom` typed `CalendarDate | null`.

