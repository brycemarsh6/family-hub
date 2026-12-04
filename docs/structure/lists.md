# Quick Lists structure rules

Part of STRUCTURE.md's One source of truth list: a second definition of
anything here is a BLOCKER. Plan: `.avengers/plans/quick-lists-v1.md`.
L1 built the lists (mission file `mission-quick-lists-l1-lists.md`); the
To-do list (L3) and the dashboard tile (L4) add their sections here.

## Tables

- `QuickList` (name, `color` key, `icon` key, `isPrivate`, `sortOrder`,
  `createdById` SetNull) and `QuickListItem` (`listId` Cascade, `text`,
  `note`, `checkedAt`, `checkedById` SetNull, `sortOrder`, `createdById`
  SetNull). Named so nothing collides with the many "list" words in the
  code. Colors and icons are stored as keys, never a hex or a component
  name.

## Who sees and changes a list

- `src/lib/lists/access.ts` (pure, tested) is the only home of the rule:
  `canSeeList`, `canUsePrivate`, `showsPrivateSwitch`, `mayChangePrivacy`,
  `mayRestorePrivate` and `visibleListsWhere`. A shared list is the whole family's: every
  login, kids and the Tablet included, sees, changes and deletes it. A
  private list is its maker's alone (not admins, not the Tablet, not
  Winnie); with its maker gone (`createdById` null) no one sees it. Only a
  parent or admin may turn Private on, and only on a new list or one they
  made. A second copy of any of these tests, in a page, a component or an
  action, is a BLOCKER.
- Every query in `listsRead.ts` builds its where-clause from
  `visibleListsWhere`; a single list is also checked with `canSeeList`.
  `listWrites.ts` finds one list by id and checks it with `canSeeList`; its
  `MAX_LISTS` count also uses `visibleListsWhere`, so the cap never counts
  someone else's private lists.
- A client component never gets the viewer or a role. The reader adds a
  per-row `canMakePrivate` boolean and each page passes one `canUsePrivate`
  boolean for a new list; the server check (`mayChangePrivacy`) stays the
  real gate.

## Reads, writes and actions

- `src/lib/listsRead.ts` (`server-only`) is the only reader of list rows for screens:
  `loadListsForViewer` (the home's rows with items left) and
  `loadListForViewer` (one list and its items, or null for unknown and
  hidden alike, which the page turns into the same 404) and
  `loadListTileItems` (the dashboard tile's open items for several lists in
  one read, through `visibleListsWhere`, so a hidden id returns nothing).
- `src/lib/listWrites.ts` (`server-only`, no session, no
  `revalidatePath`) is the only writer. Every function takes the viewer
  first and checks the list through `access.ts` before it writes; an
  unknown id and a hidden list answer the same `LIST_NOT_ALLOWED` words,
  so a private list's existence never leaks. Restores (`restoreList`,
  `restoreItems`) treat the snapshot as untrusted: items re-narrowed by
  `src/lib/lists/listSnapshot.ts` (pure, tested), the list's own fields by
  the shared cleaners and narrowers, re-capped, new ids,
  Private only for its own maker (`mayRestorePrivate`). A restore keeps the
  snapshot's maker and checker when those accounts still exist: that only
  records who made or checked something, it never gives anyone a private
  list, so it is not a `validatedPeople` case.
- `src/app/actions/lists.ts` holds one Server Action per write. Each opens
  with `getVerifiedUser()` (guard form a; the Tablet is not refused),
  builds the viewer from the session, calls the write and refreshes
  `/lists` with `revalidatePath("/lists", "layout")`. A Winnie route, when
  it comes, calls the same writes behind its own gate.
- Caps and counts: `src/lib/lists/listRules.ts` (`LIST_NAME_MAX`,
  `ITEM_TEXT_MAX`, `ITEM_NOTE_MAX`, `MAX_LISTS`, `MAX_ITEMS_PER_LIST`, the
  cleaners and `listNameProblem` / `itemTextProblem`, `LIST_ROW_ORDER`,
  `itemsLeft`, `splitItems`, `nextSortOrder`). The screens' optimistic item
  changes and the `temp-` id prefix: `src/lib/lists/listItemChanges.ts`. Colors and icons:
  `src/lib/lists/listLook.ts` (the six color keys and the seven icon keys,
  their narrowers, `listColorVar`); the key-to-Lucide map lives only in
  `src/components/ListIcon.tsx`, which also holds `ListColorCircle` (the
  only filled list-color badge; `ListIconCircle` and `TodoIconCircle` are
  built on it, used by the list rows, the To-do cards, Customize and the
  tile). `RoundCheck` (`src/components/RoundCheck.tsx`) is the only check circle
  on a list item, a To-do row or the Lists tile (and, `dashed`, on the New
  item and New task lines); a second hand-drawn check circle on those rows
  is a BLOCKER. Customize's miniatures are drawings, not checks. Words: `src/lib/listVocabulary.ts`.
- Tests: `src/lib/lists/*.test.ts`, in the test glob in `package.json` and
  in both TZ legs of `.github/workflows/ci.yml`.

## Screens

- `/lists` (`ListsHome`) and `/lists/[id]` (`QuickListView`, with a
  `BackLink` on a phone). Rows: `QuickListRow`, `QuickListItemRow` (which
  also holds the New item line). Sheets: `QuickListSheet` (new and edit,
  one component) and `QuickListItemSheet` (name and note).
- Saves: every save tap goes through the shared `useOptimisticRun`; a failure
  shows a warn bar through its `onError`.
- Undo: the shared `useUndoBar` hook and one `UndoBar` per pane (on a wide
  screen the two panes can each show one). The open list deleted from its
  own page, or from its row in the left pane, is handed to Lists home
  through `src/lib/listUndo.ts` (a tiny client store read with
  `useSyncExternalStore`), which runs the delete and raises the bar, so the
  404 never shows.
- Colors: the `--list-*` token family in `globals.css` (DESIGN.md, Color
  semantics, "List colors"). A list color is never used for small text.

## To-do (L3)

`/lists/todo` shows every open Task in the family, grouped Overdue, Today,
This week, Later and Anytime. It is the Calendar's Task table, not a list:
there is no second table and no second write path.

- **Rules:** `src/lib/lists/todoGroups.ts` (pure, tested in Denver and UTC),
  built on `taskOverdueDay` in `src/lib/taskDays.ts`. It decides the group,
  the counts for the two cards, the 7 day done window and the row words. A
  second copy of the overdue rule is a BLOCKER.
- **Group calls:**
  - A task is Overdue when `taskOverdueDay` (deadline, else "Do it on" day)
    is before today.
  - Otherwise it sits in the group of its soonest day that has not passed.
  - This week is the next six days after today (rolling), Later is seven or
    more days out.
  - The "N done" footer uses the same words as a list and counts tasks
    finished in the last 7 days.
  - A new task from To-do starts with no day (Anytime) through TaskForm's
    `startWithNoDay`; Calendar is unchanged.
  - Tapping a task's name opens the Calendar's `CalendarTaskSheet`, so edit,
    delete and complete live in one place.
  - A passed "Do it on" day is left off the row when the task is not
    overdue ("Bryce · Due Fri", Bryce's decision); an overdue task keeps its
    late date.
  - A task the viewer may not check draws a disabled circle; the server
    guard stays the real gate.
- **Who sees and checks:** Calendar's rule, reused. Every verified login
  sees every Task. `mayCompleteTask` (`src/lib/taskUndoRules.ts`) decides
  what is drawn for an open row; a done row's circle un-checks for parents
  and admins only, as the sheet's Mark not complete. `completeTask` and
  `uncompleteTask` in
  `src/app/actions/tasks.ts` are the gate. Pages derive `canManage` and
  `isTablet` as the Calendar search page does. There is no private task.
- **One select:** `getTodoTasks` in `src/lib/calendarTaskQuery.ts` (open
  tasks plus those done since the window, through `CALENDAR_TASK_SELECT` and
  `toCalendarTaskView`). `src/lib/todoRead.ts` is the reader;
  `loadTodoCounts` uses one narrow select of open tasks' days and people ids
  for the cards.
  A second select that builds a `CalendarTaskView` is a BLOCKER;
  `loadTodoCounts`' narrow select builds none, like `briefingRead.ts`'s.
- **Screens:** `TodoView`, `TodoRow` and `TodoNewTaskSheet` for the pane;
  `TodoCards` for the two cards above "My lists" (To-do and Today and
  overdue, both linking to `/lists/todo`). `ListsHome` takes the cards' data
  (`TodoCardsData`: days, people ids, today, household ids) from each of the
  three pages and marks the To-do card open on `/lists/todo` (soft tint on a
  wide screen only, as `QuickListRow`). `TodoCards` counts on the client.

### People filter (mission 117)

`/lists/todo` has the People filter Habits has. Bryce's six calls:
1. A Filter button beside the title opens Habits' People sheet (the shared
   `FilterButton`, `FilterSheetFrame`, `PeopleFilterSection`; × to close, no
   note). Filled and "Filter · 1" when narrowed.
2. When narrowed, a line under the title: small avatars, "Showing Emily",
   and "Show everyone" (one tap). Words in `listVocabulary.ts`.
3. A task with nobody on it shows under every filter.
4. A task with several people shows if any one is shown.
5. Counts follow the filter: the "N done" footer and both Lists cards (To-do
   and Today and overdue).
6. Calendar's filter button is unchanged.

- **Rule:** `src/lib/lists/todoFilter.ts`, built on `calendarFilter.ts`
  (no second copy of the any-person or nobody rule). **Hook:**
  `src/lib/useTodoFilter.ts`; the page and the cards both call it, so the
  numbers match.
- **The people it lists** are the household (`loadHouseholdPeople`: active,
  no Tablet login, household order). The To-do page reads it once and gives
  it to `TodoView` and to `loadTodoCounts(viewer, household)`; the Lists
  pages call `loadTodoCounts(viewer)`, which reads it itself. The dashboard
  path (`loadTodoForViewer`) reads none. The toggle's starting list (a
  face's "everyone else hidden") is `todoToggleFrom` in `todoFilter.ts`, not
  the hook.
- **Memory:** browser storage only, key `marshee:todo-filter:...` built by
  `peopleFilterKey` (`peopleFilterStore.ts`). Per login on a phone; per face
  on the Tablet. A face with nothing saved starts as just that person;
  Everyone starts with nobody hidden.
- A list the filter empties (but that has open tasks) says "Nothing to do" /
  "Nothing for the people you picked."

## The dashboard tile (L4)

The `lists` dashboard widget shows To-do or one list. Its registry entry,
option and loader are in `dashboard.md` ("Lists (mission-109)").

- **Rules:** `src/lib/lists/listsTile.ts` (pure, tested): `resolveTileList`
  (the only fallback to To-do), `tileListName`, `LISTS_TILE_ROWS` (Medium 3,
  Large 5, Extra large 12), `todoTileRows` / `todoTileCounts` (on
  `todoGroups.ts`, never a second group rule), `showsNewItemLine` (Extra
  large list only) and `holdTodoRows`.
- **Held rows (Bryce's decision 3):** a row checked on the tile stays,
  struck through, until the page reloads; tapping it again unchecks. Every
  action revalidates, so the tile gets fresh props without the row; the
  panels never remount (the list panel is keyed by the list id) and rebuild
  from the fresh props: `holdTileItems` in `listItemChanges.ts` for a list
  (ticked rows, rows added on the tile and rows unticked on the tile stay
  in place until the server agrees; `trackTileChange` is the one step that
  records which ids the tile holds),
  `holdTodoRows` for To-do (a held task is drawn from the To-do `done`).
  `tileItemsLeft` is the only "N left" count. A fourth dashboard tile
  that keeps checked rows on screen reuses `holdTileItems`, `holdTodoRows`
  or the Habits tiles' `keepShownRows`, or consolidates them; it never adds
  a fourth. Item changes go through
  `applyItemChange`, never inline.
- **Wide tiles:** a list or To-do panel whose container is 40rem or wider
  (in practice an Extra large tile on an iPad) uses two columns (DESIGN.md: a row keeps about its phone width).
- **Screens:** `ListsWidgetTile` (server: Small counts, Medium read-only
  rows; Medium To-do shows "N overdue" as the header badge when a task is
  overdue) and `ListsWidgetPanels` (client: the Large and Extra large panels,
  `useTaskDone` for To-do, `useOptimisticRun`, one `UndoBar` in
  `ListsPortal`). Customize's "Shows" section is in `DashboardWidgetEditor`
  and lists only the viewer's visible lists.
- **Privacy:** the picker, the loader and the tile all go through
  `access.ts`; a test in `listsTile.test.ts` runs the Tablet and a parent
  through `canSeeList` and `visibleListsWhere`.
