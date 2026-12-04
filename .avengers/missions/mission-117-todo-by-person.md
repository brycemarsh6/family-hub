# Mission 117: To-do by person (Who's viewing, Build 6)

**Project:** family-hub (Marshee)
**Status:** DELIVERED
**Started:** 2026-12-04 · **Updated:** 2026-12-04
**Plan:** `.avengers/plans/tablet-whos-viewing-v1.md` ("Build 6", the last build)
**Follows:** `.avengers/missions/mission-116-tablet-viewer-filters.md` (filters per face)
**Mock:** https://claude.ai/artifact/H9tDdVVBGiJeSQscMQsMZz, approved by Bryce 2026-12-04 ("Yes, as shown")
**Branch:** `claude/todo-by-person-5058c3`, from `origin/main` a8fd7224

## Brief

- **Goal:** `/lists/todo` gets the People filter Habits has. It narrows the
  open tasks, the done list and the counts. Remembered per login on phones,
  per face on the Tablet.
- **Bryce's six calls (the mock):**
  1. A Filter button beside the To-do title: Habits' People sheet and chips,
     filled in when narrowed, "Filter · 1" (`filterButtonLabel`). Reused, not copied.
  2. When narrowed, a line under the title: small avatars of who is shown,
     "Showing Emily", and "Show everyone" (clears in one tap). New words in
     `src/lib/listVocabulary.ts`.
  3. A task with nobody on it shows under every filter (Calendar's rule).
  4. A task with several people shows if any one is shown (Calendar's rule,
     reused from `src/lib/calendarFilter.ts`).
  5. Counts follow the filter: the "N done" footer and the To-do card on the
     Lists page.
  6. Calendar's filter button is unchanged.
- **From the mock, also built:** when the filter leaves no open task, the
  empty state reads "Nothing to do" / "Nothing for the people you picked."
- **Memory:** per login per device; on the Tablet per face. A face with
  nothing saved starts as just that person; Everyone starts with nobody hidden.
- **Done means:** on `/lists/todo` the filter narrows the list as the mock
  shows, at phone width and iPad landscape; it survives leaving and coming
  back; the counts match the list; Gauntlet green in both time zones.
- **Out of scope:** the dashboard Lists tile's To-do part (stays whole
  family), filtering by list or date, Calendar's filter button, any change
  to Habits' look.

## Danger register

From AGENTS.md, absolute for every agent:
- Never `npm run db:seed` / `npm run db:reset`. No clean or reset script for `User`.
- No migrations (browser storage only).
- The dev branch holds real family data: private. `.env` host checked: dev branch.
- Never `git add -A` / `git add .`; stage by explicit path; `git show --stat HEAD` after.
- Direct pushes to `main` are blocked; branch, PR, Gauntlet, merge.
- Secrets never in git, chat or code.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .` (0 errors)
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`

No new test folder: new tests go in `src/lib/` and `src/lib/lists/`, both already in the glob.

## Assembled

- Stark + Vision (always).
- Strange: a visible change (`/lists/todo`, the Lists cards).
- Captain: a renamed store, new files and extractions from Habits components.
- Banner: out. Fury read the files inline.

## Calls Fury made (structure)

1. **One store for both People filters.** `src/lib/habitsFilterStore.ts`
   becomes `src/lib/peopleFilterStore.ts` (git mv) with an area:
   `peopleFilterKey("habits" | "todo", viewerId, viewingId)` builds
   `marshee:<area>-filter:...`. The Habits keys stay byte-identical (a test
   proves it). A second store file would be a copy.
2. **The To-do rule is one pure file, `src/lib/lists/todoFilter.ts`, built
   on `calendarFilter.ts`:** hidden people = `liveFilter(saved ??
   startingCalendarFilter(...))`; a task shows by `taskPasses`. No second
   copy of the any-person or nobody rule.
3. **The people a To-do filter lists are the household** (`loadHouseholdPeople`:
   active, no Tablet login, household order), so the chips match the mock
   and the faces. A task whose only people are not household people (a
   deactivated person) is never hidden.
4. **The cards count on the client.** `loadTodoCounts` returns the open
   tasks' days and people ids plus today and the household ids; `TodoCards`
   reads the same filter and counts with `todoCounts`. List and cards use
   the same hook and rule, so the numbers match.
5. **Reuse by extraction:** Habits' Filter button becomes `FilterButton`,
   its sheet frame `FilterSheetFrame`, its People chips
   `PeopleFilterSection`. `HabitsBar` and `HabitFilterSheet` use them, so
   Habits looks the same.
6. **Name joining** reuses `weeklyPlanJoinNames`; there are already three
   copies of that helper (briefing, calendar delete, weekly plan). Merging
   them is a follow-up, not this mission.

## Questions sent to the planning chat (2026-12-04)

- Q1: does "Today and overdue" follow the filter too? Fury recommends yes.
- Q2: To-do's sheet: Habits' × and no note (Fury), or the mock's "Done"
  and "Remembered for ..." note? Fury recommends Habits' exactly.
- **Bryce's decisions (2026-12-04, "Yes to both", relayed by the planning chat):**
  Q1 both Lists cards follow the filter ("To-do" and "Today and overdue").
  Q2 the sheet matches Habits exactly: × to close, no note under the chips.
- **Q3 (Strange's pass 1 note, asked after PR 204 opened):** the filtered
  empty state's ✅ reads as "all done". **Bryce (2026-12-04, "Yes, swap it",
  relayed by the planning chat):** show 🔍 only when the filter hides every
  open task; words unchanged; the plain empty state keeps ✅. Shipped as
  follow-up PR 205.

## Contracts

### C1: one People filter store, the To-do rule, the hook and words
- **Status:** DONE
- **Report:** Stark DONE. tsc 0; eslint 0 errors (1 old warning, WeeklyPlanSession.tsx); Denver 3039 pass; UTC 3029 pass + 10 skipped; build 0. Renames by git mv. Notes: `todoTaskShown` casts to `Pick<CalendarTaskView, "people">` because `taskPasses` is typed wider than it reads (calendarFilter.ts was off limits); the change event is now `marshee:people-filter-changed` (in-page only, nothing stored). Fury re-ran tsc and both test runs: same counts.
- **Objective:** the pure rule, the storage and the words To-do's filter
  needs, tested, with Habits unchanged.
- **Boundaries:**
  - may touch: `src/lib/habitsFilterStore.ts` (git mv to
    `src/lib/peopleFilterStore.ts`), `src/lib/habitsFilterStore.test.ts`
    (git mv to `src/lib/peopleFilterStore.test.ts`),
    `src/components/HabitsDayView.tsx` (the import and hook call only), new
    `src/lib/lists/todoFilter.ts` and `src/lib/lists/todoFilter.test.ts`, new
    `src/lib/useTodoFilter.ts`, `src/lib/listVocabulary.ts` (new words only),
    `docs/structure/habits-filter.md`, `STRUCTURE.md` (the one "Habits
    filter's remembered People" bullet only).
  - must not touch: `calendarFilter.ts`, `calendarFilterStore.ts`,
    `tabletLens.ts`, `todoGroups.ts`, `todoRead.ts`, any page or other
    component, `prisma/`, `package.json`, `CLAUDE.md`, `DESIGN.md`.
- **What to build:**
  1. `peopleFilterStore.ts`: `export type PeopleFilterArea = "habits" | "todo"`.
     `peopleFilterKey(area, viewerId, viewingId)`:
     `marshee:${area}-filter:${viewerId ?? "device"}` plus
     `:viewing:${viewingId}` under a face. The ONLY key builder.
     `parseStoredHiddenPeople`, `readStoredHiddenPeople`,
     `hiddenPeopleToStore` unchanged. Cache and every storage call keyed by
     the full key. `usePeopleFilter(area, viewerId, viewingId)` returns
     `[string[] | null, set]` with today's semantics (null = nothing saved
     under a face). One change event is fine (the cache is per key). Drop
     `habitsFilterKey` / `useHabitsHiddenPeople` (callers updated). File
     comment says it serves Habits (mission 111) and To-do (mission 117).
  2. `HabitsDayView.tsx`: import from the new file, call
     `usePeopleFilter("habits", viewerId, viewingId)`. Nothing else.
  3. `todoFilter.ts` (pure, imports `calendarFilter.ts` only plus types):
     - `todoHiddenPeople(saved: readonly string[] | null, viewingId: string | null, personIds: readonly string[]): string[]`
       = `liveFilter(saved === null ? startingCalendarFilter(personIds, viewingId) : { hiddenPeople: [...saved], hiddenCalendars: [] }, [...personIds], []).hiddenPeople`.
     - `todoTaskShown(task: { people: { userId: string }[] }, hidden: readonly string[]): boolean`
       = `taskPasses(task, { hiddenPeople: [...hidden], hiddenCalendars: [] })`.
     - `filterTodoGroups<T>(groups: { key; tasks: T[] }[], hidden)`: tasks
       filtered by `todoTaskShown`, empty groups dropped, order kept; the same
       array when `hidden` is empty.
     - `filterTodoTasks<T>(tasks: T[], hidden)`: the same for a flat list (done).
     - `todoFilterCount(hidden): 0 | 1` (1 when anyone is hidden, as Habits
       counts the People group).
     - `todoShownPeople<P extends { id: string }>(people: readonly P[], hidden): P[]`
       (order kept) for the "Showing" line.
     - `todoToggleHidden(current: readonly string[], id): string[]`, built on
       `toggleHiddenPerson` from `calendarFilter.ts`.
     - `TodoCountTask = { dueDate: Date | null; deadline: Date | null; completedAt: Date | null; people: { userId: string }[] }`
       and `filteredTodoCounts(tasks: TodoCountTask[], today, hidden)` =
       `todoCounts(filterTodoTasks(tasks, hidden), today)` (imports
       `todoCounts` from `./todoGroups`).
  4. `useTodoFilter.ts` ("use client"):
     `useTodoFilter(viewerId: string, viewingId: string | null, personIds: readonly string[])`
     returns `{ hidden: string[]; count: number; toggle(id): void; showEveryone(): void }`.
     `hidden` = `todoHiddenPeople(saved, viewingId, personIds)` (memoised);
     `toggle` writes `todoToggleHidden(saved ?? starting list, id)` where the
     starting list is `startingCalendarFilter(personIds, viewingId).hiddenPeople`
     (the toggle starts from the effective list, as Build 5);
     `showEveryone` writes `[]` (under a face that is written; under
     Everyone the key is removed).
  5. `listVocabulary.ts` (new words only): `SHOWING = "Showing"`,
     `SHOW_EVERYONE = "Show everyone"`, `SHOWING_NOBODY = "nobody"`,
     `EMPTY_TODO_FILTERED_BODY = "Nothing for the people you picked."`,
     `todoShowingNames(names: readonly string[]): string` =
     `weeklyPlanJoinNames(names)` or `SHOWING_NOBODY` when empty.
  6. Docs: `habits-filter.md` names the new file and key builder;
     STRUCTURE.md's bullet becomes "The People filters' remembered hidden
     people (Habits mission 111, To-do mission 117): the key is built only by
     `peopleFilterKey` in `src/lib/peopleFilterStore.ts` (rules in
     `docs/structure/habits-filter.md` and `docs/structure/lists.md`)."
- **Tests** (`todoFilter.test.ts`, and the moved store test):
  - Habits keys byte-identical: `peopleFilterKey("habits","u1",null) === "marshee:habits-filter:u1"`,
    with a face `"marshee:habits-filter:u1:viewing:p1"`, no login `"marshee:habits-filter:device"`.
  - To-do keys `marshee:todo-filter:u1` and `...:viewing:p1`, different from Habits'.
  - Every existing store test still passes (renamed calls only).
  - `todoHiddenPeople`: Everyone nothing saved = []; face nothing saved =
    everyone but the face; saved [] under a face = []; a saved id not in
    `personIds` is dropped; a face not in `personIds` hides everyone.
  - `todoTaskShown`: nobody on it shows with everyone hidden; several
    people shows if any is shown; hidden when all its people are hidden; a
    person not in `personIds` (never hidden by the live rule) shows.
  - `filterTodoGroups` drops an emptied group and keeps order; `filteredTodoCounts`
    on a mix (positive control: empty hidden equals `todoCounts`).
  - `todoToggleHidden` adds and removes; `todoShowingNames` for 0, 1, 2, 3 names.
- **Verification:** the Gauntlet (tsc, eslint, both test runs, build);
  `grep -rn "habits-filter:\|todo-filter:" src` shows the strings only in
  `peopleFilterStore.ts` and tests; `grep -rn "habitsFilterStore\|useHabitsHiddenPeople\|habitsFilterKey" src docs STRUCTURE.md` empty;
  `wc -l` on every touched file.
- **Evidence required:** command outputs with test counts; the two greps;
  `git diff --stat`; confirmation `git mv` was used (`git status` shows renames).
- **Done criteria:** Fury re-runs tsc and both test runs green; Habits
  keys byte-identical; no filter predicate outside `calendarFilter.ts`.

### C2: the To-do page, the cards and the shared Habits pieces
- **Status:** DONE
- **Report:** Stark DONE. tsc 0; eslint 0 errors (1 old warning); Denver 3039 pass; UTC 3029 pass + 10 skipped; build 0. Habits markup moved verbatim (checked by diff, not rendered). Notes: `TodoCards` and `ListsHome` type-import `TodoCardsData` from the server-only `todoRead.ts` (erased); `loadTodoForViewer` is also called by `dashboardLoaders.ts`, which now makes one extra household read it ignores.
- **Fury's preview check (dev branch, parent login, `db:seed-tasks` data):** phone 375 wide: Filter opens Habits' sheet (× , no note); hiding all but Emily shows "Filter · 1", "Showing Emily · Show everyone", her two tasks (one shared with Ledger), "1 done" (a Bryce and Emily task); `/lists` cards read 2 and 1, matching; leaving and coming back keeps the filter (`marshee:todo-filter:<id>` written, the habits key untouched); hiding everyone gives "Showing nobody" and "Nothing for the people you picked." with no done line; Show everyone restores everything and removes the key. iPad landscape 1180x820: the cards beside the list follow each tap; four overlapping avatars, "Showing Emily, Ledger, Eleanor and Lucy". Not covered by the seed: a task with nobody on it (unit tested).
- **Objective:** `/lists/todo` shows the Filter button, the Showing line and
  the filtered list as the mock does; the Lists cards count what the filter shows.
- **Boundaries:**
  - may touch: `src/lib/todoRead.ts`, `src/app/(app)/lists/page.tsx`,
    `src/app/(app)/lists/[id]/page.tsx`, `src/app/(app)/lists/todo/page.tsx`,
    `src/components/ListsHome.tsx` (the `todoCounts` prop type and the
    `TodoCards` call only), `src/components/TodoCards.tsx`,
    `src/components/TodoView.tsx`, `src/components/HabitsBar.tsx` (the
    Filter button becomes `FilterButton`, nothing else),
    `src/components/HabitFilterSheet.tsx` (frame and People section become
    the shared pieces, nothing else), new `src/components/FilterButton.tsx`,
    `src/components/FilterSheetFrame.tsx`, `src/components/PeopleFilterSection.tsx`;
    docs `docs/structure/lists.md`, `STRUCTURE.md` (the `loadTodoCounts`
    sentence in the `calendarTaskQuery.ts` bullet only).
  - must not touch: C1's files except to import them, `calendarFilter.ts`,
    `todoGroups.ts`, `ListsWidgetPanels.tsx` and every dashboard file,
    `CalendarFilterSheet.tsx`, `CalendarHeader.tsx`, `prisma/`,
    `package.json`, `CLAUDE.md`, `DESIGN.md`.
- **What to build:**
  1. Shared pieces, moved out of Habits with the SAME markup and classes
     (Habits must look and behave exactly as before):
     - `FilterButton({ count, onClick })`: HabitsBar's button (ListFilter
       icon, `filterButtonLabel(count)`, filled when `count > 0`).
     - `FilterSheetFrame({ title, onClose, children })`: HabitFilterSheet's
       Escape listener, backdrop, dialog (`aria-label={title}`) and header
       with the × close.
     - `PeopleFilterSection({ people, hiddenPeople, onTogglePerson })`: the
       People `<section>` with its heading and chips. `FilterPerson` type
       moves here (HabitFilterSheet re-exports nothing new; update imports).
  2. `todoRead.ts`: `loadTodoForViewer` also returns `filterPeople`
     (`loadHouseholdPeople()`, same `Promise.all`). `loadTodoCounts(viewer: { userId })`
     returns `TodoCardsData = { viewerId; today: CalendarDate; tasks: TodoCountTask[]; personIds: string[] }`:
     open tasks with `dueDate, deadline, completedAt, people: { select: { userId: true } }`
     (still a narrow select that builds no `CalendarTaskView`) and the
     household ids from `loadHouseholdPeople()`.
  3. The three pages call `loadTodoCounts(viewer)`; the To-do page passes
     `filterPeople` to `TodoView`.
  4. `ListsHome`: `todoCounts: TodoCardsData`, passed whole to `TodoCards`.
  5. `TodoCards`: reads the face (`useTabletViewing()?.viewingId ?? null`),
     `useTodoFilter(data.viewerId, viewingId, data.personIds)`, and shows
     `filteredTodoCounts(data.tasks, data.today, hidden)` for BOTH numbers
     (Bryce, Q1).
  6. `TodoView` (new prop `filterPeople: HouseholdPerson[]`):
     - face from `useTabletViewing()`, filter from `useTodoFilter(currentUserId, viewingId, ids)`.
     - Title row: the existing h1 / h2 pair and, at the right, `FilterButton`
       with `todoFilterCount(hidden)`. No button when `filterPeople` is empty.
     - When `hidden.length > 0`, under the title: a `rounded-2xl border
       border-line bg-surface` row: up to 4 overlapping `AvatarBadge`s
       (size 28, a 2px surface ring) of `todoShownPeople`, then
       "Showing **names**" (`SHOWING`, `todoShowingNames`, names in
       `text-fg`, rest `text-sm text-muted`), then a "Show everyone"
       button at the right (`min-h-11`, `text-accent font-semibold`) that
       calls `showEveryone`.
     - Groups through `filterTodoGroups`, done through `filterTodoTasks`;
       open count, "N done" and Show/Hide follow the filtered lists.
     - Empty state: `EMPTY_TODO_TITLE` with `EMPTY_TODO_FILTERED_BODY` when
       the filter emptied a list that has open tasks, else `EMPTY_TODO_BODY`.
     - The sheet: in `ListsPortal`, `FilterSheetFrame` titled
       `HABIT_FILTER_LABELS.title` holding `PeopleFilterSection`, nothing else: × to close, no note (Bryce, Q2).
  7. Docs: `lists.md` To-do section gains "People filter (mission 117)":
     the six calls, the store key, the household list, the two files that
     hold the rule and the hook, Everyone / face memory. STRUCTURE.md's
     `loadTodoCounts` sentence says it reads days and people ids.
- **Verification:** the Gauntlet; `wc -l` on every touched file; a grep that
  no filter predicate (`.people.some`, `hiddenPeople.includes`) was added
  outside `calendarFilter.ts`.
- **Evidence required:** command outputs with counts; `git diff --stat`;
  the HabitsBar and HabitFilterSheet rendered markup unchanged (Stark says
  how he checked).
- **Done criteria:** Fury checks the page in the preview at phone width and
  iPad landscape as a parent login on the dev database.

### F1: pass 1 fixes (Vision, Captain, Strange)
- **Status:** DONE
- **Report:** Stark DONE. tsc 0; eslint 0 errors (1 old warning); Denver 3042 pass; UTC 3032 pass + 10 skipped; build 0. `includes` gone from todoFilter.ts; one `loadHouseholdPeople()` per `/lists/todo` (the page reads it in its `Promise.all`, then awaits `loadTodoCounts(viewer, household)`, one small extra round trip); none on the dashboard path. 3 new `todoToggleFrom` tests. Left as noted: PeopleFilterSection's chip on/off check (moved Habits code). Fury's preview at 375: "Showing Emily, Ledger, Eleanor and Lucy" on two lines, Show everyone below at the right.
- **Objective:** clear the two BLOCKERS and take the cheap notes in one batch.
- **Boundaries:**
  - may touch: `src/lib/lists/todoFilter.ts`, `src/lib/lists/todoFilter.test.ts`,
    `src/lib/useTodoFilter.ts`, `src/lib/todoRead.ts`,
    `src/app/(app)/lists/todo/page.tsx`, `src/components/TodoView.tsx`,
    `src/components/PeopleFilterSection.tsx`, `src/components/HabitFilterSheet.tsx`
    (only to import the shared group label), `docs/structure/lists.md`,
    `docs/structure/habits.md` (the Habits filter bullet only),
    `STRUCTURE.md` (the companion trend list line only).
  - must not touch: everything else, above all `calendarFilter.ts`,
    `peopleFilterStore.ts`, the dashboard files, `prisma/`, `package.json`.
- **What to build:**
  1. (BLOCKER, Vision + Captain) `todoFilter.ts`: one private
     `asFilter(hidden): CalendarFilter` (`{ hiddenPeople: [...hidden], hiddenCalendars: [] }`)
     used by `todoTaskShown`, `todoToggleHidden` and `todoShownPeople`;
     `todoShownPeople` filters with `isPersonShown(asFilter(hidden), person.id)`.
     No `.includes` left in the file.
  2. (Captain) the toggle's starting list moves out of the hook: a pure
     `todoToggleFrom(saved: readonly string[] | null, viewingId, personIds, id): string[]`
     in `todoFilter.ts` (= `todoToggleHidden(saved ?? startingCalendarFilter(personIds, viewingId).hiddenPeople, id)`),
     tested (Everyone nothing saved; a face nothing saved, tapping another
     person shows them; a face with something saved). `useTodoFilter`
     only wires.
  3. (Captain) one household read: take `filterPeople` out of `TodoScreen`
     and `loadTodoForViewer` (the dashboard then reads nothing extra).
     `loadTodoCounts(viewer, household?: HouseholdPerson[])` uses the list it
     is given, else reads it. The To-do page reads `loadHouseholdPeople()`
     once in its `Promise.all`... and passes it to both: since
     `loadTodoCounts` runs in the same `Promise.all`, give the page a
     two-step shape only if needed; simplest is the page awaits
     `loadHouseholdPeople()` in the `Promise.all` with `loadTodoForViewer`
     and `loadListsForViewer`, then calls `loadTodoCounts(viewer, household)`
     (one extra small round trip is fine) OR keep it parallel by passing
     nothing and accept two reads; choose the version with ONE household
     read on `/lists/todo` and say which.
  4. (Strange BLOCKER) `TodoView.tsx` Showing row: outer div
     `flex flex-wrap items-center gap-x-3 gap-y-1`; the `<p>`
     `min-w-[8rem] flex-1`; the Show everyone button gains `ml-auto`.
  5. (Strange note) render the avatar `<span>` only when someone is shown.
  6. (Captain note) export the People group heading class from
     `PeopleFilterSection.tsx` (for example `FILTER_GROUP_LABEL`) and have
     `HabitFilterSheet.tsx` import it instead of its own `GROUP_LABEL`
     (same string, same look).
  7. Docs: `lists.md` (where the household list is read; `todoToggleFrom`);
     `habits.md`'s filter bullet made true, descriptive only: the Filter
     pill is `FilterButton.tsx`, the sheet frame `FilterSheetFrame.tsx`, the
     People chips `PeopleFilterSection.tsx`, shared by Habits and To-do
     (mission 117; Calendar keeps its own circle and sheet);
     `HabitFilterSheet.tsx` is Habits' sheet and draws each chip's on/off
     state through `PeopleFilterSection`. Add no new "only" or BLOCKER
     rule (that needs Bryce). STRUCTURE.md trend list: append
     "2026-12-04 (mission-117) `lists.md` N (was 177)" with the real count.
- **Verification:** the Gauntlet; `grep -n "includes" src/lib/lists/todoFilter.ts` empty;
  `grep -n "loadHouseholdPeople" src/lib/todoRead.ts "src/app/(app)/lists/todo/page.tsx"`;
  `wc -l` on touched files.
- **Evidence required:** outputs with counts; the greps; `git diff --stat`.
- **Done criteria:** Fury re-runs and checks the Showing row at 375 in the preview; Vision, Captain and Strange pass 2.

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCKED | 1 | Gauntlet re-run green (tsc 0; eslint 0 errors, 1 old warning; Denver 3039; UTC 3029 + 10 skipped; build 0). Boundaries clean, renames are renames, Habits keys byte-identical, hydration safe, dashboard tile unchanged, 10 scratch mutations all caught. BLOCKER: `todoShownPeople` (todoFilter.ts:67) inlines the shown check instead of `isPersonShown` (calendar-filter.md: a second copy is a BLOCKER). Notes: PeopleFilterSection's chip check is the same inline test (moved from Habits); the dashboard's `loadTodoForViewer` call makes one ignored household read; `/lists/todo` reads the household twice; `useTodoFilter` has no unit test and the face path was not run in a browser; Everyone with a saved filter paints whole then narrows (as Habits); the `taskPasses` cast. |
| 1 | Captain | BLOCKED | 1 | Same BLOCKER as Vision (`todoShownPeople` inline check; STRUCTURE.md:317). Placement, sizes, dependency direction, naming, Habits markup all fine. Notes: move the household read out of `loadTodoForViewer` into the To-do page and reuse it for the counts (one read, none on the dashboard); `habits.md` 285-288 now half true about the filter pieces; record `lists.md` in the companion trend list; the `taskPasses` cast (follow-up); the toggle's starting list is a rule in a hook (move to pure); `GROUP_LABEL` style now in two files; `loadTodoCounts` / `todoCounts` names now carry more than counts (next touch); type imports from server-only `todoRead.ts` are allowed; three join-names copies (log a follow-up); shared filter words still in `habitVocabulary.ts`; `TodoView.tsx` 287 (split the Showing row if it grows). |
| 1 | Strange | BLOCKED | 1 | Matches the mock and Q1/Q2 at 375 and 1180, light and dark; Habits unchanged; 44px targets, rem text; counts and Showing names true; To-do and Habits keys separate. BLOCKER: at 375 the Showing names get an 84px column ("Emily, / Ledger, / Eleanor and / Lucy" on 5 lines); the mock's row wraps the button below instead. Notes: "Showing nobody" has an empty avatar span plus a gap; the ✅ on the filtered empty state reads as "all done" (Bryce's call); server paints the whole list and counts before hydration (as Habits); the Lists page on a phone does not say its cards are narrowed (call 5 holds); faces judged from code, fine; AvatarBadge sizes in px (older). |

| 2 | Vision | PASS | 0 | Gauntlet re-run green (tsc 0; eslint 0 errors, 1 old warning; Denver 3042; UTC 3032 + 10 skipped; build 0). Blocker cleared; F1 inside its boundaries; one household read on `/lists/todo`, none on the dashboard; `todoToggleFrom` matches the old hook. Notes: the counts' query now runs after the first `Promise.all` (the allowed extra round trip); PeopleFilterSection's chip check carried over. |
| 2 | Captain | PASS | 0 | Blocker cleared (`isPersonShown` through one `asFilter`); every doc and STRUCTURE.md line checked true against the code. Notes: record `habits.md` 332 (was 329) in the trend list (Fury added it); Calendar's sheet keeps its own identical `GROUP_LABEL` (next Calendar touch); PeopleFilterSection's chip check (moved Habits code); earlier follow-ups unchanged. |
| 2 | Strange | PASS | 0 | Blocker cleared: at 375 the names get 225px (was 84); 1 name stays on one row with the button; nobody has no avatar gap; 1180 always one row; light and dark checked; Habits sheet headings computed identical. Notes: with 2 names at 375 the button still wraps below (correct, matches the mock's pattern; a tighter fit is Bryce's call); a leftover Habits filter on the dev browser shows the two keys stay separate. |
Budget: 3 passes per gate, then stop and surface.

## Handoff log

- 2026-12-04: mission written, C1 contracted, Q1 and Q2 sent to the planning chat. Next: dispatch Stark on C1.
- 2026-12-04: Bryce answered Q1 and Q2 ("Yes to both"). C1 DONE (Stark), Fury re-ran tsc and both tests, committed. Next: Stark on C2.
- 2026-12-04: C2 DONE and committed; Fury's preview check passed. Gates pass 1: Vision, Captain BLOCKED (same inline shown check), Strange BLOCKED (Showing row at 375). F1 contracted. Next: Stark on F1, then pass 2.
- 2026-12-04: F1 DONE, Fury checked the Showing row at 375, committed. Next: gates pass 2.
- 2026-12-04: pass 2: Vision, Captain, Strange PASS. Fury added `habits.md` 332 to the STRUCTURE.md trend line (Captain's note). Test tasks removed with `db:clean-tasks`. Next: push, PR, auto-merge.
- 2026-12-04: PR 204 merged (auto-merge on green). Production deploy READY. Bryce answered Q3; follow-up PR 205 (🔍) with a Vision check (PASS), auto-merge on. Delivery written on `claude/mission-117-delivery`.

## Delivery

- **Shipped:** PR 204 (https://github.com/brycemarsh6/family-hub/pull/204),
  merged 2026-12-04 21:01 UTC as merge commit d4368e48. Production deploy
  `dpl_4GC5o7RgvJKq4n4xZc3qBre9sD2h` (family-hub, commit d4368e48) is READY.
  The `marshee-rehearsal` project's build of the same commit shows CANCELED
  (that project is the dress-rehearsal copy, not the family's app).
- **Follow-up:** PR 205 (https://github.com/brycemarsh6/family-hub/pull/205),
  the 🔍 on the filtered empty state (Bryce's Q3), one file, Vision PASS
  (tsc, eslint, `npm test` 3042; the three empty cases traced), Fury saw
  both empty states in the preview. Auto-merge on.
- **Gates (PR 204):** Vision PASS, Captain PASS, Strange PASS, each on pass 2
  after one fix batch (F1).
- **Shipped check:** `git log origin/main..HEAD` on the mission branch was
  empty after the merge; this Delivery record ships in its own small PR.
- **Test data:** `db:seed-tasks` added 5 "ZZZ Test" tasks twice for preview
  checks; `db:clean-tasks` removed them both times ("No User rows touched").
- **Bryce's checks:** at the top of `.avengers/status.md`, "To-do by person
  (Who's viewing build 6, mission 117)". The Tablet face part was not run
  by an agent (the Tablet's password is real); the phone part was checked
  in the preview as a parent at 375 and 1180x820.
- **Plan:** `.avengers/plans/tablet-whos-viewing-v1.md` now reads finished;
  CLAUDE.md's current status line says so.
- **Deliberate leftovers (gate notes, none blocking; also in status.md):**
  1. Three copies of the name joiner; Lists borrows `weeklyPlanJoinNames`.
  2. `PeopleFilterSection.tsx`'s chip on/off check is moved Habits code, not
     `isPersonShown`.
  3. `todoFilter.ts` casts for `taskPasses`, which is typed wider than it reads.
  4. `loadTodoCounts` and the `todoCounts` prop now carry more than counts.
  5. Calendar's sheet keeps its own copy of the group heading class.
  6. Shared filter words still in `habitVocabulary.ts` (past the soft cap).
  7. A saved Everyone filter paints whole, then narrows (as Habits).
  8. On `/lists/todo` the counts' query now runs after the first
     `Promise.all` (one small round trip, for one household read).
  9. At 375 with two or more names, Show everyone wraps below (matches the
     mock's pattern).
  10. The Lists page on a phone does not say its cards are filtered (call 5
      holds: tapping a card shows that many tasks).
