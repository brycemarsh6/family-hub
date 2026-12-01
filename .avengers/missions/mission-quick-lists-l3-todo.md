# Mission: Quick Lists L3, To-do list

**Project:** family-hub (Marshee)
**Status:** DONE (merged and live 2026-11-30)
**Started:** 2026-11-30 · **Updated:** 2026-11-30
**Branch:** `claude/quick-lists-l3-todo`, cut from `main` after L1 (PR 173) and L2 (PR 172) merged.

Plan: `.avengers/plans/quick-lists-v1.md` (source of truth; "Decisions Bryce
made" settled, "Defaults I chose" accepted). Approved mock:
https://claude.ai/artifact/Fehu4saGxxM74DrSYqgrwH (screen A's two top cards,
screen D "To-do"). Hand-over from L2: `taskDays.ts` (`taskOverdueDay`),
`taskVocabulary.ts` (`TASK_DUE_MARK`, `TASK_ANYTIME_LABEL`), TaskForm starts
with "Do it on" ON unless given a prop.

## Brief

- **Goal:** `/lists/todo` shows every open Task in the family, grouped
  Overdue, Today, This week, Later, Anytime, with the person's name under each
  task and a "Due Fri" tag when it has a Hard deadline. Round checkboxes as in
  Lists; checking one runs the existing `completeTask` (the same Task the
  Calendar shows). "Show" reveals tasks finished in the last 7 days. A "New
  task" row opens L2's TaskForm. Lists home gains the two top cards ("To-do"
  with its open count, "Today and overdue" with its count). On iPad landscape
  To-do opens in the right pane like a list.
- **Done means:** the plan's L3 entry: the five groups file every case of
  the overdue rule correctly in Denver and UTC (direct both-time-zones test
  command); checking a task off on the to-do list also checks it on the
  calendar (same `completeTask`, no second write path). Every assembled gate
  passes, the Gauntlet is green, the PR merges, production deploy checked,
  `git log origin/main..HEAD` clean.
- **Out of scope:** list changes beyond the two cards, the dashboard tile
  (L4), repeating tasks, a Mine/Everyone filter, Winnie, any change to who
  may complete or un-complete a task.

## Fury's calls (small rules the plan does not spell out; recorded for Bryce)

1. **Which group a task sits in** (Bryce's decision, 2026-11-30: "Keep the
   rules", relayed by the planning chat). Overdue exactly as the plan's rule:
   `taskOverdueDay(task)` (deadline, else "Do it on" day) is before today.
   Otherwise the task sits in the group of its **soonest day that has not
   passed** ("Do it on" or deadline). So "Do it on today, deadline in three
   weeks" is under Today (you planned it for today), and "Do it on passed,
   deadline Friday" is under This week (the plan's own example).
2. **This week = the next six days after today** (Bryce's decision,
   2026-11-30, same message) (a rolling week), Later =
   seven or more days out. No week-start question, and Saturday's "This
   week" is never empty.
3. **"Today and overdue" card** opens `/lists/todo` at the top: Overdue and
   Today are the first two groups anyway, so no scroll trick is needed.
4. **Done footer** uses L1's words ("3 done · Show") so a list and To-do
   read the same; it counts tasks finished in the last 7 days.
5. **A new task from To-do starts with no day** (Anytime), like Reminders;
   both switches stay one tap away. TaskForm gains a prop for this; Calendar
   is unchanged.
6. **Tapping a task's name opens the Calendar's task sheet**
   (`CalendarTaskSheet`): edit, delete and complete live there once.
8. **A passed "Do it on" day is hidden when the task is not overdue**
   (Bryce's decision, 2026-11-30: "A, hide it", relayed by the planning
   chat). "Do it on" Nov 27 with Hard deadline Friday reads "Bryce · Due
   Fri". An overdue task keeps showing its late date.
7. **A task the viewer may not check** (a kid looking at a parent's task)
   draws its circle disabled; the server guard stays the real gate.

## Danger register

From AGENTS.md (absolute for every agent):
- Local dev uses the Neon `dev` branch only. If a `DATABASE_URL` host is not
  the dev endpoint, stop. Production's string lives only in Vercel.
- Never `npm run db:seed` / `npm run db:reset`. Test data only through the
  scoped `db:seed-tasks` / `db:clean-tasks` scripts (they delete only what
  they made).
- The dev branch holds a real snapshot of family data: private. The dev
  host is `ep-hidden-pine-a6ajzk11-pooler` (recorded in earlier missions);
  any other host means stop.
- Never write a clean/reset script for the `User` table.
- No migration in this mission. Any schema change is out of contract.
- Never `git add -A` / `git add .`; stage by path; `git show --stat HEAD`.
- No direct pushes to `main`: branch, PR, Gauntlet green, merge.
- No new test folder (tests go in `src/lib/lists/`, already globbed).
- Agents never commit or push; Fury does.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts`
- `npm run build`
- CI (the Gauntlet check) also runs Los Angeles, the fresh-database legs, the
  smokes and the record check.

## Assembled

- Stark + Vision (always).
- Strange: a new screen and two new cards a human sees.
- Captain: new lib, reader, route and components; a companion-doc section.
- Banner: out. Fury read the L1/L2 code inline (facts below).

## Shared facts for every contract (Fury's read, 2026-11-30)

- Who sees tasks: every verified login sees every Task (Calendar has no
  per-task privacy; `fetchTasks` needs only a session). Who checks:
  `mayCompleteTask({ canManage, isMine, isTablet })` in
  `src/lib/taskUndoRules.ts` decides what is drawn; `completeTask` /
  `uncompleteTask` in `src/app/actions/tasks.ts` are the real gates. Pages
  derive `canManage = MANAGER_ROLES.includes(user.role)` and
  `isTablet = tabletMayCompleteAnyTask(user.role)` exactly as
  `src/app/(app)/calendar/search/page.tsx` does.
- The one Task select and view mapper: `src/lib/calendarTaskQuery.ts`
  (`CALENDAR_TASK_SELECT`, `toCalendarTaskView`, gives `isMine`). A second
  select is a BLOCKER.
- The optimistic tick and the "Task completed, Undo" bar: `useTaskDone`
  (`src/lib/useTaskDone.ts`) with one `useUndoBar` per screen, exactly as
  `src/components/CalendarSearch.tsx` uses them. The task sheet:
  `src/components/CalendarTaskSheet.tsx`.
- Days: tasks store UTC-midnight instants. Household today:
  `calendarDateInZone(new Date(), HOUSEHOLD_TIME_ZONE)` (`householdDate.ts`,
  `constants.ts`). Compare with `calendarDateFromUtcMidnight`,
  `calendarDaysBetween`, `addCalendarDays`, `utcMidnightInstant`. The briefing
  (`src/lib/briefing.ts` `briefingTasks`) is a worked example.
- Lists layout: `ListsSplit` (`phone="left" | "right"`), `ListsPortal` for
  every sheet and bar, `ListsHome` (has an L3 placeholder comment for the
  cards), the big colored title and round checks in `QuickListView.tsx` /
  `QuickListItemRow.tsx`. Words: `src/lib/listVocabulary.ts` (has `SHOW`,
  `HIDE`, `doneCount`, `DONE`, `UNDO`); task words `src/lib/taskVocabulary.ts`.

## Contracts

### C1 - the to-do rules as one pure, tested file

- **Status:** DONE. Stark: 22 tests, Denver and UTC green (2806 total). tsc was red only from a stale generated Prisma client in the worktree; Fury ran `npx prisma generate`, tsc clean.
- **Objective:** `src/lib/lists/todoGroups.ts` decides a task's to-do group,
  the counts for the two cards, the "done in the last 7 days" filter and the
  row's day words, built on `taskOverdueDay`, tested in Denver and UTC.
- **Boundaries:** may touch: new `src/lib/lists/todoGroups.ts`,
  new `src/lib/lists/todoGroups.test.ts`; (append only):
  `src/lib/listVocabulary.ts`. Must not touch: `src/lib/taskDays.ts`,
  `src/lib/taskVocabulary.ts`, `src/lib/briefing.ts`, `package.json`, any
  component, page or action.
- **Spec:**
  - Pure: imports only `../taskDays`, `../householdDate`,
    `../taskVocabulary`, `../listVocabulary` (words). No `Date.now()`, no
    local-time getters: `today` is a `CalendarDate`, `now` an instant, both
    passed in.
  - `type TodoGroupKey = "overdue" | "today" | "week" | "later" | "anytime"`;
    `TODO_GROUP_ORDER` in that order.
  - `todoGroupOf(task: { dueDate: Date | null; deadline: Date | null }, today)`:
    `taskOverdueDay` null → anytime; before today → overdue; else the
    soonest of `dueDate` / `deadline` that is today or later: 0 days → today,
    1 to 6 → week, 7 or more → later (Fury's calls 1 and 2). Must call
    `taskOverdueDay`, never re-derive it.
  - `groupTodos<T extends {dueDate; deadline; completedAt}>(tasks, today)`:
    open tasks only (`completedAt === null`), returned as
    `{ key, tasks }[]` in `TODO_GROUP_ORDER`, empty groups left out. Inside a
    group: sorted by the day that placed it (overdue: by
    `taskOverdueDay`, oldest first), ties keep input order; anytime keeps
    input order.
  - `todoCounts(tasks, today)`: `{ open, todayAndOverdue }` (open tasks;
    open tasks in overdue or today).
  - `TODO_DONE_WINDOW_DAYS = 7` and `recentlyDone(tasks, now)`: tasks with
    `completedAt` within the last 7 × 24 hours of `now`, newest first.
  - Row words: `todoDayLabel(day: Date /* UTC midnight */, today)` →
    "Today" for today, "Tomorrow" for tomorrow, the short weekday ("Wed") for
    2 to 6 days ahead, else "Sat, Nov 28" (with ", 2027" when not today's
    year). `todoDueTag(day, today)` → "Due today" / "Due tomorrow" / "Due Fri"
    / "Due Sat, Nov 28", built from `TASK_DUE_MARK`.
    `todoRowParts(task, today)` → `{ names: string, doItOn: string | null,
    due: string | null, late: boolean }`: names = the task's people's
    `displayName`s joined ", "; `doItOn` = `todoDayLabel(dueDate)` unless
    `dueDate` is null or is today; `due` = `todoDueTag(deadline)` when a
    deadline is set; `late` = the task is overdue. Takes a task shape with
    `people: { displayName: string }[]`.
  - Words added to `listVocabulary.ts` under a `// Added in L3 (To-do).`
    comment: `TODO_TITLE = "To-do"`, `TODAY_AND_OVERDUE = "Today and
    overdue"`, `TODO_GROUP_LABELS: Record<TodoGroupKey, string>` (Overdue,
    Today, This week, Later, and Anytime = `TASK_ANYTIME_LABEL`),
    `NEW_TASK = "New task"`, `EMPTY_TODO_TITLE = "Nothing to do"`,
    `EMPTY_TODO_BODY = "Tasks from the Calendar show up here."`,
    `openCountLabel(n)` for screen readers ("7 open"). Import the
    `TodoGroupKey` type with `import type` so no cycle runs at load.
  - Tests cover every case of the overdue rule and grouping: no days;
    "Do it on" only (past, today, +1, +6, +7); deadline only (same five);
    both with "Do it on" passed and deadline past / today / ahead; both
    future (soonest wins); deadline before "Do it on" (passed deadline →
    overdue); counts; the 7-day done window edges (exactly 7 days, just
    over); sort order; every word function including the year case. Tests
    build dates with `utcMidnightInstant` and `CalendarDate` only, so they
    mean the same in any `TZ`.
- **Verification:** `npx tsc --noEmit` clean; `npx eslint src/lib/lists
  src/lib/listVocabulary.ts` clean; `npm test` and the Gauntlet's UTC
  command both pass, with the new tests counted in each run.
- **Evidence required:** the test counts from both TZ runs (before vs after),
  the list of test names, the full public API of the file.
- **Done criteria:** Fury re-runs both TZ commands; `grep -n
  taskOverdueDay src/lib/lists/todoGroups.ts` shows it is called.

### C2 - the To-do screen

- **Status:** DONE. Stark: tsc, eslint, both TZ test runs (2806) and build green; `/lists/todo` in the route table. Live screen not loaded by Stark (no sign-in); Strange covers it.
- **Objective:** `/lists/todo` renders the grouped open tasks with round
  checks that run the existing task actions, the task sheet on tap, "N done ·
  Show", and a New task sheet, inside L1's two-pane frame.
- **Boundaries:** may touch: new `src/lib/todoRead.ts`,
  new `src/app/(app)/lists/todo/page.tsx`, new `src/app/(app)/lists/todo/loading.tsx`,
  new `src/components/TodoView.tsx`, new `src/components/TodoRow.tsx`,
  new `src/components/TodoNewTaskSheet.tsx`; (small edits):
  `src/lib/calendarTaskQuery.ts` (append one exported reader using the
  existing select and mapper), `src/components/TaskForm.tsx` (one optional
  prop `startWithNoDay`, default false). Must not touch:
  `src/app/actions/tasks.ts`, `src/lib/taskDays.ts`, `src/lib/useTaskDone.ts`,
  `src/lib/useUndoBar.ts`, `src/components/CalendarTaskSheet.tsx`,
  `src/components/TaskDetailSheet.tsx`, `src/components/ListsHome.tsx`,
  `src/app/(app)/lists/page.tsx`, `src/app/(app)/lists/[id]/page.tsx`,
  `prisma/`, anything in Calendar's pages.
- **Spec:**
  - `calendarTaskQuery.ts`: `getTodoTasks(doneSince: Date, viewerUserId)`
    → `CalendarTaskView[]`, where `completedAt` is null OR `completedAt >=
    doneSince`, ordered `createdAt` asc, through `CALENDAR_TASK_SELECT` and
    `toCalendarTaskView`.
  - `todoRead.ts` (`import "server-only"`): `loadTodoForViewer(viewer:
    { userId })` → `{ today: CalendarDate, groups, done, people }` in ONE
    `Promise.all` (tasks via `getTodoTasks(now − 7 days)`, the roster query
    copied in shape from `calendar/search/page.tsx`: active people plus
    anyone on a task). `today` = household today. `groups` =
    `groupTodos(tasks, today)`, `done` = `recentlyDone(tasks, now)`. Also
    `loadTodoCounts()` → `todoCounts` over open tasks' days only (narrow
    select `dueDate, deadline, completedAt` where `completedAt: null`), for
    C3.
  - Page `/lists/todo`: `requireVerifiedUser()`; `canManage` and
    `isTablet` exactly as the search page; `loadTodoForViewer` and
    `loadListsForViewer` in one `Promise.all`; renders
    `<ListsSplit phone="right" left={h1 "Lists" + <ListsHome …/>}
    right={<TodoView …/>} />` like `lists/[id]/page.tsx` (C3 adds the cards
    and the active state to the left side). `force-dynamic`. `loading.tsx`
    mirrors `lists/[id]/loading.tsx` if it exists, else `lists/loading.tsx`
    with `phone="right"`.
  - `TodoView` (client): a `BackLink` to `/lists` shown on a phone only
    (as `QuickListView` does), the big title `TODO_TITLE` in
    `listColorVar("sage")` with the same h1/h2 split `QuickListView` uses for
    one or two panes; one section per group (heading = `TODO_GROUP_LABELS`,
    the Overdue heading in the warn color); rows; the New task row (a
    dashed circle and "New task", parents and admins only, i.e.
    `canManage`) at the end of the open tasks; then "N done · Show/Hide"
    (only when N > 0) revealing a Done section of `done` rows. Empty (no open
    tasks): `EmptyState` with the two words. One `useUndoBar` and one
    `useTaskDone(serverTasks, { showBar, closeBar, uncomplete:
    uncompleteTask })` over every task shown. Checking: if allowed, call
    `onTaskCompleted(task.id, () => router.refresh())` at once (tick +
    bar), then `completeTask(task.id)`; on `{ error }` call
    `clearTaskDone(task.id)` and show a warn bar with the error; on success
    `router.refresh()`. Un-checking a done row: only when `canManage` (the
    sheet's rule); `uncompleteTask`, then `router.refresh()`, warn bar on
    error. Tapping the row body opens `CalendarTaskSheet` with `refresh`
    = `router.refresh`. Sheets and the bar go through `ListsPortal`.
  - `TodoRow` (client): the `QuickListItemRow` shape (a 24px circle in a
    48px target, `aria-pressed`, `aria-label` = title; checked shows a tick
    on `listColorVar("sage")` AND the title struck through; disabled and
    dimmed when the viewer may not check it, with an `aria-label` that still
    names the task), then a button with the title and one line under it:
    `todoRowParts` joined with " · " (names, then doItOn, then due); `due`
    in semibold; `late` parts in the warn color. No swipe actions. Text in
    rem (Tailwind sizes), never px.
  - `TodoNewTaskSheet`: the house bottom-sheet shape (copy
    `QuickListItemSheet`'s frame), title "New task", Escape and a Close
    button close it, body = `<TaskForm people={active people only}
    currentUserId startWithNoDay onSaved={() => { close; router.refresh() }}
    />`.
  - `TaskForm`: `startWithNoDay` makes a NEW task start with "Do it on"
    OFF; an edit and every existing caller behave exactly as today.
- **Verification:** `npx tsc --noEmit`, `npx eslint .`, both TZ test
  commands, `npm run build` all pass. Start the dev server
  (`preview_start` name from `.claude/launch.json`; dev branch only) and
  load `/lists/todo` as a signed-in parent if a session is available; if
  not, say so and Strange covers it.
- **Evidence required:** command outputs; `git diff --stat`; the diff of
  `TaskForm.tsx` and `calendarTaskQuery.ts`; a list of every call to
  `completeTask` / `uncompleteTask` in the new files.
- **Done criteria:** `grep -rn "db.task" src/lib/todoRead.ts` shows only
  the narrow count select; no new Server Action; Fury re-runs the Gauntlet.

### C3 - the two cards, the left pane and the docs

- **Status:** DONE. Stark: tsc, eslint, both TZ runs (2806), build green; CLAUDE.md 250 lines.
- **Objective:** Lists home shows the "To-do" and "Today and overdue"
  cards above "My lists" on `/lists`, `/lists/[id]` and `/lists/todo`, the
  To-do card marked as open on `/lists/todo`, and the docs say how it works.
- **Boundaries:** may touch: new `src/components/TodoCards.tsx`; (edits):
  `src/components/ListsHome.tsx` (replace the L3 placeholder comment; new
  optional props), `src/app/(app)/lists/page.tsx`,
  `src/app/(app)/lists/[id]/page.tsx`, `src/app/(app)/lists/todo/page.tsx`,
  `src/lib/listVocabulary.ts` (append only), `docs/structure/lists.md`
  (new "To-do (L3)" section), `CLAUDE.md` (the Lists bullet: one line;
  must stay at or under 250 lines, check with wc -l). Must not touch:
  `STRUCTURE.md` (its Quick Lists bullet already points at the companion
  doc), `src/lib/todoRead.ts`, `src/components/TodoView.tsx`,
  `src/components/TodoRow.tsx`, `src/app/actions/tasks.ts`.
- **Spec:** two cards in a 2-column grid (mock screen A): a colored icon
  circle (To-do: `Check` on sage; Today and overdue: `Clock` on brick, both
  via `listColorVar` and the `--list-ink` icon color `QuickListItemRow`
  uses), the count large and bold on the right, the label under it; each
  a `Link` to `/lists/todo`, min height 48px+, a screen-reader name
  that says the count ("To-do, 7 open"). `aria-current="page"` and the soft
  tint `QuickListRow` uses on the To-do card when `/lists/todo` is open (wide
  screen only, as `QuickListRow`). Counts come from `loadTodoCounts()`,
  fetched in each page's existing `Promise.all`. Cards show for every login
  (kids and the Tablet see tasks on the Calendar too). The empty-lists
  state stays under the cards.
- **Verification:** the Gauntlet; CLAUDE.md at or under 250 lines (wc -l).
- **Evidence required:** command outputs, `git diff --stat`, the CLAUDE.md
  line count, the docs diff.
- **Done criteria:** Fury re-runs the Gauntlet and reads the docs diff.

### C4 - pass 1 fix batch: ticks through the wrapper, optimistic un-check, truthful colors, tidy rules
- **Status:** DONE. Stark: tsc, eslint, build green; tests 2809 in Denver, UTC (10 old skips) and LA; `useTaskDone` gains only `markNotDone`.
- **Objective:** clear every pass 1 BLOCKER (Vision 2, Captain 1 code, Strange 2) and take the cheap NOTEs, inside the To-do files.
- **Boundaries:** may touch: `src/components/TodoView.tsx`, `src/components/TodoRow.tsx`, `src/components/TodoCards.tsx`, `src/lib/useTaskDone.ts` (return one more function, nothing else changes), `src/lib/lists/todoGroups.ts`, `src/lib/lists/todoGroups.test.ts`, `src/lib/listVocabulary.ts`, `src/lib/todoRead.ts`, `src/app/(app)/lists/todo/loading.tsx`. Must not touch: `src/app/actions/tasks.ts`, `src/lib/useOptimisticRun.ts`, `src/lib/useUndoBar.ts`, `src/lib/taskDoneOverrides.ts`, `src/components/CalendarTaskSheet.tsx`, `src/components/TaskDetailSheet.tsx`, `src/lib/calendarTaskQuery.ts`, docs, DESIGN.md, STRUCTURE.md, CLAUDE.md (Fury wrote the record amendments).
- **Spec:**
  1. (Captain BLOCKER, Vision BLOCKER 1) `TodoView` `check` and `uncheck` save through `useOptimisticRun`'s `run(null, action, onSuccess, onError)` (read `src/lib/useOptimisticRun.ts` and its callers `ListsHome`, `QuickListView`, `VisionBoard`). The tick stays `useTaskDone`'s and is drawn before `run`. `check`: `onTaskCompleted(task.id, refresh)`, then `run(null, () => completeTask(task.id), refresh, (message) => { clearTaskDone(task.id); fail(message); })`. A thrown network failure must revert the tick and show the wrapper's own `SAVE_FAILED` words; never type that message again.
  2. (Vision BLOCKER 2, Strange BLOCKER 2) Un-check is optimistic: `useTaskDone` also returns `markNotDone(taskId)` (= its existing `setDone(taskId, null)`). `uncheck`: `markNotDone(task.id)`, then `run(null, () => uncompleteTask(task.id), refresh, (message) => { clearTaskDone(task.id); fail(message); })`. Every existing caller of `useTaskDone` keeps working unchanged.
  3. (Strange BLOCKER 1) A checked row never wears the warn color.
  4. (Strange NOTE) Per-part lateness: `todoRowParts` returns `doItOnLate` (the Do it on day has passed AND the task is overdue) and `dueLate` (the deadline has passed) in place of the single `late`; `TodoRow` colors only those parts, and only when not checked. Tests updated.
  5. (Strange NOTE) `TodoCards`: both card links fill the grid row (`h-full`), so the pair stays even at 375.
  6. (Captain NOTEs) In `todoGroups.ts`: the words "Today", "Tomorrow", "Due today", "Due tomorrow" move to `listVocabulary.ts` (for example a `TODO_DAY_WORDS` object), chosen from the day count, never by comparing a label string; the weekday comes from `SHORT_DAY_NAMES[dayOfWeek(date)]` (as `householdDate.ts` does) not `split(",")`; one private overdue check instead of three copies; export `todoDoneSince(now): Date` and use it in both `recentlyDone` and `todoRead.ts` (one instant window, 7 x 24 hours), so `MS_PER_DAY` is not declared again in `todoRead.ts`.
  7. (Captain NOTE) `lists/todo/loading.tsx` becomes a re-export of `../[id]/loading`.
- **Verification:** `npx tsc --noEmit`; `npx eslint .`; `npm test`; the Gauntlet UTC command; the same with `TZ=America/Los_Angeles`; `npm run build`; a Python scan for U+2013/U+2014 in every changed file.
- **Evidence required:** command outputs, `git diff --stat`, the full diff of `useTaskDone.ts`, `TodoView.tsx`'s new check/uncheck code, test counts before and after.
- **Done criteria:** Vision, Captain and Strange pass 2 pass.

### C5 - pass 2 notes: un-check closes its own Undo bar; one-way imports
- **Status:** DONE (4a2d128). Stark: tsc, eslint, build green; Denver 2809, UTC 2799 with 10 old skips, LA 2809.
- **Objective:** a To-do un-check closes that task's "Task completed, Undo" bar (Vision and Captain pass 2 NOTE), and `listVocabulary.ts` and `todoGroups.ts` stop importing each other (Captain pass 2 NOTE).
- **Boundaries:** may touch: `src/components/TodoView.tsx` (the `uncheck` function only), `src/lib/listVocabulary.ts`, `src/lib/lists/todoGroups.ts`. Must not touch: everything else.
- **Spec:** (1) in `uncheck`, call `clearTaskDone(task.id)` immediately before `markNotDone(task.id)` (closes that task's bar through `taskBarFor`; the null override set next still wins), with a one-line comment. (2) Move the `TodoGroupKey` union and `TODO_GROUP_ORDER` into `listVocabulary.ts` beside `TODO_GROUP_LABELS` (the way `habitVocabulary.ts` owns its kinds); `todoGroups.ts` imports them from there and re-exports both names so no importer changes; `listVocabulary.ts` no longer imports `todoGroups.ts` at all.
- **Verification:** the Gauntlet (tsc, eslint, Denver, UTC, LA, build).
- **Evidence required:** the diff, command outputs.
- **Done criteria:** Vision pass 3 PASS.

### C6 - Bryce's call 8: hide a passed "Do it on" day on a task that is not overdue
- **Status:** DONE (711bad5). Stark: tsc, eslint, build green; Denver 2810, UTC 2800 with 10 old skips, LA 2810 (one test added).
- **Objective:** `todoRowParts` leaves out `doItOn` when the "Do it on" day has passed and the task is not overdue.
- **Boundaries:** may touch: `src/lib/lists/todoGroups.ts` (`todoRowParts` only), `src/lib/lists/todoGroups.test.ts`. Must not touch: everything else.
- **Spec:** `doItOn` is null when `dueDate` is null, is today, or has passed while the task is not overdue. An overdue task with a passed "Do it on" day still shows it (and `doItOnLate` stays as now). Update the existing test for "a passed Do it on with a deadline still ahead" to expect no `doItOn`, and keep a test proving an overdue task still shows its passed day.
- **Verification:** the Gauntlet (tsc, eslint, Denver, UTC, LA, build).
- **Evidence required:** the diff, command outputs.
- **Done criteria:** Vision pass 3 PASS (with C5).

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision (2347e63) | BLOCKED | 2: a thrown `completeTask`/`uncompleteTask` (network) is never caught, so a false tick stays; un-check waits on the server (DESIGN.md "reversible state flip must be optimistic"; Fury's C2 spec caused it) | Gauntlet green in Denver, UTC, LA (2806); extra zones for todoGroups; late-evening Denver probe correct; boundaries clean. NOTES: pointer between task-day and to-do docs (taken, A3); done rows keep warn (Strange's blocker); stale today across midnight (as Calendar); redundant count query on /lists/todo (accepted) |
| 1 | Captain (2347e63) | BLOCKED | 2: hand-written tap-and-save shape instead of `useOptimisticRun` (STRUCTURE.md); a fourth `uncompleteTask` importer vs a closed list (doc fixed, A1) | Amendments A1 to A6 written by Fury. NOTES taken into C4: words out of todoGroups, SHORT_DAY_NAMES, one overdue check, `todoDoneSince`, loading re-export. Not taken: rename `getTodoTasks` (naming only). Pending rule A4 (one roster reader) recorded in STRUCTURE.md |
| 2 | Vision (dad9998) | PASS | none | Gauntlet green Denver/UTC/LA (2809); both blockers closed (probes on `settleAction` and the override map); boundary clean. NOTE: un-check leaves the "Task completed" bar up for up to 5s (one line, taken as C5); `useOptimisticRun<never>` uses only the save half (fine) |
| 2 | Captain (dad9998) | PASS | none | Every amendment claim checked. NOTES: `listVocabulary` and `todoGroups` import each other (one edge type-only; recorded debt, see Deliberate leftovers); `markNotDone` doc lines (written by Fury); `doItOnLate` reads `dueDate` for a word color only |
| 2 | Strange (dad9998) | PASS | none | Done rows have no warn (light and dark), un-check flips in 20ms (was 524), only the passed part is amber, 375 cards even (118px). Test tasks made and deleted through the app; search shows none |
| 1 | Strange (2347e63) | BLOCKED | 2: a finished late task keeps amber dates; un-check waits on the server | Every target 48px+, contrast measured light and dark, two panes at 1180, New task starts with no day. NOTES: per-part lateness and `h-full` cards taken into C4; DESIGN.md amendment for the cards' list colors written by Fury; "a passed Do it on next to Due Fri" wording question sent to the planning chat; disabled check only DOM-simulated (kid sign-in goes on Bryce's phone test); Tablet appears in the People picker (existing roster) |
| 3 | Vision (711bad5, C5 and C6) | PASS | none | Gauntlet re-run green Denver/UTC/LA (2810), todoGroups also in Kiritimati; boundaries exact; clear-then-null override probed in four orderings, row always matches the server; C6 table at 10:30 PM Denver matches call 8, a row is never empty. NOTES: CLAUDE.md "to-dos" in Not built yet (fixed at delivery); 4a2d128 mixes C5 code with Fury's records (inert); stale today across midnight and the redundant count query carried forward |

## Handoff log

- 2026-11-30: mission written, branch `claude/quick-lists-l3-todo` from main
  `2b06248`. Next: dispatch C1.
- 2026-11-30: C1 DONE and committed. Next: C2.
- 2026-11-30: C2 DONE and committed. Next: C3.
- 2026-11-30: C3 DONE and committed. Next: Vision, Strange, Captain pass 1.
- 2026-11-30: pass 1 all BLOCKED (ledger). Fury wrote Captain's A1 to A6, the lists.md wording fixes and Strange's DESIGN.md amendment. Next: C4 (one fix batch), then pass 2.
- 2026-11-30: C4 DONE and committed. Next: pass 2, all three gates.
- 2026-11-30: pass 2 all PASS. Fury wrote the `markNotDone` doc lines. Next: C5 (one line), Vision pass 3.
- 2026-11-30: Bryce chose call 8 ("A, hide it") via the planning chat; Fury wrote C6. C5 DONE and committed; paused for Bryce's usage limit.
- 2026-11-30: resumed. Bryce asked for Hill to stand in while away (bypass permissions mode); no call needed Hill. C6 DONE and committed. Vision pass 3 PASS. Next: delivery.

## Delivery

- **Shipped:** PR 183, merged by the planning chat as merge commit
  `00aff59` (Vision pass 3's `711bad5` is in it). No migration. Production
  deploy `dpl_CcC46hpP7QuqJRdwM64B5pU996sb` for `00aff59` READY.
  Delivery records written by the planning chat (the build chat stopped
  before them); Bryce's phone test is in `.avengers/status.md`.
- **Shipped check:** `git log origin/main..origin/claude/quick-lists-l3-todo`
  is empty: every commit on the branch is on `main`.
- **Deliberate leftovers:**
  - `today` is fixed when the page renders; a page left open past midnight shows yesterday's groups until any refresh (same as Calendar).
  - `/lists/todo` runs `loadTodoCounts` although its own data could give the numbers (one small query, accepted).
  - Pending STRUCTURE.md rule A4: one roster reader.
  - Kid-login disabled circle checked only by DOM simulation; real check is on Bryce's phone test.

