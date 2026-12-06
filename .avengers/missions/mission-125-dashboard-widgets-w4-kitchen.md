# Mission 125: Dashboard widgets v2, step W4 (Kitchen widgets)

**Project:** family-hub (Marshee)
**Status:** DELIVERING (all gates PASS 2026-12-06: Vision 2, Strange 2, Captain 2)
**Started:** 2026-12-06 · **Updated:** 2026-12-06
**Branch:** `claude/dashboard-widgets-w4-kitchen-a75a0e` (from `origin/main` at `94635838`)
**Plan:** `.avengers/plans/dashboard-widgets-v2.md`, step W4
**Renumbered:** started as mission 124; main took 124 (big tiles) while this was at the gates, so it became 125 on 2026-12-06. Commits before the rename say "Mission 124".

## Brief

- **Goal:** the Kitchen gets real dashboard widgets in the sizes the plan
  names: Meal plan (Small next meal, Medium and Large today, Large and Extra
  large the week), Shopping (Small count, Medium stores to visit, Large the
  full list with check-off), Inventory (Small and Medium stats) and Expiring
  (Small count and top two, Large the full list by urgency). One
  expiring-list helper is pulled out of the Expiring page and the Assistant
  route; one shopping read is pulled out of `assistant/shoppingReads.ts`.
- **Done means:** in Customize a person can add each Kitchen widget at each
  of its sizes; each saves and survives a reload; each draws at 375, 390,
  820 and 1180 wide in light and dark; saved layouts open unchanged;
  Shopping Large checks an item off instantly; the Gauntlet passes (both
  timezones); gates pass; PR merged; production deploy READY; phone test in
  `.avengers/status.md`.
- **Out of scope:** Goals (W5); Lists widgets; new Kitchen features (no new
  fields, no quantity math, no migration); the habits carry-overs from
  mission 108 (they are habit work, not Kitchen; they stay listed there).

## Danger register

From AGENTS.md, absolute for every agent:
- Never `npm run db:seed` / `db:reset`; scoped `db:seed-*` / `db:clean-*` only.
- Never a clean/reset script for `User`. Dev branch holds real family data: private.
- No migration in this mission (none needed: layout is JSON text).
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

- Stark + Vision (always).
- Strange: every widget is new visible UI.
- Captain: new files, two helper extractions, a likely large diff.
- Banner: Kitchen code is spread across pages, assistant reads and the
  dashboard; one brief before contracts.

## Mock

https://claude.ai/artifact/3gdNcUtbzhG8nN5VGnUsTg (version 1, 2026-12-06).
Six questions, each with Fury's recommendation: (1) rename "Today's meals"
to Meal plan and "Grocery" to Shopping; (2) next meal rule: Breakfast until
10 AM, Lunch until 2 PM, Dinner until 8 PM, then tomorrow's Breakfast, skip
empty slots, Snacks never next; (3) Large Meal plan has two looks, Today
(today and tomorrow, default) and Week (dinners), Extra large = every meal
for the week; (4) Shopping Large shows 6 in aisle order with store, tap
checks off instantly, crossed out until reload; (5) Inventory Medium = Low,
Out, Expiring (3 days) plus low names, Small = stocked plus a low badge;
(6) Expiring = 14 days, tile opens the Expiring page, no buttons inside.

Structure calls (Fury's, no Bryce needed): kind ids `todayMeals` and
`grocery` stay (saved layouts keep working, only labels change); Expiring
is a new kind `expiring` (S, L, on the tablet); the expiring list moves to
one helper on the household date (the page's server-clock skew goes away);
Shopping check-off reuses `toggleGroceryItem`.

Version 2 (2026-12-06, Bryce via the planning chat): Extra large Meal plan
becomes one wide, short strip on the iPad (4 wide by 1 tall, half the old
height, day columns end under the three meals). On a phone it draws like
Large Week. Build impact: the packer needs a per-kind shape for this size.

Banner's brief (2026-12-06) is the source for file:line facts in the contracts.

## Decisions (Bryce, 2026-12-06)

Bryce, relayed word for word by the planning chat: "yes to all" (mock
version 2). So these are Bryce's decisions, not Hill's.

- **297:** the widgets are named **Meal plan** (kind id `todayMeals` kept)
  and **Shopping** (kind id `grocery` kept), matching the menu.
- **298:** the next meal: Breakfast until 10 AM, Lunch until 2 PM, Dinner
  until 8 PM, after that tomorrow's Breakfast; empty slots are skipped (the
  next planned slot after the current one, today then tomorrow); Snacks are
  never "next". Time of day is the browser's clock, like `useToday`.
- **299:** Meal plan sizes S (next meal), M (today, as now), L with two
  styles **Today** (today and tomorrow, default) and **Week** (the week's
  dinners), XL = every meal of the week as one wide, short strip on the
  iPad (4 wide by 1 tall); on a phone XL draws like Large Week (2 by 2).
- **300:** Shopping sizes S (the count), M (stores to visit, a chip per
  store with its count), L (6 unchecked items in aisle order with their
  store, tap checks off instantly, the row stays crossed out until reload,
  "+N more"). Quantity and edit stay on the Shopping page.
- **301:** Inventory S = stocked count with an "N low" badge; M = Low, Out,
  Expiring (3 days) stat boxes, "N stocked" aside, the low names line.
- **302:** a new **Expiring** widget: S (count "N soon" and the top two),
  L (grouped Eat now, This week, Coming up, up to 6 rows, "+N more", badge
  "N eat now"); window 14 days; "~" marks a guessed date; the tile opens
  the Expiring page and has no buttons inside.

## Contracts

Sequential: C2 needs C1's lib pieces. Fury writes the docs (C3) himself.

### C1 — Kitchen lib pieces (registry, grid strip, next meal, expiring list, shopping read)

- **Objective:** every pure and read piece the Kitchen widgets need exists,
  tested, with the Expiring page, the Assistant expiring route and the
  Assistant shopping reads using the shared helpers, and no visible change
  yet except the two renamed labels and the new kind in Customize's Add list.
- **Work:**
  1. `src/lib/dashboardWidgets.ts`: labels "Meal plan" and "Shopping"
     (297); `todayMeals` sizes s, m, l, xl, default m, styles
     `{ l: ["today", "week"] }`; `grocery` sizes s, m, l, default s;
     new kind `expiring` (label "Expiring", sizes s, l, default s,
     onTablet true) placed after `grocery` in `DASHBOARD_WIDGET_KINDS`;
     add style `today` (label "Today") to `WIDGET_STYLES`. Add an
     optional registry flag for the XL strip (e.g. `xlStrip: true` on
     todayMeals) and a `KITCHEN_WIDGET_WORDS` block for every new
     user-facing phrase (one source of truth).
  2. `src/lib/dashboardGrid.ts`: the packer takes each widget's cells from
     kind and size, so XL of a strip kind is `{w: 4, h: 1}` at 4 columns
     and `{w: 2, h: 2}` at 2 columns; every other cell is unchanged. Update
     its callers (`DashboardWidgetList.tsx`, `(home)/loading.tsx` if it
     calls it) only as far as the signature needs.
  3. New `src/lib/nextMeal.ts` (pure, no React): from today's and
     tomorrow's `TodaySlot[]` (see `dashboard.ts` `slotsForDay`) and the
     browser's hour and minute, return `{ day: "today" | "tomorrow", slot,
     title, recipeId } | null` per decision 298. Tests in
     `src/lib/nextMeal.test.ts` cover each boundary (9:59, 10:00, 13:59,
     14:00, 19:59, 20:00), skipped empty slots, Snacks never next, nothing
     planned = null.
  4. New `src/lib/expiringList.ts`: one helper that builds the expiring
     list from pantry rows: effective expiry (`expiring.ts`), days left
     against a **household calendar date** (not the server clock), keep
     within a window, urgency (`urgencyFor`), sort by days left then name.
     Pure core plus tests (`expiringList.test.ts`, both timezones safe).
     The Expiring page (`kitchen/expiring/page.tsx`, window 14) and the
     Assistant route (`api/assistant/v1/inventory/expiring/route.ts`,
     window from its query) both use it; each keeps its own output shape
     and on-list lookup. The Assistant route's JSON response must not
     change (same fields, same order).
  5. Shopping read: move the read and sort of `listShoppingItems` into a
     non-assistant lib file (e.g. `src/lib/shoppingRead.ts`) that
     `assistant/shoppingReads.ts` calls; Assistant output unchanged. The
     dashboard's Shopping loader uses it for the Large list (unchecked, in
     the same aisle/category order the Shopping page groups by, first 6
     plus a total count) and keeps the store breakdown for Medium.
  6. `src/lib/dashboardLoaders.ts`: `loadInventorySummary` adds an `out`
     count; a new `loadExpiringWidget(today)` (household date, 14 days,
     count, eat-now count, first 6 rows with name, days left, isEstimate,
     urgency); `loadGrocerySummary` adds the Large list. If the file
     passes 300 lines, put the kitchen loaders in a new
     `src/lib/dashboardKitchenLoaders.ts` instead.
  7. Tests that pin kinds, sizes, labels and the default layout are
     updated to the new truth (`dashboardWidgets.test.ts`,
     `dashboardPicks.test.ts`, the layout and grid tests); add grid tests
     for the strip (both column counts, and a Small after it fills the
     right holes).
- **Boundaries:**
  - May touch: `src/lib/dashboardWidgets.ts`,
  `src/lib/dashboardGrid.ts`, `src/lib/dashboardLoaders.ts`, new
  `src/lib/dashboardKitchenLoaders.ts`, new `src/lib/nextMeal.ts` (+test),
  new `src/lib/expiringList.ts` (+test), new `src/lib/shoppingRead.ts`
  (+test if it has pure parts), `src/lib/expiring.ts`,
  `src/lib/assistant/shoppingReads.ts`,
  `src/app/api/assistant/v1/inventory/expiring/route.ts`,
  `src/app/(app)/kitchen/expiring/page.tsx`,
  `src/components/DashboardWidgetList.tsx` (packer call only),
  `src/app/(app)/(home)/loading.tsx` (packer call only),
  `src/components/DashboardWidgetPreview.tsx` (only the `KIND_ICONS`
  entry for `expiring`, so tsc passes),
  `src/app/(app)/(home)/page.tsx` (only what tsc forces), and the
  dashboard test files under `src/lib/`.
  - Must not touch: `prisma/`, `package.json`, `CLAUDE.md`,
  `STRUCTURE.md`, `DESIGN.md`, `docs/`, `src/components/GroceryList.tsx`,
  `src/components/ExpiringList.tsx`, `src/components/ExpiringRow.tsx`,
  any Server Action file, any other Assistant route.
- **Verification:** `npx tsc --noEmit` 0 errors; `npx eslint .` 0 errors;
  `npm test` all pass; the UTC command from AGENTS.md all pass;
  `git diff --stat`; `wc -l` of every touched file (none over 350 unless
  it already was).
- **Evidence required:** the commands and their summary lines; the test
  names added; proof the Assistant expiring and shopping JSON shapes did
  not change (a test or a before/after of the mapping code); line counts.
- **Done criteria:** all of the above green; one commit, staged by path,
  `git show --stat HEAD` pasted.

### C2 — Kitchen widget tiles, previews and wiring

- **Objective:** each Kitchen widget draws as decisions 297 to 302 and the
  mock (version 2) describe, at every allowed size and style, live, with
  Shopping Large checking off instantly.
- **Work:**
  1. Move the Kitchen cases out of `(home)/page.tsx` (301 lines) into a
     new `src/app/(app)/(home)/KitchenWidgetTile.tsx` that picks the tile
     by kind, size and style; page.tsx only loads (via C1's loaders) and
     calls it. page.tsx must end at or under 300 lines.
  2. Meal plan: Small (next meal via `nextMeal` and `useToday`-style
     browser clock, recipe mark when `recipeId`); Medium (today's 4
     slots, as now); Large Today (today and tomorrow, Tomorrow without
     Snacks if room needs it, no inner scroll); Large Week (Sun to Sat
     dinners, today marked); XL (7 day columns, every meal, today
     highlighted, one row tall at 4 columns; at 2 columns it draws Large
     Week). Data from `loadMealPlans` and `todaysMeals` / `slotsForDay`;
     the week decision stays in the browser (see `TodayMealsTile.tsx`).
     `WeekCard` is not reused: it is the editing card (slot taps); say so
     in the report.
  3. Shopping: Small (big count, "to buy", or "Nothing to buy"); Medium
     (badge "N to buy", one chip per store with its count, chips wrap, no
     scroll); Large (`panel` shape so rows keep their taps; 6 rows of at
     least 44px, checkbox, name, store; tap calls `toggleGroceryItem`
     through `useOptimistic` so the box and the badge count move at once;
     a checked row stays crossed out until reload; "+N more").
  4. Inventory: Small (big stocked number, "stocked", "N low" badge);
     Medium (aside "N stocked", Low / Out / Expiring stat boxes, "Low:"
     names line, one line, ellipsis).
  5. Expiring: Small (count "N soon", top two with a pill: Today, Tomorrow
     or "N days", "~" when estimated); Large (badge "N eat now" when over
     0, groups Eat now / This week / Coming up from `urgencyFor`, up to 6
     rows, "+N more"); empty state words from `KITCHEN_WIDGET_WORDS`.
     Pill colors use the urgency colors the Expiring page already uses.
  6. Customize previews: `DashboardWidgetPreview.tsx` draws the new
     sizes and the Today / Week styles with placeholder shapes, and the
     XL strip at its short shape.
  7. Every size in rem (Text size setting), no px text, no inner scroll,
     light and dark, Lucide icons (Timer or Hourglass for Expiring).
- **Boundaries:**
  - May touch: new `src/app/(app)/(home)/KitchenWidgetTile.tsx`,
  new `src/components/KitchenMealPlanTile.tsx`, new
  `src/components/KitchenShoppingTile.tsx`, new
  `src/components/KitchenExpiringTile.tsx` (each under 350 lines; another
  new kitchen tile file under `src/components/` only if one must split),
  `src/components/TodayMealsTile.tsx`, `src/app/(app)/(home)/page.tsx`,
  `src/components/DashboardWidgetPreview.tsx`,
  `src/components/DashboardTile.tsx` (only if a size needs it),
  `src/lib/dashboardWidgets.ts` (words only), C1's lib files only to fix
  a bug found while wiring (say so).
  - Must not touch: `prisma/`, `package.json`, `CLAUDE.md`,
  `STRUCTURE.md`, `DESIGN.md`, `docs/`, `src/app/actions/groceries.ts`,
  `src/components/GroceryList.tsx`, the Kitchen pages.
- **Verification:** the full Gauntlet (tsc, eslint, npm test, the UTC
  command, `npx next build`); `wc -l` of touched files.
- **Evidence required:** command summaries; line counts; a list of each
  kind, size and style and the component that draws it.
- **Done criteria:** green Gauntlet; one commit staged by path;
  `git show --stat HEAD` pasted. (Fury checks it in the browser at 375,
  390, 820 and 1180 before the gates.)

### C2 amendments (Fury, after C1's report)

- Also may touch: new `src/lib/shoppingOrder.ts` (+ `shoppingOrder.test.ts`):
  move the pure `sortToBuy` out of server-only `shoppingRead.ts` so it has
  a test; `src/lib/shoppingRead.ts` and `src/lib/dashboardLoaders.ts`.
- Inventory Medium's "Expiring" box counts on the household date: switch
  `loadInventorySummary`'s expiring count to `buildExpiringList` (window 3)
  so it agrees with the Expiring widget.

### C1 result

DONE, `fcf7c1c2`, 20 files. tsc 0, eslint 0 errors, npm test 3137 pass,
UTC 3127 pass + 10 skipped. Assistant expiring JSON proven identical
before/after (60 synthetic rows, windows 0/3/14/60, both TZs). The Expiring
page now uses the household date and sorts ties by name. Expiring (Small)
joins the default layout after Shopping (new and reset dashboards only;
saved layouts and the frozen v1 upgrade unchanged).

### F1 — gate pass 1 fixes

- **Objective:** every pass-1 BLOCKER from Captain, Vision and Strange is
  fixed, with the cheap NOTES named here.
- **Work:**
  1. Week order (Vision 1): Large Week and XL build the week as the Monday
     week containing today (`mondayOf` + `mondayWeekViews` or
     `stitchMealWeek` from `mealPlanMondayWeeks.ts`), drawn Monday to Sunday
     through `TRACKING_WEEKDAYS` / `SHORT_DAY_NAMES`, today's index only
     through existing helpers (no inline Monday offset). `todaysMeals` /
     `nextMeal`'s Sunday-row lookup for tomorrow stays.
  2. Leftovers (Vision 2): `logLeftover` in `src/lib/pantryWrites.ts`, when
     given no `expiresAt`, stores household-local midnight of today + days
     (`zoneMidnightInstant(addCalendarDays(calendarDateInZone(new Date(),
     HOUSEHOLD_TIME_ZONE), days), HOUSEHOLD_TIME_ZONE)`, the rule the
     Assistant's `leftovers/route.ts` uses). A TZ=UTC-safe test: logged at
     Denver noon, `buildExpiringList` daysLeft equals days good.
  3. Meal slots (Captain 2): `KitchenMealPlanTile.tsx` uses `MEAL_SLOTS` /
     `MealSlot` from `constants.ts`; one `MAIN_MEALS` constant for the
     three main meals; and `useNowMinute` instead of its own minute clock.
  4. Dormant export (Captain 3): delete `isExpiringWithin` from
     `src/lib/expiring.ts` and its tests in `src/lib/expiring.test.ts`
     (keep `daysUntil`).
  5. Contrast (Strange 1, 2): XL strip non-today day names and empty dashes
     use `text-muted-strong`; the `later` pill in `KitchenExpiringTile.tsx`
     and `ExpiringRow.tsx` line 11 become `bg-surface-2 text-muted-strong`.
  6. Shopping Large rows (Strange 3): `min-h-14`, 6 rows kept; the cell grows.
  7. Expiring Small (Strange 4): each of the two rows stacks the name (full
     width, truncate) over its pill.
  8. Meal plan Small placeholder `Bar` gets `block` (Strange note).
- **Boundaries:**
  - May touch: `src/components/KitchenMealPlanTile.tsx`,
    `src/components/KitchenExpiringTile.tsx`,
    `src/components/KitchenShoppingTile.tsx`, `src/components/ExpiringRow.tsx`
    (line 11 only), `src/lib/pantryWrites.ts` (`logLeftover` only), a test
    for it in `src/lib/` (new or existing pantry writes test),
    `src/lib/expiring.ts`, `src/lib/expiring.test.ts`,
    `src/components/DashboardWidgetPreview.tsx` (only if its week
    placeholders label days).
  - Must not touch: `prisma/`, `package.json`, docs, `CLAUDE.md`, any other
    Server Action or Assistant route.
- **Verification:** full Gauntlet (tsc, eslint, npm test, UTC command,
  `npx next build`); `wc -l` of touched files.
- **Evidence required:** command summaries; the new test names; a note per
  numbered item.
- **Done criteria:** green Gauntlet; one commit staged by path;
  `git show --stat HEAD` pasted.

### C3 — docs (Fury)

`docs/structure/dashboard.md` (registry, new kind, strip shape, Kitchen
tile file), STRUCTURE.md registry lines if they name kinds or sizes,
DESIGN.md only if a gate asks, CLAUDE.md Current status (W5 next) and the
Dashboard bullet if it names tiles.

## Gates

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Captain | BLOCKED | 3: (1) `dashboardGrid.ts` now value-imports the registry, against dashboard.md's "imports only types" line, and the doc's "read only by cellsOf" is false (Preview `shapeOf` reads it): docs amended by Fury; (2) `KitchenMealPlanTile` types meal slot names as strings instead of `MEAL_SLOTS` (constants.ts one source of truth); (3) `isExpiringWithin` lost its last app caller (dormant rule: delete with its tests) | second browser minute clock (use `useNowMinute`); urgency pill colors and group words copy ExpiringRow/ExpiringList (follow-up: one home); `sortToBuy` wording (Fury fixed); two older expiring window checks (named in doc); "Out" defined three times, Low includes Out on the dashboard but not in Winnie's summary; `loadGrocerySummary` reads twice; type-import clause (Fury added); Preview at 320 (split Kitchen bodies on next touch); `KitchenWidgetTile.tsx` exports no `KitchenWidgetTile`; TodayMealsTile still says "Today's meals"; dashboard.md size record (Fury added) |
| 1 | Vision | BLOCKED | 2: (1) Large Week and XL draw Sun to Sat from `sundayOf`, against STRUCTURE.md's mission-99 rule (tracking week Mon to Sun) and the Meal Plan page; on a Wednesday the tile shows last Sunday and drops this Sunday; (2) `logLeftover` stores expiry at server-local (UTC) midnight, so on the household date in-app leftovers read one day early on the Expiring page, the widget and Inventory's count (repro under TZ=UTC) | frozen Shopping rows can toggle a stale row back (root cause: toggle flips, predates W4; follow-up "set checked" action); silent action failure still shows checked; `toBuy` and list from two reads; `sortToBuy` wording; nextMeal, Saturday rollover, strip container query, packer, layouts, tablet all checked clean |
| 1 | Strange | BLOCKED | 4: (1) XL strip day names and empty dashes `text-muted` on `surface-2`/`accent-soft` 4.33:1 light (use `text-muted-strong`); (2) Expiring "Coming up" pill same pair 4.33:1 (also ExpiringRow's `later`, existing); (3) Shopping Large rows 44px, under the 48px list-row floor (Lists tile uses `min-h-14`); (4) Expiring Small names cut to "Stra..." with real data at 375 (stack name over pill) | no chevron on link-shape headers (consistent with DashboardTile, tell Bryce); strip shows 3 meals (matches mock); strip titles truncate at 820; Meal plan Small placeholder `Bar` inline with no height; long-word clip (synthetic only); real data "125 soon", mostly overdue guesses (wording for Bryce); badge amber vs red pills (matches mock); Inventory Low 20px bold passes large-text; Today vs Week previews look alike; week order note. Harness on real dev data (read only), stress and empty sets; 375/390/820/1180, light/dark, Largest text; harness and proxy change removed |
| 2 | Captain | PASS | 0 | all 3 pass-1 blockers resolved (docs amended; MEAL_SLOTS/MAIN_MEALS; isExpiringWithin gone); leftover expiry rule now in `leftoverExpiry` and inline in the Assistant `leftovers/route.ts` (follow-up: take a CalendarDate so both call it); `pantryWrites.ts:245` comment overclaims the route uses the function; `leftoverExpiry` judged not a second zone helper; open follow-ups from pass 1 unchanged |
| 2 | Strange | PASS | 0 | all 4 pass-1 blockers fixed, measured: strip and Coming-up pill 4.74:1 light, Shopping rows 56px, Expiring Small full names on real data; Monday weeks correct on screen incl. the Sunday edge (stress set; real dev data has no plan this week). NOTE: XL placeholder draws 7 bars then shrinks to the one-row strip when the day resolves (1 to 2s in dev); Large Week placeholder slightly short; chevron, "125 soon" wording and strip truncation remain for Bryce |
| 2 | Vision | PASS | 0 | both pass-1 blockers fixed, probed under Denver and UTC: Monday weeks (Wed, Sun, Mon todays; straddling rows; ±8-day window incl. the fall-back night) and leftover expiry (fall-back, spring-forward, 11:59 PM, New Year's Eve); Assistant leftovers route unaffected (always passes its own expiresAt). NOTES: stale "server-local midnight" comments in `actions/pantry.ts` (Fury fixed); pre-F1 leftovers read a day early until used (about a week, no backfill); leftover rule in two places (Captain's follow-up) |

## Delivery

- All gates PASS on pass 2 (Vision, Strange, Captain). Main merged in once
  (big tiles, PR #214) with no conflicts; Gauntlet on the merged branch:
  tsc 0, eslint 0 errors (1 old warning), npm test 3139 pass, UTC 3129 pass
  + 10 skipped, `next build` compiled. No migration.
- Bryce's phone check is in `.avengers/status.md` ("Kitchen widgets").
  It tells him the three departures from the mock: weeks run Monday to
  Sunday (STRUCTURE.md mission-99 rule), no chevron on link-shape headers
  (DashboardTile), and asks about "soon" for overdue guesses.
- Side effects worth knowing: the Expiring page now counts days on the
  household date and sorts ties by name; in-app leftovers now store
  household midnight (leftovers logged before this read a day early until
  used up, about a week, no backfill).
- **Follow-ups (gate notes, not done here):**
  - one home for urgency pill colors and group words (ExpiringRow,
    ExpiringList, KitchenExpiringTile);
  - `leftoverExpiry` takes a CalendarDate so the Assistant leftovers route
    calls it too;
  - "Out" defined three times; dashboard "Low" includes Out, Winnie's does not;
  - `loadGrocerySummary` reads the to-buy rows twice;
  - Shopping toggle flips rather than sets (a stale tile row can re-add an
    item checked on another screen); a "set checked" action would fix both
    screens;
  - XL Meal plan placeholder is taller than the strip it becomes;
  - fold Medium (`TodayMealsTile`, still says "Today's meals" in a comment)
    into `KitchenMealPlanTile`; split Kitchen preview bodies out of
    `DashboardWidgetPreview.tsx` (320); `KitchenWidgetTile.tsx` exports no
    `KitchenWidgetTile`;
  - `GroceryList` adopts `sortToBuy`.
