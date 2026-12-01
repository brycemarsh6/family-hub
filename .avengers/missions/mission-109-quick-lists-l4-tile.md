# Mission 109: Quick Lists L4, the Lists dashboard tile

**Project:** family-hub (Marshee)
**Status:** BUILDING
**Started:** 2026-11-30 · **Updated:** 2026-11-30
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

## Gates

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|

## Delivery

(not yet)
