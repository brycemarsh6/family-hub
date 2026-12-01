# Mission 109: Quick Lists L4, the Lists dashboard tile

**Project:** family-hub (Marshee)
**Status:** DONE (merged and live 2026-12-01)
**Started:** 2026-11-30 · **Updated:** 2026-12-01
**Branch:** `claude/sharp-banach-bf3178`, cut from `main` at `fd4e7847` (PR 185, Dashboard widgets W3, already merged).
**Plan:** `.avengers/plans/quick-lists-v1.md`, "The dashboard tile (L4)". Mock: https://claude.ai/artifact/Fehu4saGxxM74DrSYqgrwH, board `Tile` ("Dashboard tile sizes").

## Brief

- **Goal:** a new dashboard widget kind `lists` (Small, Medium, Large, Extra
  large; on the Tablet too). Each tile shows To-do or one list, picked per
  widget in Customize. Small: a count. Medium: the first rows, read only.
  Large and Extra large: rows you check off on the tile.
- **Done means:** the plan's L4 line: the tile works in all four sizes on
  phone and iPad; the picker lists only lists the viewer can see; the
  Tablet's tile never shows a private list (proved by a test with a positive
  control). Gates pass, PR merges through the Gauntlet, production checked,
  phone test in `.avengers/status.md`, the Quick Lists plan marked finished.
- **Out of scope:** Winnie access to lists; drag to reorder; a Mine /
  Everyone filter; syncing two tiles that show the same list before the
  server replies; the W3 carry-overs that are not page.tsx's size (gallery
  first dot, shared habit tile state, weekday letter row).

## Two tiles of one kind

Checked: the v2 layout is a list of widget instances and "a kind may appear
more than once" (`docs/structure/dashboard.md`, decision 212 "Habits 2"). So
one dashboard can hold a To-do tile and a list tile. No question needed.

## Decisions (Bryce, 2026-11-30)

Sent to the planning chat as four questions with Fury's picks; Bryce's
answer, relayed word for word by that chat: "Yes to all". So these are
Bryce's decisions, not Hill's.

1. Default layout: `lists` sits right after Calendar, Large, showing To-do.
   This is what the Tablet and any login with no saved layout see. Saved
   layouts do not change.
2. Extra large **list** tile keeps the mock's "New item" line (type, return,
   saves). The To-do tile has none (a task needs its form).
3. Rows: Medium 3, Large 5, Extra large 8, then "+N more". Medium is read
   only (the whole tile opens the list). A checked row stays on the tile,
   struck through, until the page reloads; tapping it again unchecks (list
   items: anyone; tasks: parents, as on `/lists/todo`). Small: To-do shows
   the open count and "N overdue"; a list shows items left.
4. Customize: Add makes a To-do tile; the edit view gets a "Shows" section
   (To-do, then each visible list with its icon circle). Row second line
   "Large, Hardware store".

## Fury's calls (structure)

- **Title color:** the tile header uses the app's normal title color with the
  list's colored icon circle, not the list color as text. The plan's design
  note: small text in `--list-gold` fails 4.5:1. DESIGN.md wins over the mock.
- **The choice is a widget option**, `options.list`: `"todo"` or a list id,
  cleaned in `dashboardWidgetOptions.ts` (the only home of option shapes).
  Default `"todo"`.
- **One fallback rule:** `resolveTileList(choice, visibleIds)` in a new pure
  `src/lib/lists/listsTile.ts`: the id when the viewer can see it, else
  `"todo"`. The page and Customize both use it. Visibility comes only from
  `listsRead.ts` (which filters through `access.ts`), so a private list of
  someone else never reaches the page at all.
- **Reads:** To-do reuses `loadTodoForViewer` (no second task reader). Lists
  reuse `loadListsForViewer` for summaries and the picker; a new
  `loadListTileItems(viewer, ids)` in `listsRead.ts` loads open items for the
  chosen lists, filtered by `visibleListsWhere`. One dashboard loader,
  `loadListsWidget`, in `dashboardLoaders.ts`.
- **Writes:** the existing actions only: `completeTask` / `uncompleteTask`
  (through `useTaskDone`, as `TodoView`), `setItemChecked`, `addItem`. No
  new action.
- **page.tsx is at 298 lines** (cap 300). The Habits case moves to a new
  `HabitsWidgetTile.tsx` (W3's Captain asked for this in W4) so the Lists
  case fits.
- **One round check:** the 24px circle in a 48px target is drawn in
  `TodoRow` and `QuickListItemRow` today; the tile would be a third copy. A
  new `RoundCheck` component is shared by all three.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev uses the Neon `dev` branch. A `DATABASE_URL` whose host is not
  the dev endpoint: stop and say so. No agent edits `.env`.
- `npm run db:seed` / `npm run db:reset` forbidden. No clean or reset script
  for `User`. No migration in this mission.
- The dev branch holds real family data: private.
- Never `git add -A` / `git add .`; stage by path; `git show --stat HEAD`.
- Direct pushes to `main` are blocked; branch, PR, Gauntlet green, merge.
- No agent commits or pushes; Fury does.

## Gauntlet

- `npx tsc --noEmit`
- `npm run lint`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`

## Assembled

- Stark + Vision (always).
- Strange: a new visible tile in four sizes and a Customize section.
- Captain: new files (`listsTile.ts`, `ListsWidgetTile.tsx`,
  `HabitsWidgetTile.tsx`, `RoundCheck.tsx`), a registry change, page.tsx at
  its cap.
- No Banner: Fury read the code inline (registry, options, page, Lists
  readers, To-do view, row components).

## Contracts

### C1: the pure engine (registry, option, tile rules, words)
- **Status:** PENDING
- **Boundaries:** may touch: `src/lib/dashboardWidgets.ts`,
  `src/lib/dashboardWidgetOptions.ts`, `src/lib/dashboardLayout.ts` (only if
  the options type needs it), new `src/lib/lists/listsTile.ts` and
  `src/lib/lists/listsTile.test.ts`, `src/lib/listVocabulary.ts` (new words
  only), the existing tests `src/lib/dashboardWidgets.test.ts`,
  `src/lib/dashboardWidgetOptions.test.ts`, `src/lib/dashboardGrid.test.ts`,
  `src/lib/dashboardLayoutParse.test.ts`, `src/lib/dashboardLayoutEdits.test.ts`,
  `src/lib/dashboardPicks.test.ts` (only expected values that the new
  default layout changes) · must not touch: `src/app/`, `src/components/`,
  `prisma/`, `package.json`, any other `src/lib/` file.
- **Spec:** see the dispatch prompt (copied below when DONE).
- **Verification:** `npm test`, `npx tsc --noEmit` (errors only outside the
  boundary, listed by file).
- **Evidence required:** test counts before and after; tsc error list; line
  counts; `git status --short`.
- **Done criteria:** Fury re-runs `npm test` and reads `listsTile.ts` and
  the options cleaner.

### C2: the tile and the page (reader, loader, tile UI, habits extraction)
- **Status:** PENDING (after C1)
- **Boundaries:** may touch: `src/lib/listsRead.ts`,
  `src/lib/dashboardLoaders.ts`, `src/app/(app)/(home)/page.tsx`, new
  `src/components/ListsWidgetTile.tsx`, new
  `src/components/HabitsWidgetTile.tsx`, new `src/components/RoundCheck.tsx`,
  `src/components/TodoRow.tsx` and `src/components/QuickListItemRow.tsx`
  (swap their circle for `RoundCheck`, nothing else),
  `src/lib/lists/listsTile.ts` and its test (only a missing pure helper),
  `src/lib/listVocabulary.ts` (new words only) · must not touch:
  `src/components/Dashboard*.tsx`, `src/lib/dashboardWidgets.ts`,
  `src/lib/dashboardWidgetOptions.ts`, `src/lib/dashboardLayout.ts`,
  `src/app/actions/`, `prisma/`, `package.json`.
- **Done criteria:** Fury drives the dashboard at 375 and 820 with a tile in
  each size, To-do and a list.

### C3: Customize (Shows picker, row detail)
- **Status:** PENDING (after C1, beside C2)
- **Boundaries:** may touch: `src/components/DashboardWidgetEditor.tsx`,
  `src/components/DashboardCustomizeSheet.tsx`,
  `src/components/DashboardWidgetList.tsx`,
  `src/components/DashboardWidgetPreview.tsx` (a Lists miniature only),
  `src/components/DashboardAddWidget.tsx` (only if the row names need the
  list names) · must not touch: `src/lib/`, `src/app/`, every other
  component, `prisma/`, `package.json`.

### C4: the docs
- **Status:** PENDING (Fury, after the gates' first pass)
- `docs/structure/dashboard.md` (the `lists` kind, its option, the loader,
  `HabitsWidgetTile`), `docs/structure/lists.md` (the tile, `listsTile.ts`,
  `loadListTileItems`), `STRUCTURE.md` / `CLAUDE.md` one line each, DESIGN.md
  `RoundCheck` entry if Strange asks.

## Fury's drive (2026-11-30, 390 wide, dev branch)

Test data: `npm run db:seed-tasks` (5 ZZZ tasks; `db:clean-tasks` removes
them) and a list "zz L4 Hardware store" (10 items) made through the app;
delete it after the gates. Commit C1 to C3: `07d3ecda`.

- Works: Add makes "Lists / Large, To-do"; Shows lists To-do and the test
  list; rows read "Extra large, zz L4 Hardware store"; Large To-do groups
  (Overdue in warn, Today, This week, Later), Medium To-do 3 rows "+1 more",
  Extra large list 8 rows + New item + "+2 more", Small To-do "3, 1 overdue".
- **F-a (decision 3 broken):** a checked row vanishes about a second after
  the tap, on both tiles. The action's `revalidatePath` re-renders the
  page, the server sends the list without the checked item, and the list
  panel (keyed by item ids) resets; the To-do panel drops the completed
  task the same way. Bryce decided a checked row stays struck through
  until the page reloads.
- **F-b:** the Extra large list header said "8 left" with 10 open items:
  the count is of shown rows, not all open items.
- **F-c:** Small list tile draws "9" and "9 left" (the number twice), and
  its two-line name makes it 186px tall beside a 162px Small.

**Boundary amendment (Vision pass 1, item 4):** the C1 dispatch prompt's
may-touch list included `src/lib/dashboardLayoutUpgrade.test.ts` and
`src/lib/dashboard.test.ts`; the C2 prompt allowed splitting the tile into
`src/components/ListsWidgetRows.tsx`. The stubs above were shorter than the
prompts; both files were in bounds as dispatched.

### F1: the fix batch (Vision 1 + Captain 1 + Fury's drive)
- **Status:** DONE. Stark reported 2917 tests (+24). Fury re-ran the
  Gauntlet: tsc 0, lint 0 errors (the old WeeklyPlanSession warning), 2917
  pass in Denver and UTC, build exit 0.
- **Fury's drive (dev, 390 and 820):** tick Sandpaper stays struck 4s after
  the reply, header 9 left to 8 left; untick back to 9; To-do tick stays
  struck in This week, untick clears; a tick and untick at 820; the New item
  draft and focus survive an add's reply; Small list shows its count once.
  **Found (F-d):** an item added on a full tile (more than the row limit)
  shows while saving, then drops into "+N more" when the server confirms it,
  because new items sort last. Goes to F2.
- Hold checked rows on both panels across server re-renders (decision 3),
  keep the New item draft and focus; To-do panel gets `done` like TodoView;
  true "left" count; Small list count once; `HabitsWidgetTile` beside the
  page with `limit` passed in; `LISTS_TODO_CHOICE` in
  `dashboardWidgetOptions.ts`; tile item changes through
  `listItemChanges.ts`; one `ListColorCircle` in `ListIcon.tsx`; `RoundCheck`
  for every round circle (TodoView's New task too); `ListsWidgetRows.tsx`
  renamed `ListsWidgetPanels.tsx`; a privacy test through `canSeeList` with
  the Tablet and a positive control.
- Not taken: `useTodoChecks` (the tile's check sequence now differs from
  TodoView's by the held rows; recorded as a NOTE).

### F2: added items stay on the tile (F-d)
- **Status:** DONE. Stark: 2922 tests (+5). Fury's drive (390, dev): on the
  full Extra large tile, "zz Glue" then "zz Tape measure" typed straight
  after; 5s later both still on the tile, 8 rows, "13 left", "+5 more",
  input empty and focused; ticking "zz Glue" stays struck after the reply.
- **Objective:** an item added on a Large or Extra large list tile stays on
  that tile until reload, and the tile never shows more than its row limit.
- **Boundaries:** may touch `src/lib/lists/listItemChanges.ts` and its test,
  `src/components/ListsWidgetPanels.tsx` (`ListTilePanel` only).
- **Shape:** `holdTileItems` and `tileItemsLeft` take an optional
  `addedHere` set; ids added on the tile are pinned like ticked rows; every
  local change rebuilds through `holdTileItems`, so an add respects the limit.
- **Done criteria:** Fury adds two items in a row on the full Extra large dev
  tile; both stay after the reply, 8 rows, "+N more" and "N left" right.

## Gates

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCKED | 4: (1) decision 3 broken, checked rows vanish (revalidatePath re-renders `/`, panel keyed by item ids remounts; also erases the New item draft and focus) = F-a; (2) To-do panel `serverTasks` lacks `done`, so a done override is never pruned (Tablet shows a task done after a parent unchecks it, until reload); (3) "N left" counts shown rows = F-b; (4) paperwork: `ListsWidgetRows.tsx`, `dashboardLayoutUpgrade.test.ts` not in the mission file's may-touch lists | privacy traced clean (no leak, crafted private id resolves to To-do, Tablet always To-do); done-criterion test only feeds hand-made ids: add one through `canSeeList` with a device viewer and a positive control; fallback correct everywhere; habits extraction identical; RoundCheck DOM identical; saved layouts fine; two tiles can stack two Undo bars; whole open item arrays sent; stale docs listed |
| 1 | Captain | BLOCKED | 3: (1) `HabitsWidgetTile.tsx` in `src/components/` value-imports server-only `habitsRead` (move beside the page, `src/app/(app)/(home)/`); (2) `TODO_CHOICE` in listsTile.ts is a second definition of the Lists option default (define `LISTS_TODO_CHOICE` in dashboardWidgetOptions.ts); (3) `ListTilePanel` writes its own optimistic item changes (route through `listItemChanges.ts`, generic rows, a `confirm` case) | four copies of the filled list-color circle (`ListColorCircle` / `TodoIconCircle` in ListIcon.tsx); `TodoTilePanel` copies TodoView's check sequence (`useTodoChecks`); habits `limit` computed twice; `ListsWidgetRows` name and three list shapes; `RoundCheck` dashed needs no color; preview miniature counts comment; options type per kind later; docs list for C4 (12 items) |
| 2 | Captain | PASS | none (all three pass 1 blockers confirmed fixed) | docs wording fixed by Fury at once: STRUCTURE.md layout-map example (`LoginForm.tsx` is a client component), RoundCheck and ListColorCircle rules narrowed in lists.md, companion size trend (lists.md 172, dashboard.md 114), panels size as total / code, dashboard.md loaders line, a "no fourth held-rows rule" line. Left for a later touch: `listItemChanges.ts` header still describes only L1; a pure `trackAddedHere` and one shared "pending add" predicate; `TODO_COLOR` for the literal "sage" (mostly L3); one duplicate defaults test |
| 2 | Vision | BLOCKED | 1: F2's `change` rebuilds every edit through `holdTileItems`, which drops an unticked row the server does not list yet: tick "a", the reply drops it, untick "a": it vanishes, a cut row slides up, "N left" stays; a failed untick cannot find the row to revert (gone until reload). Worked in F1 | all pass 1 blockers and Captain's three confirmed fixed; privacy intact, the new test truly runs `canSeeList` and `visibleListsWhere`; docs match the code; possible brief double row on a not-full tile when the fresh page lands before `addItem`'s answer (confirm cleans it); pinned adds may pass the row limit (9 adds on a full Extra large show 9 rows; kept on purpose: an add you made stays); a failed add loses the typed text (warn bar only); phone test lacked a list untick and its Tablet line was vacuous (both fixed by Fury); F1 had no written may-touch list; two tiles can show two Undo bars (carried) |
| 1 | Strange | BLOCKED | 1: the Extra large list tile is one full-width column at 820 and 1180 (773 and 1133px wide, 614px tall), against DESIGN.md's Hard rule that a list row keeps about its phone width; the Habits Extra large beside it goes 3 columns. Same in code for an Extra large To-do | measured: every check 48x48, New item 56 tall, Shows rows 56; contrast light body 7.88 / muted 5.38 / warn 5.37, dark 13.68 / 6.12 / 10.53; rem text, Lucide only, titles in normal text colour; semantic pass clean (counts, struck rows always ticked, Overdue in warn, list colour only means "this list"). Notes: Medium peek draws live-looking circles that open the list (Bryce approved circles in board F; his call); Medium To-do drops the overdue signal Small and Large carry; Small list name wraps and stretches its row (taken in F3); Customize miniatures fine; disabled ring 1.7:1 is exempt. DESIGN.md `RoundCheck` entry drafted (Fury added it) |
| 2 | Strange | PASS | none (pass 1 blocker fixed: Extra large list two columns of 358px at 820, 537px at 1180, tile 317px tall, was 614; phones and Large one column on every real device) | untick at 390 keeps the row in place, 11 to 12 left; columns are 537 to 635px at 1180 and 1376, wider than Habits' three 356px columns (optional `@min-[60rem]:grid-cols-3`, Bryce's call); Extra large still shows 8 rows, now only 4 grid rows tall, so it may want 12 to 16 rows (Bryce's content call); To-do in two columns keeps headings with rows, but one group alone fills only the left half; every two-column row has a bottom line (phones drop the last); a second tile of the same list catches up in under a second; the DESIGN.md `RoundCheck` entry matches the code |
| 3 | Vision | PASS | none (pass 2 blocker fixed: simulated untick, failed untick, relist, added row, several rows, last row; nothing lost or doubled) | one F3 leftover, display only: a failed tick's revert is tracked as a user untick, so a row deleted elsewhere (or a tick whose reply is lost) stays pinned unticked and counted in "N left" until reload (fix later: track only user unticks); brief double row on a short list when the fresh page beats `addItem`'s answer (carried); lists.md "Wide tiles" wording (fixed by Fury); To-do grid holds whole groups (a single group fills half); two Undo bars with two tiles (carried); Small title clamp skipped (needs `DashboardTile.tsx`) |

### F3: untick, two columns, Captain's code notes
- **Status:** DONE. Stark: 2927 tests (+6, one duplicate removed). Fury
  re-ran the Gauntlet: tsc 0, lint 0 errors, 2927 pass Denver and UTC,
  build 0. Fury's drive: tick Wall anchors, wait 4s, untick: it stays in
  place, 12 left, +4 more; at 820 the Extra large list is two columns.
  Skipped: the Small title clamp (`DashboardTile`'s title is a plain
  string; needs a `DashboardTile.tsx` change, left as a NOTE).
- Keep a row unticked on the tile in place until the server lists it again
  (Vision 2 blocker); two columns from a 40rem container on the Extra large
  list and To-do panels (Strange 1 blocker); Small list title two lines at
  most; Captain 2 notes: `listItemChanges.ts` header, a pure tracking step
  for `added` / unticked ids, one shared "pending add" predicate, one
  duplicate test removed.
- **May touch:** `src/lib/lists/listItemChanges.ts` and its test,
  `src/components/ListsWidgetPanels.tsx`, `src/components/ListsWidgetTile.tsx`
  (Small title), one duplicate assertion in `dashboardWidgetOptions.test.ts`
  or `listsTile.test.ts`.
- **Done criteria:** Fury ticks, waits for the reply, unticks: the row stays
  in place and "N left" goes back up; at 820 the Extra large list is two
  columns; phones stay one column.

## Delivery

- **Commits:** `07d3ecda` (C1 to C3), `e15b9c16` (F1), `b152c225` (F2 and
  C4 docs), `4549605e` (F3), then the records commit and a sync with
  `origin/main`. Branch `claude/sharp-banach-bf3178`.
- **Gates:** Vision PASS on pass 3, Captain PASS on pass 2, Strange PASS on
  pass 2. Gauntlet at F3: tsc 0, lint 0 errors, 2927 tests pass in Denver
  and UTC, build 0.
- **Dev test data cleaned:** the six test tiles removed from the dev
  login's layout through Customize, "zz L4 Hardware store" deleted through
  the app, `npm run db:clean-tasks` (5 ZZZ tasks, no User rows).
- **Follow-ups (not this PR):** a failed tick's revert should not count as
  a user untick (Vision 3); the Small list title clamp needs a
  `DashboardTile.tsx` title class; Bryce's design calls from Strange:
  ~~Extra large row count (8 now, 4 grid rows on an iPad)~~, three columns at
  1180 like Habits, Medium peek markers, ~~a Medium To-do overdue line~~.
  Struck: Bryce approved both ("Yes, those two."); built in
  `.avengers/missions/mission-110-lists-tile-tweaks.md` (12 rows on Extra
  large, an overdue line on Medium To-do).
- **PR, Gauntlet check, merge and production:** PR 187, merge commit
  `949d3b38`, Gauntlet green, production deploy
  `dpl_3EMMuxMEaX9K47f1AERVDCybBJuU` READY.

