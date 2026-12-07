# STRUCTURE.md companion: Dashboard

Part of [STRUCTURE.md](../../STRUCTURE.md)'s "One source of truth" list,
cut from it word for word at commit e62056c on 2026-11-09 by mission 59.
Every rule here binds exactly like STRUCTURE.md; a second definition is a
BLOCKER. Each entry continues the headline kept in STRUCTURE.md.

## One source of truth

### The widget registry

The setup checklist card (mission-94) renders above `DashboardWidgetList`, outside the registry and the `notes` slot; its rules are in `family-copies.md`.

`calendar` is first (mission-49,
  decision 237: all four sizes, Large by default, on the tablet).
  `WIDGET_SIZES` / `WIDGET_SIZE_LABELS` are the only size list and size
  names; `DASHBOARD_WIDGET_WORDS` holds the dashboard and Customize words,
  and `CALENDAR_WIDGET_WORDS` the Calendar widget's and its options' words
  (decision 238). A widget's words typed in a component are a BLOCKER.
  `parseDashboardLayout` in `dashboardLayout.ts` is the only reader of the
  stored layout JSON (version 2: a list of widget instances, each
  `{ uid, kind, size, style?, items?, options? }`, so a kind may appear more than once).
  **Options (mission-49):** `src/lib/dashboardWidgetOptions.ts` is the only
  home of each kind's option shape, defaults (`CALENDAR_WIDGET_DEFAULTS`)
  and cleaner (`cleanWidgetOptions`); the parser and `setWidgetOptions`
  both clean through it, so a bad value or a key the kind does not have
  never survives. `calendarOptionsOf(widget)` is the only way to read a
  Calendar widget's options with defaults filled in, and `widgetRowDetail`
  the only Customize second line. `calendar` and `lists` have options; a new
  kind's options are added there, never parsed elsewhere.
  **Lists (mission-109, Quick Lists L4):** the `lists` kind is second in
  `DASHBOARD_WIDGET_KINDS` (sizes s to xl, Large by default, on the tablet).
  Its one option, `{ list }`, is `LISTS_TODO_CHOICE` ("todo") or a list id
  (shape only in the cleaner); `listsOptionsOf(widget)` is the only reader
  and `LISTS_WIDGET_DEFAULTS` the only default. Which list a tile draws is
  decided only by `resolveTileList` in `src/lib/lists/listsTile.ts`: a list
  the viewer cannot see (deleted, or private to someone else, and always for
  the Tablet's private lists) falls back to To-do, so the stored id never
  shows anything by itself. `widgetRowDetail(widget, listName)` gives
  "Large, Hardware store" (the name from `tileListName`). The data comes from
  `loadListsWidget` in `dashboardLoaders.ts`: the viewer's visible lists
  (`loadListsForViewer`), To-do only when a tile shows it
  (`loadTodoForViewer`), and the open items of the chosen lists in one read
  (`loadListTileItems` in `listsRead.ts`, filtered by `visibleListsWhere`).
  The tile's rules and components are in `lists.md`, "The dashboard tile
  (L4)".
  **Kitchen (mission-125, W4):** `todayMeals` (label "Meal plan") and
  `grocery` (label "Shopping") keep their kind ids so saved layouts open
  unchanged; `expiring` is a new kind after `grocery`. `KITCHEN_WIDGET_WORDS`
  in `dashboardWidgets.ts` holds every Kitchen widget word. The registry's
  `xlStrip` flag is the only "Extra large is one row tall" rule, read by
  `cellsOf` in `dashboardGrid.ts` (full width by 1 at 4 columns, 2 by 2 at
  2; the packer takes `{ kind, size }` for that reason) and by `shapeOf` in
  `DashboardWidgetPreview.tsx` (the Customize miniature), nowhere else. `kitchenTileFor` in
  `(home)/KitchenWidgetTile.tsx` is the only place that picks a Kitchen tile
  by kind, size and style (Recipes stays in `page.tsx`). Its data rules have
  one home each: `nextMeal` (`src/lib/nextMeal.ts`, decision 298) is the only
  "next meal" rule; `buildExpiringList` (`src/lib/expiringList.ts`) is the
  only expiring-list builder, on the household date (the Assistant's
  `summary.ts` count and `inventory` route filter predate it and check the
  window themselves), used by the Expiring
  page, the Assistant's `inventory/expiring` route and the dashboard loaders
  (`loadExpiringWidget`, and `loadInventorySummary`'s 3-day count);
  `readShoppingRows` (`src/lib/shoppingRead.ts`) is the only shopping read
  the Assistant uses (its own order: checked, aisle, name) and `readToBuy`
  the dashboard's; `sortToBuy` (`src/lib/shoppingOrder.ts`) is the
  dashboard's aisle order (aisle, then the order added, matching
  `GroceryList`'s grouping, which should adopt it on its next touch). Shopping Large
  checks off through `toggleGroceryItem`, the Shopping page's action.
  **Goals (mission-126, W5):** `goals` (label "Goals", sizes s, m, l,
  default m, on the tablet; no Extra large, decision 306). Medium is
  `GoalsTile` with its own title "Goals this week" (it never reads the
  registry label, decision 308) and `goalsTileFor` its picks rule. Small
  and Large draw through `GoalsWidgetTile.tsx` (server-safe, so in
  `src/components/`); the Customize miniature's Goals body is
  `GoalsWidgetPreview.tsx`. `src/lib/goalsWidget.ts` (pure) is their only
  engine: `goalsWidgetFor` is the only rule for which goals they show (picks
  still in scope in picked order through `inPickedOrder`, else in-scope
  order), the limit and the "+N more" count; `goalWidgetView` is the only
  goal-to-ring-or-row view (kind number, week or none; fraction; labels;
  behind; Together through `goalOwnership`). It imports only
  `dashboardPicks`, `habitsDashboard`, `goalsProgress`, `goals` and
  `goalVocabulary`, never `db` or a `*Read.ts`; the page is its only
  runtime caller. `GOALS_WIDGET_WORDS` in `goalVocabulary.ts` holds every
  Small and Large Goals word (its `behind` is the widget's short form of
  `PACE_LABELS.behind`, not a third wording); a Goals widget word typed in a
  component is a BLOCKER. All three sizes read the one `loadGoalsTile`
  reader, so the tablet sees exactly what Medium sees. The Small ring is a
  second ring drawing beside `HabitRing`; a third pulls both into one
  `ProgressRing`.
  **Page-private tiles:** a dashboard tile that is a server component and
  reads server-only modules lives beside the page in `src/app/(app)/(home)/`
  (`HabitsWidgetTile.tsx`, which takes `limit` from the page), never in
  `src/components/`.
  **Styles (mission-108):** `WIDGET_STYLES` / `WIDGET_STYLE_LABELS` in `dashboardWidgets.ts` are the only style list and style names (decision 289), and each kind's `styles` per size in `DASHBOARD_WIDGETS` (first = that size's default, read through `stylesFor` / `defaultStyle`) is the only "which styles may this widget take" rule. `kindHasStyles(kind)` beside them is the only "does this kind have styles" test (the edit and Add strip heading, decision 292). The parser keeps a stored `style` only when allowed at the snapped size; a v1 upgrade sets none. `widgetStyleOf(widget)` is the only way to read the style a widget draws, and `setWidgetLook` the only edit that sets one (`addWidget` takes one under the same rule). `widgetLookLabel` (in `dashboardWidgetOptions.ts`) is the only "Large, Week" text, used by the gallery and by `widgetRowDetail`; `widgetRowNames` is the only Customize row name: the kind's label, numbered "Habits 2" for a later row whose label and detail match (decision 212), used by the list row, the edit view's title and `SortableList`'s label. `HABIT_WIDGET_WORDS` in `habitVocabulary.ts` holds the Habits styles' words (there because `habitsDashboard.ts` may import only that file).
  **Tablet layouts (mission 112, Who's viewing Build 2; one row per person
  since mission 114):** the Tablet login's layouts live in their own table,
  `TabletDashboardLayout`, never in `UserPreferences.dashboardLayout`, so the
  tablet can never change a phone layout. One row per view: `viewKey`
  `"everyone"` (`TABLET_EVERYONE_LAYOUT_KEY` in `dashboardPicks.ts`, the only
  spelling) for the Everyone view, shared by every device login, and one row
  per person, keyed by their user id with `personId` set (unique, cascades
  with the person); `tabletViewKey(personId)` builds both columns (see "Who's
  viewing lens" below). `layoutFromStore(stored, view)` in `dashboardPicks.ts`
  is the only "stored text, or the default" rule for either table, and
  `kindsForViewer(view)` the only Add list, where `view` is a `DashboardView`
  (`"everyone" | "person"`); only `"everyone"` applies the registry's
  `onTablet` flag, so Habits and Chores never reach the tablet's Everyone
  view. `saveTabletLayout` in `src/app/actions/tabletLayout.ts` is the only
  writer: `tabletMayCustomizeDashboard(role)` (tabletRules.ts) first, then
  the parent PIN step (`tabletCustomizeGate`, then `passPinGate`; mission
  113), then the lens read and the view check (mission 114), then the
  parser, then `layoutForViewer(..., view)` before the upsert.
  `saveDashboardLayout` (`actions/preferences.ts`) keeps refusing the device.
  `DashboardWidgetList` never imports a save action: the page hands in
  `save`, `addableKinds` and `defaultLayout`. `dashboardLayoutGuards.test.ts`
  pins both actions' guard order.
  **Tablet permissions (mission 113, Who's viewing Build 3):** `TabletSettings` (one row, `id` "household", a missing row reads as the defaults) holds `customizeNeedsPin` and `hiddenFaceIds` (mission 114). `tabletSettingsRead.ts` is its only reader and `tabletSettingsWrites.ts` its only writer, called only by `saveTabletCustomizeNeedsPin` and `saveTabletFaces` in `actions/tabletSettings.ts`. `src/lib/tabletGates.ts` is the only answer to whether the tablet may customize or change its permissions and whether it needs the PIN: `tabletCustomizeGate` (through `pinGate`) and `tabletPermissionsGate`. The role answers stay `tabletMay...` helpers in `tabletRules.ts`. Pages compute the gate and hand components a plain `Gate`. Every check goes through `passPinGate` (`parentPinGate.ts`), the same PIN and 5-try lock as Rewards. `checkTabletPin` is the pad's check-only action. The client holds an entered PIN only in React state, as a `TabletUnlock` read through `unlockedPin` (`tabletUnlock.ts`), and sends it with each save; closing the sheet or the screensaver coming on forgets it. The PIN is never stored, logged or returned. `TABLET_PERMISSIONS_WORDS` (`tabletPermissions.ts`) holds every word. `dashboardLayoutGuards.test.ts` and `parentPinGuards.test.ts` pin the guard order.
  **Upgrade rule (mission-43):** a version 1 layout is upgraded on read,
  sized by v1's own pairing rule, so a saved dashboard opens unchanged; the
  v1 insertion rule (mission-29) lives on only inside that upgrade, and runs
  over the frozen `V1_KINDS` (the seven v1 kinds), never
  `DASHBOARD_WIDGET_KINDS`, so an upgrade never adds a kind v1 lacked. A v2
  layout never gets missing kinds inserted: a removed widget stays removed.
  `nextWidgetUid` is the only rule for a new or repaired uid (Add and the
  parser's repair use it). The default layout and the v1 upgrade hold each
  kind once, so they use the bare kind, which is what `nextWidgetUid` gives
  a first instance.
  The grid is 2 columns and 4 from a 45rem container width (the dashboard
  is a wide page, mission-44: see "Wide pages" below), never from `md:`.
  `src/lib/dashboardGrid.ts` (`packWidgets`, `gridAreaVars`) is the only
  placement rule for the grid at 2 and 4 columns; the DOM stays in layout
  order and CSS variables place each cell, never `grid-auto-flow: dense`.
  `src/lib/dashboardLoaders.ts` holds the dashboard's kitchen reads, the Lists widget's read
  (`loadListsWidget`) and
  the Calendar widget's read (`loadCalendarWidget`: events, tasks and
  planned habit days from Denver yesterday through today + 9, one read
  shared by every Calendar widget on the layout), one loader per kind.
  `src/lib/calendarWidget.ts` is the widget's pure engine (the next item,
  a day's items with open before done, caps that drop done items first,
  empty words). It takes `today` and `now` from the browser (`useToday`,
  `useNowMinute`), never the server; it matches events by
  `daysEventCovers`, tasks and habit days by `allDayInstantToLocalDay`, and
  orders events with Schedule's `compareEvents`. The page loads only the kinds on the layout (goals load for
  every signed-in viewer and habits for every view but the tablet's Everyone view, for the
  notes and the pickers).
  **Picks (mission-34, per instance since mission-43):** a widget's optional `items` (only `habits` and
  `goals`, `PICKABLE_WIDGET_IDS`) is checked for shape in the parser and
  for ownership per instance, through `keepOwnPicks` in `src/lib/dashboardPicks.ts`, which also holds
  `picksOf(widget)` (the only way to read a widget's picks), `layoutForViewer` (the
  tablet's Everyone view leaves out kinds whose `onTablet` is false: `habits` and
  `chores`, decision 138, whose "no Customize" half mission 112 retired),
  and the picker's pure rules (`splitPicks`, `togglePick`); the layout
  edits (`addWidget`, `removeWidget`, `setWidgetLook`, `setWidgetItems`,
  `reorderWidgets`) all sit in `dashboardLayout.ts`; `habitsTileFor` (in
  `habitsRead.ts`) and `goalsTileFor` (in `goalsRead.ts`) apply one
  instance's picks to its kind's single load; `isPickableWidget` / `PickableWidgetId` in
  `dashboardWidgets.ts` are the only "which widgets take picks" test; `src/lib/habitsDashboard.ts` the tile row rules (`habitsTileRows`, `choresTileRows`, `pickableHabits`,
  `keepShownRows` (decision 147) and `plannedTodayRows`, the only "which
  rows go on Planned today" rule, which `habitsTileRows` leaves out), `habitStyleRows` (the style tiles' rows), `inPickedOrder` (the one picked-order rule for the Habits tiles and the Small and Large Goals widgets; `weekTodoForGoals` keeps its own order because it returns nothing with no picks, while `inPickedOrder` returns everything; `inPickedOrder` moves to `dashboardPicks.ts` on its next touch), `habitFill` (the only ring and bar fill, decision 286), `habitBarLabel`, `habitBarName` and `HABIT_STYLE_ROWS` (each style's row count); the
  Goals tile's picked list is `weekTodoForGoals` beside `weekTodo` in
  `goalsProgress.ts`. The tiles' data comes from `loadDashboardHabits` in `habitsRead.ts` and `loadGoalsTile` in `goalsRead.ts`; the Habits Week and Week report styles read the Report's own week, `loadHabitReport(viewer, parseReportParams({}, today), today)` in `habitsStatsRead.ts`, loaded once and only when such a widget is on the layout and the viewer is not a device. No third habit reader. A tile with controls inside uses `DashboardTile shape="panel"`
  (DESIGN.md), or `shape="plain"` when it has no header (the Small Habits ring, mission-108: a card that is not a link, its ring button and its link side by side inside); never a link around a button. `habitRowTaps` (in `HabitsTile.tsx`) is the only mapping
  from a Today row's tap to a check action, used by `HabitTodayList`,
  `HabitTileRows`, `HabitRingsTile` and `PlannedTodayCard` for Today rows (`HabitRowView`); `HabitFamilyView`'s
  `dayOf` is the family-row twin (it logs for another person through
  `logForId`); a third copy of the carried-day routing is a BLOCKER. `useHabitTileState` (in `src/components/`, because it imports `StarFlightLayer`) is the one optimistic, held-rows and star-flight state for the tappable Habits tiles (List and Rings), and `HabitTileSheet` in `HabitsTile.tsx` their one failed-save line and hours log sheet; a second copy is a BLOCKER.
  **Dependency direction:** `habitsDashboard.ts` imports only
  `habitVocabulary.ts` and types from `habitsToday.ts`; `dashboardPicks.ts`
  imports only `dashboardLayout.ts` / `dashboardWidgets.ts`; `habitsRead.ts`
  and `goalsRead.ts` may import them, never the reverse. `dashboardGrid.ts`
  imports only `dashboardWidgets.ts` (its types and the registry's `xlStrip`
  flag); `dashboardLoaders.ts` is `server-only` and imported at runtime only
  by the dashboard page (components may `import type` its data shapes).
  `dashboardWidgetOptions.ts` imports only `dashboardWidgets.ts`;
  `dashboardLayout.ts` may import it, never the reverse.
  `src/lib/lists/listsTile.ts` imports only `dashboardWidgetOptions.ts`,
  `listVocabulary.ts` and types from `listLook.ts`; never `db` or a
  `*Read.ts`.
  `calendarWidget.ts` imports only pure calendar and dashboard-vocabulary
  modules (`mealPlanDates`, `calendarDates`, `scheduleWindow`,
  `dashboardWidgets`, types), never `db` or a `*Read.ts`.

**Who's viewing lens (mission 114).** On the wall tablet a face sets the lens
(a cookie, read only in `src/lib/tabletLensRead.ts`, decided by
`src/lib/tabletLens.ts`). The page calls `readTabletLens(user)` once and
`dashboardReaders(user, lens)` once: that object is the only viewer any tile's
loader gets, and `logFor` is whose habit a tap checks (passed to `habitRowTaps`
as `forUserId`; the write still goes through `canLogFor` with the Tablet as the
actor). Three explicit privacy rules keep the person's private things off the
tablet: habits (a `device` actor, `canSeeHabit`), goals (`throughTablet` in
`goals.ts`) and lists (`throughTablet` in `lists/access.ts`). `DashboardView`
(`"everyone" | "person"`) replaces the old boolean: only the tablet's Everyone
view leaves out Habits and Chores; a face keeps them. `tabletViewKey(personId)`
in `dashboardPicks.ts` is the only builder of a `TabletDashboardLayout` row's
`viewKey` and `personId`. `loadDashboardLayoutText` (`dashboardViewRead.ts`) is
the one read of the stored text: a face reads its tablet row, else a read-only
copy of that person's phone layout. `saveTabletLayout` lives in
`src/app/actions/tabletLayout.ts` and reads the lens on the server after the
PIN step; the client never says whose row to write, and nothing under a face
writes `UserPreferences`. Planned today rows show under a face (a planned habit
leaves the Habits tile, so they must show somewhere); `PlannedTodayCard` gets
`logFor` and its taps log for the person with the Tablet's rights. The cards
that act as the person (nudges, shout-outs, plan-the-day) and the setup card
are person notes and never show under a face. `src/lib/tabletFaces.ts` (pure)
holds `TABLET_FACES_WORDS`, `facesFor`, `cleanHiddenFaceIds`, `hiddenAmong`
(the stored hidden ids that still belong to a person, so a deactivated person's
id never blocks a save) and `faceSwitchFailed` (a failed tap's warn line); `loadTabletFaceList` (`tabletLensRead.ts`) is the only
"who has a face" read, and `setTabletViewing` (`actions/tabletViewing.ts`) the
only writer of the lens cookie. Habits privacy under a face rests on
`canSeeHabit`'s grandfathered device rule (the lens actor has `role:
"device"`), while goals and lists have an explicit `throughTablet` flag: when
that device rule moves into `tabletRules.ts`, the lens privacy moves with it
and its tests in `tabletLens.test.ts` must still pass.

**Customize words and the view check (mission 114, C4).** The words that depend
on who is looking come from one pure file, `dashboardAudienceWords.ts`
(`dashboardWordsFor`): a phone keeps today's words (composed from
`DASHBOARD_WIDGET_WORDS`, `HABITS_PICKER_TITLE`, `GOALS_PICKER_TITLE`, which stay
where they are); the tablet says "this dashboard" and, under a face, names the
person ("Customize Emily's dashboard", plus a `sheetNote` line under the sheet
title). The page passes the result to `DashboardWidgetList`, which hands it to the
sheet and the Add view. The page also passes `viewLensId`, the lens id it
rendered (null for Everyone, undefined on a phone). Every tablet save sends it as
the third argument of `saveTabletLayout`, which refuses when it differs from the
lens the server reads (after the lens read, before the write), so a layout edited
under one view never lands in another view's row. On the client the sheet is not
rendered while `useTabletViewing().viewingId` differs from `viewLensId`
(derived, no effect). The "Who's viewing" tick list on `/settings/wall-tablet`
(`TabletFacesSetting`) stores the unticked people through `saveTabletFaces`.
`loadCustomizeGate` (`dashboardViewRead.ts`) holds the Customize PIN gate read.
