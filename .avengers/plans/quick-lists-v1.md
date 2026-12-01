# Quick Lists v1: lists, a to-do list, and a dashboard tile

**Status (2026-11-30): finished.** All four PRs (L1 to L4) are built; L4,
the dashboard tile, is mission 109. One chat
per PR. This file is the plan; each PR's chat writes its own mission file in
`.avengers/missions/` and records its delivery there.

Mock Bryce approved (2026-11-30): https://claude.ai/artifact/Fehu4saGxxM74DrSYqgrwH
(screens A to F). It is a Design canvas, so it shows the look, not exact pixels.

## Context

Bryce needs quick lists now: a hardware store run, packing for a trip, gift
ideas. The drawer already has a **Lists** row, but `/lists`
(`src/app/(app)/lists/page.tsx`) only says "Coming soon." He also wants a real
**to-do list** on the same page, and a big dashboard tile for both.

The look is modeled on Apple Reminders: round checkboxes, a big colored title,
thin lines between rows, a colored icon circle per list. It still uses
Marshee's own colors, fonts and rules (DESIGN.md wins over the mock).

We build it custom. A list is two small tables and two screens, and the app
already has every part (check-off rows, swipe actions, sheets, the Undo bar).

The Weekly Planning chat (Build 9) asked this feature to own one change: a
task's day becomes optional. That is PR L2 here. Its mock, sections H, I, J:
https://claude.ai/artifact/STx2jWsqDBumAhxSH6ah8a

## Decisions Bryce made (do not re-ask)

1. **Lists are shared by default.** Everyone in the family sees a list unless
   its maker turns on **Private**.
2. **A private list is seen only by the person who made it.** Not the wall
   Tablet, not Winnie, not admins.
3. **Items are names only, no quantities.** (Shopping keeps quantities.)
4. **Kids and the wall Tablet can check items off.**
5. **"Clear" deletes the checked items**, one tap, no confirmation.
6. **Look: Apple Reminders style**, as in the mock. Each list has one of six
   colors and an icon.
7. **A to-do list lives on the Lists page.** It shows the app's existing
   Tasks (the ones Calendar has today), not a second kind of to-do.
8. **Task form: "Do it on" and "Deadline", both optional.** No note under
   them.
9. **Where a task shows:**
   - "Do it on" set: on the calendar that day (as today) and on the to-do
     list.
   - Deadline only: on the to-do list with a "Due Fri" tag, and on the
     calendar on the deadline day, marked **Due**.
   - Both set: calendar on the "Do it on" day; the to-do list shows the
     "Due" tag.
   - Neither: only on the to-do list.
10. **To-do groups: Overdue, Today, This week, Later, Anytime.** Anytime means
    no day set. Done tasks hide behind "Show".
11. **Dashboard tile in the four sizes the dashboard has** (Small, Medium,
    Large, Extra large). No new "extra small" size. Each person picks the
    size and which list the tile shows (To-do or any list).
12. **The task database change is approved:** `Task.dueDate` becomes optional
    and a `deadline` column is added. Old tasks keep their days. Nothing is
    deleted.
13. **Four PRs**, this chat stays the planning chat.

## Defaults I chose (small rules; Bryce can change any of them)

- **Who can make a list:** everyone, the Tablet included. The **Private**
  switch shows only for parents and admins (a kid's list a parent cannot see
  did not seem right, and the Tablet has no person to be private to).
- **Who can rename, recolor or delete a shared list:** anyone who can see it,
  the same as Shopping. Delete is one tap with the app's Undo bar
  (`src/components/UndoBar.tsx`) if it fits; if it does not fit, plain one
  tap.
- **Items can carry a short note** (the mock shows "2 inch, the gold ones").
  Tap an item to edit its name and note in a sheet.
- **Adding items:** tap "New item", type, press return, the row saves and a
  fresh "New item" line is ready. No Add button needed.
- **Order:** items in the order added, newest at the bottom. Lists in the
  order made. No drag to reorder in v1.
- **The to-do list shows everyone's open tasks**, with the person's name under
  the task. A "Mine / Everyone" filter is a later add.
- **"Show" on the to-do list** reveals tasks finished in the last 7 days.
- **Repeat stays "coming soon".** Tasks cannot repeat in the app today
  (`TaskForm.tsx` has a disabled "Repeat · coming soon" row). The mock drew a
  Repeat row; v1 keeps today's disabled row and does not build repeat.
- **Overdue rule:** a task is overdue when its deadline has passed, or when it
  has no deadline and its "Do it on" day has passed. A task whose "Do it on"
  day passed but whose deadline is still ahead is not overdue: it sits under
  the group its deadline falls in.
- **iPad landscape:** like Reminders on iPad, lists on the left and the open
  list on the right. L1 draws this for Bryce before building it.
- **The Tablet's tile** shows To-do by default and never a private list.
- **Winnie (Assistant API) does not get lists in v1.** A later PR.

## Out of scope for v1

Repeating tasks, times on tasks, sub-items, drag to reorder, sharing a list
with only some people, flags and priorities, list templates, moving an item
between lists, Winnie access, an "extra small" tile size, and turning Shopping
into a list (Shopping stays its own page).

## How it works underneath (structure, my recommendation)

### New tables (L1, additive)

- `QuickList`: `name`, `color` (a key such as "sage", never a hex), `icon`
  (a key into a small Lucide set), `isPrivate Boolean @default(false)`,
  `sortOrder Int`, `createdById String?` (SetNull, the app's usual pattern),
  timestamps. Index on `createdById`.
- `QuickListItem`: `listId` (Cascade), `text`, `note String?`,
  `checkedAt DateTime?`, `checkedById String?` (SetNull), `sortOrder Int`,
  `createdById String?` (SetNull), timestamps. Index on `listId`.
- The names are `QuickList` and `QuickListItem` so nothing collides with the
  many "list" words already in the code.
- A private list whose maker's account is deleted becomes visible to no one.
  That is the safe direction; the rows stay in the database.

### The task change (L2)

- `Task.dueDate DateTime` becomes `DateTime?`. It stays the "Do it on" day
  and keeps its name, so the 19 files that read it change as little as
  possible.
- New `Task.deadline DateTime?`, stored at UTC midnight exactly like
  `dueDate` (read the long comment on `Task.dueDate` in
  `prisma/schema.prisma` first). New `@@index([deadline])`.
- Expected SQL, to be reviewed before it is applied, dev branch first:
  `ALTER TABLE "Task" ALTER COLUMN "dueDate" DROP NOT NULL;`
  `ALTER TABLE "Task" ADD COLUMN "deadline" TIMESTAMP(3);`
  `CREATE INDEX "Task_deadline_idx" ON "Task"("deadline");`
  Dropping NOT NULL is not strictly additive, so it is called out here:
  it loosens a rule, removes no data, and Bryce approved it (the "task database change is approved" decision above).
- **Every file that reads a task's day must be checked for a task with no
  day.** The list today (`grep -rl dueDate src`), 19 app files:
  `src/app/(app)/calendar/page.tsx`, `src/app/actions/tasks.ts`,
  `src/components/CalendarTaskSheet.tsx`, `MonthGrid.tsx`, `ScheduleView.tsx`,
  `TaskDetailSheet.tsx`, `TaskForm.tsx`, and in `src/lib/`: `briefing.ts`,
  `briefingRead.ts`, `calendarSearch.ts`, `calendarTaskQuery.ts`,
  `calendarWidget.ts`, `habitsStatsRead.ts`, `monthLayout.ts`,
  `scheduleWindow.ts`, `scheduleWindowState.ts`, `timelineAllDay.ts`,
  `types.ts`, `weeklyPlanAddsRead.ts`. Plus 9 test files. Re-run the grep at
  build time; the list will have moved.
- **One rule file decides the calendar day.** A new pure file (suggested
  `src/lib/taskDays.ts`) answers "which calendar day does this task sit on,
  and is it there as Due?" Calendar, the briefing, the calendar widget and
  search all ask it, so the rule is written once.
- The calendar's task query must fetch a task when its `dueDate` is in the
  window, or when `dueDate` is null and its `deadline` is in the window.
  Read the long note above `fetchTasks` in `src/app/actions/tasks.ts` about
  UTC-midnight windows before touching it.
- Tasks are not in Winnie's API or undo lists yet and are not synced to
  Google (events only), so neither needs a change. L2 confirms this by grep.

### Where the rules live (STRUCTURE.md)

- New folder `src/lib/lists/`, pure and tested:
  - `access.ts`: who can see a list, who sees the Private switch.
  - `listRules.ts`: name and note length caps, counts ("3 left").
  - `listLook.ts`: the six color keys and the icon keys.
  - `todoGroups.ts` (L3): the five groups and the overdue rule, tested in
    both time zones.
- **`package.json`'s test glob is a hand-written list.** L1 must add
  `src/lib/lists/*.test.ts` to it in the same commit as the first test, or
  the tests silently never run (AGENTS.md).
- Words in one place: `src/lib/listVocabulary.ts`.
- Writes: `src/lib/listWrites.ts` (shared, so Winnie can use it later) called
  by Server Actions in `src/app/actions/lists.ts`. **Every action checks the
  session and `access.ts` itself.** A private list must be refused on the
  server, not just hidden on the page.
- Reads: `src/lib/listsRead.ts` (`server-only`). Every query that returns
  lists filters by the viewer, in that one file.
- Pages: `src/app/(app)/lists/page.tsx` (home), `lists/[id]/page.tsx` (one
  list, with a `BackLink`), `lists/todo/page.tsx` (L3).
- "Today" comes from `HOUSEHOLD_TIME_ZONE`, never a hard-coded zone.
- A new `docs/structure/lists.md` holds the detail; STRUCTURE.md and CLAUDE.md
  get one or two lines each.

### Design notes for Strange (DESIGN.md wins over the mock)

- **Six list colors are a new token family** in `globals.css` (suggested
  `--list-sage`, `--list-blue`, `--list-brick`, `--list-rust`, `--list-gold`,
  `--list-plum`), each with a light and a dark value, each measured. The big
  list title is large text (3:1 floor); anything smaller in a list color
  needs 4.5:1. The mock's gold (`#a87500`) is only 4.03:1 on white, so it
  cannot carry small text.
- DESIGN.md says Dusty Blue "is reserved and currently has no job." A list
  color would be its first job. That needs a DESIGN.md amendment, drafted by
  Strange, in L1.
- Touch targets 48px or more, text sized in rem (never px), Lucide outline
  icons only, optimistic updates, secondary row actions behind a
  right-to-left swipe with the destructive one last.
- The mock's white page background inside a list is a Reminders habit;
  Strange decides whether it stays or the page keeps the cream `--bg`.

### The dashboard tile (L4)

- One new widget kind `lists` in `src/lib/dashboardWidgets.ts`, sizes
  `["s", "m", "l", "xl"]`, `onTablet: true`.
- Which list it shows is a per-widget option (`dashboardWidgetOptions.ts`
  already has this idea for Calendar): `"todo"` or a list id. A list that was
  deleted or turned private for someone else falls back to To-do.
- Small shows a count; Medium the first few rows; Large and Extra large show
  rows you can check off right on the tile.
- L4 checks whether one dashboard can hold two `lists` tiles (one for To-do,
  one for a list). If the layout allows one tile per kind only, say so to
  Bryce before building around it.
- Dashboard widgets W3 (habit styles) is also waiting in
  `.avengers/plans/dashboard-widgets-v2.md`. If both run at once they share
  the dashboard files, so run them one after the other.

## The four PRs

| PR | What ships | Needs | Team |
|---|---|---|---|
| **L1 Lists** | Tables, Lists home, one list, New list sheet, Private, colors and icons, iPad layout. Replaces "Coming soon." | nothing | Banner, Stark, Vision, Strange, Captain |
| **L2 Tasks with optional days** | The database change, the task form's two switches, Calendar showing "Due", every reader checked for no-day tasks | nothing | Banner, Stark, Vision, Strange |
| **L3 To-do list** | `/lists/todo`, the two cards on Lists home, groups, "Show" | L1 and L2 merged | Stark, Vision, Strange, Captain |
| **L4 Dashboard tile** | The `lists` widget in four sizes with the list picker | L1 and L3 merged | Stark, Vision, Strange, Captain |

### Running order

- **Wave 1: L1 and L2 at the same time.** Their files do not overlap except
  `prisma/schema.prisma` (each adds its own block and its own migration
  folder). Each syncs with `main` right before merging. Both are cut from the
  planning branch so both carry this plan file; whichever merges first lands
  it.
- **Wave 2: L3**, cut from `main` after both merge.
- **Wave 3: L4**, cut from `main` after L3 merges.

### What "done" means for each PR

- **L1:** a parent makes a list, adds items, checks them off, clears them; a
  second login sees the shared list and does not see the first login's
  private one, on the page **and** when the Server Action is called directly
  with the private list's id (proved by a test or a scripted call, with a
  positive control that the owner's own call works). The Tablet can check
  off. Gauntlet green.
- **L2:** a task saves with no day, with only a deadline, with both; each
  shows where the "Where a task shows" decision says; every existing task still shows exactly where
  it did; the morning briefing and the calendar widget do not crash or
  mis-file a no-day task. The direct both-time-zones test command in
  AGENTS.md passes, not only `npm test`.
- **L3:** the five groups file every case in the overdue rule correctly in
  Denver and UTC; checking a task off on the to-do list also checks it on the
  calendar.
- **L4:** the tile works in all four sizes, the picker lists only lists the
  viewer can see, and the Tablet's tile never shows a private list.

### Danger register reminders (AGENTS.md is the full list)

- Local dev uses the Neon `dev` branch only. Never `db:seed` or `db:reset`.
- Migrations: review the SQL before applying. L2's is the one in this plan.
- Never `git add -A` or `git add .`; stage by path; `git show --stat HEAD`
  after each commit.
- Branch, PR, Gauntlet green, merge. No direct pushes to `main`.
- New test folder means a new glob entry in `package.json`, same commit.

## Handoff for each PR's chat

Read, in this order: this file, `AGENTS.md`, `CLAUDE.md`, `DESIGN.md`,
`STRUCTURE.md`, and the mock. L2 also reads `docs/structure/calendar.md`,
`docs/structure/calendar-tasks-search.md` and
`.avengers/plans/calendar-fullscreen-v1.md` before touching Calendar.
Questions for Bryce go back to the planning chat, not straight to him, unless
it is a picture to look at or a phone step.
