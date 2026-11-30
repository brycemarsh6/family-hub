# Mission: Quick Lists L2, tasks with optional days

**Project:** family-hub (Marshee)
**Status:** CONTRACTED
**Started:** 2026-11-30 · **Updated:** 2026-11-30
**Branch:** `claude/quick-lists-l2-tasks-deb656` (from the planning branch, plan commit 6478612)
**Plan:** `.avengers/plans/quick-lists-v1.md`, PR L2. The plan's "Decisions Bryce
made" are settled and not re-asked here.

## Brief

- **Goal:** a task's day becomes optional. `Task.dueDate` stays the "Do it on"
  day but may be empty; a new optional `Task.deadline` is added. The task form
  gets two switch rows, "Do it on" and "Deadline". One pure rule file decides
  which calendar day a task sits on and whether it sits there as "Due"; every
  reader of a task's day asks it.
- **Done means (the plan's L2 entry):** a task saves with no day, with only a
  deadline, and with both; each shows where the plan's "Where a task shows"
  decision says (Do it on set: calendar that day; deadline only: calendar on
  the deadline day marked Due; neither: not on the calendar); every existing
  task still shows exactly where it did; the morning briefing, the calendar
  widget and Weekly Planning's task lines neither crash nor mis-file a no-day
  task; Calendar search finds a no-day task (Bryce's way to reach one until L3).
  The direct both-time-zones test command passes, every assembled gate passes,
  the Gauntlet is green, merged, production deploy and migration checked.
- **Out of scope:** the to-do list page (L3), lists (L1), the dashboard tile
  (L4), repeating tasks (the disabled "Repeat · coming soon" row stays as it
  is), times on tasks, any rule that refuses a deadline earlier than the
  "Do it on" day (the plan sets none).

## Banner's audit (2026-11-30)

`grep -rl dueDate src` = 28 files (19 app, 9 tests), the plan's list. Extra
caller: `src/lib/dashboardLoaders.ts:158` (the calendar widget's task read,
through `getTasksInDueRange`). Null risks found:

- Crash on a null day: `CalendarTaskSheet.tsx:41`, `MonthGrid.tsx:35,41`,
  `TaskDetailSheet.tsx:193`, `TaskForm.tsx:108` (edit), `monthLayout.ts:86`,
  `scheduleWindowState.ts:111-113`, `timelineAllDay.ts:28-29`,
  `calendarWidget.ts:65,128`, and **`calendarSearch.ts:247`**: search loads
  every task with no `where` (`calendarTaskQuery.ts:116-118`), so the first
  no-day task saved would crash any search that matches it.
- Silent mis-file: `weeklyPlanAddsRead.ts:67` (null gives 1 Jan 1970, "Due Thu
  Jan 1" and a link to 1970).
- Silently dropped by Prisma (`lt`/`gte` exclude NULL): `calendarTaskQuery.ts:98-102`
  (the window query), `briefingRead.ts:49-53`, the roster filter in
  `calendar/page.tsx:117`.
- No validation of the day exists on `createTask`/`updateTask` today
  (`tasks.ts:137-143` checks only title and people).
- `updateTask` must send an explicit `null` to clear a day (`undefined`
  leaves it unchanged in Prisma).
- Line caps: `ScheduleView.tsx` is ~358 code lines (over the 350 soft cap):
  type-only changes there. `TaskDetailSheet.tsx` ~249 code lines.

**The plan's claim is confirmed by grep:** Tasks are not in the Assistant API
(`src/app/api/assistant`, `src/lib/assistant`: only comments say "Tasks join
the calendar section in a later release"), not in the undo model list
(`src/lib/assistant/undoModels.ts:16-20`), and not in Google sync, Winnie
events or notify, voice or Alexa (zero "task" hits). The one outward flow is
the morning briefing, which sends task titles as text to Winnie's webhook
(`api/cron/briefing/route.ts:42`); it is covered below.

## Fury's structure calls (ours to make; recorded for Bryce)

1. **The rule:** `src/lib/taskDays.ts` (pure, tested, both zones).
   `taskCalendarDay(task)` returns `{ day, isDue }` (the stored UTC-midnight
   instant and whether it sits there as Due) or `null` (not on the calendar):
   `dueDate` if set (isDue false), else `deadline` (isDue true), else null.
   Callers keep converting `day` with the existing
   `allDayInstantToLocalDay` / `calendarDateFromUtcMidnight`, so the
   UTC-midnight convention is untouched. An existing task (dueDate set, no
   deadline) gets exactly its old day: tested as the positive control.
2. **The overdue reference day** also lives there now, because the briefing
   needs it and L3 will reuse it: `taskOverdueDay(task)` = `deadline` if set,
   else `dueDate`, else null (the plan's "Overdue rule").
3. **The window query** (one builder, `taskWindowWhere(start, end)` in
   `calendarTaskQuery.ts`): `dueDate` in the window, OR `dueDate` null and
   `deadline` in the window. The calendar page's roster filter uses the same
   builder.
4. **`CalendarTaskView` gains `deadline: Date | null` (required)** and
   `dueDate` becomes `Date | null`. Required, not optional, so the compiler
   lists every place that builds one.
5. **Words** live in a new `src/lib/taskVocabulary.ts`: "Do it on",
   "Deadline", the "Due" mark, "Anytime".
6. **New task default:** "Do it on" starts ON, on the day in view (today's
   behavior from Calendar's + and Weekly Planning's Task button); "Deadline"
   starts OFF. Turning Deadline on starts it on the "Do it on" day if set,
   else today.
7. **Briefing:** a task appears when its calendar day is today (a
   deadline-only task with the "Due" mark), or when it is overdue by the
   overdue rule (days late counted from the overdue reference day). A task
   with no day never appears. A task with both days whose "Do it on" day has
   passed but whose deadline is still ahead is neither today's nor overdue,
   so it is left out (the plan's overdue rule says it is not overdue).
8. **Search:** a no-day task that matches shows in an "Anytime" section after
   the dated days. A deadline-only task is filed on its deadline day.
9. **Weekly Planning's task line:** a deadline-only task reads "Due {day}"
   and links to that day; a no-day task reads "Anytime" and links to
   Calendar search. A task with a "Do it on" day is unchanged.

Wording questions sent to the planning chat (2026-11-30), building on the
recommendation meanwhile; the words sit in one vocabulary file, so a change
is one line: see "Questions to the planning chat" below.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev uses the Neon `dev` branch only (host `ep-hidden-pine`, checked by
  Fury 2026-11-30; `.env` copied from the main checkout, gitignored). Never
  `db:seed` / `db:reset`. Never touch the `User` table. The dev branch holds
  real family data: private.
- **The migration** is the plan's SQL and nothing else, reviewed by Fury
  before `npx prisma migrate deploy` on dev. Dropping NOT NULL loosens a rule
  and removes no data; Bryce approved it (plan decision 12).
- Never `git add -A` / `git add .`; stage by path; `git show --stat HEAD`
  after every commit.
- Branch, PR, Gauntlet green, merge. No direct push to `main`.
- `prisma/schema.prisma`: touch only `model Task` (L1 adds its own models in
  parallel). Sync with `main` right before merging.
- Weekly Planning (Build 9) files: only the one task line in
  `weeklyPlanAddsRead.ts` changes.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `TZ=America/Los_Angeles node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts` (CI runs it too)
- `npm run build`
- `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` after the dev migration (CI's drift check)

## Assembled

- Stark + Vision (always).
- Banner: in, done (the audit above).
- Strange: the task form, the sheet and the Due mark are seen by the family.
- Captain: out, per the plan's team list. Two small new lib files and no new
  component; Vision carries the file-size and dependency checks, and Fury
  adds the one-rule line to `docs/structure/calendar-tasks-search.md`.

## Fury's pre-dispatch checklist

Carried from the template; ticked per dispatch in the handoff log.

## Contracts

### C1 — Make the day optional underneath: migration, the rule file, the query, the actions and every reader, with no visible change for existing tasks

- **Status:** DISPATCHED
- **Boundaries:** may touch: `prisma/schema.prisma` (model Task only),
  new `prisma/migrations/20261130100000_task_optional_days/migration.sql`,
  new `src/lib/taskDays.ts`, new `src/lib/taskDays.test.ts`,
  new `src/lib/taskVocabulary.ts`, new `src/lib/taskVocabulary.test.ts`,
  `src/lib/types.ts`, `src/lib/calendarTaskQuery.ts`,
  `src/app/actions/tasks.ts`, `src/app/(app)/calendar/page.tsx`,
  `src/lib/monthLayout.ts`, `src/lib/scheduleWindowState.ts`,
  `src/lib/timelineAllDay.ts`, `src/lib/calendarSearch.ts`,
  `src/lib/calendarWidget.ts`, `src/lib/briefing.ts`, `src/lib/briefingRead.ts`,
  `src/lib/weeklyPlanAddsRead.ts`, and these components ONLY for compile and
  null-safety (no new look, no new words on screen): `src/components/MonthGrid.tsx`,
  `src/components/CalendarTaskSheet.tsx`, `src/components/TaskDetailSheet.tsx`,
  `src/components/TaskForm.tsx`, `src/components/ScheduleView.tsx` (type only, plus its `refresh` handler at ~:547 skipping a missing `old`),
  plus the 9 test files: `src/lib/briefing.test.ts`,
  `src/lib/calendarFilter.test.ts`, `src/lib/calendarSearch.test.ts`,
  `src/lib/calendarWidget.test.ts`, `src/lib/monthLayout.test.ts`,
  `src/lib/scheduleWindowState.test.ts`,
  `src/lib/scheduleWindowStateRefresh.test.ts`,
  `src/lib/taskDoneOverrides.test.ts`, `src/lib/timelineAllDay.test.ts`.
  Must not touch: every other file in `prisma/schema.prisma` beyond model
  Task, `package.json`, any other migration, `src/app/api/**`,
  `src/lib/assistant/**`, `src/lib/google/**`, `CLAUDE.md`, `STRUCTURE.md`,
  `DESIGN.md`, `docs/**`, the Weekly Planning components.
- **What to build:**
  1. Schema: `dueDate DateTime?` (keep and extend its comment: it is the "Do
     it on" day, optional), new `deadline DateTime?` with a comment (UTC
     midnight, the same convention), new `@@index([deadline])`. Migration
     SQL exactly:
     `ALTER TABLE "Task" ALTER COLUMN "dueDate" DROP NOT NULL;`
     `ALTER TABLE "Task" ADD COLUMN "deadline" TIMESTAMP(3);`
     `CREATE INDEX "Task_deadline_idx" ON "Task"("deadline");`
     with a short `--` header comment. Generate it with
     `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`
     and compare; **do not apply it** (Fury applies it after review). Run
     `npx prisma generate`.
  2. `taskDays.ts`: `taskCalendarDay(task: { dueDate: Date | null; deadline: Date | null })`
     → `{ day: Date; isDue: boolean } | null`, and `taskOverdueDay(task)` →
     `Date | null` (deadline ?? dueDate ?? null). Header comment states the
     plan's "Where a task shows" decision and that this file is the only
     place that decides it.
  3. `taskVocabulary.ts`: `TASK_DO_IT_ON_LABEL = "Do it on"`,
     `TASK_DEADLINE_LABEL = "Deadline"`, `TASK_DUE_MARK = "Due"`,
     `TASK_ANYTIME_LABEL = "Anytime"`, and `taskDueTitle(title)` →
     `"Due: {title}"` (the briefing's text form). Test file pins each.
  4. `types.ts`: `CalendarTaskView.dueDate: Date | null`, new
     `deadline: Date | null` (required). Comment both.
  5. `calendarTaskQuery.ts`: select `deadline`; export
     `taskWindowWhere(start, end)` returning
     `{ OR: [{ dueDate: { gte: start, lt: end } }, { dueDate: null, deadline: { gte: start, lt: end } }] }`;
     the range query uses it. Keep the order stable: order by
     `[{ dueDate: "asc" }, { deadline: "asc" }, { createdAt: "asc" }]` or sort
     in JS by the calendar day; your call, say which.
  6. `actions/tasks.ts`: `TaskInput.dueDate: Date | null`,
     `TaskInput.deadline: Date | null`. `validateTaskInput` refuses a value
     that is not null and not a valid Date (reuse `isValidDate`), with a
     plain message. `createTask` and `updateTask` write both fields
     explicitly (null clears). Read the long note above `fetchTasks` first;
     `fetchTasks` keeps its bounds math and gets deadline-only tasks through
     the new where.
  7. `calendar/page.tsx`: the roster `OR` clause at ~:117 uses
     `taskWindowWhere`.
  8. Readers ask `taskCalendarDay`: `monthLayout.ts` (dots),
     `scheduleWindowState.ts` (`taskToScheduleEvent`; a task with no
     calendar day is skipped, never placed), `timelineAllDay.ts`,
     `calendarWidget.ts` (both functions), `calendarSearch.ts`
     (`arrangeSearch` files a task by its calendar day; a no-day match goes
     to a new `anytime` array in the result, in title order, not limited by
     the upcoming/past limits; keep `SearchTaskRow` carrying `deadline`).
  9. Briefing: `briefingRead.ts` fetches open tasks with
     `dueDate < tomorrow OR deadline < tomorrow` (UTC-midnight bounds as
     today) and passes `deadline`; `briefing.ts`'s `briefingTasks` takes
     `{ title; dueDate: Date | null; deadline: Date | null }`. A task is
     "today's" when its calendar day is today (title, or `taskDueTitle`
     when isDue); it is overdue when `taskOverdueDay` is before today (its
     suffix counts days from `taskOverdueDay`; use `taskDueTitle` when the
     task has no dueDate). No day: dropped. Both days, "Do it on" passed,
     deadline ahead: dropped (Fury's call 7). Existing tasks (dueDate only)
     produce exactly today's lines: keep every existing briefing test
     passing unchanged, and add cases for deadline-only today, deadline-only
     overdue, both-set, and no day.
  10. `weeklyPlanAddsRead.ts`: select `deadline`; Fury's call 9. A dueDate
      task's line and link are unchanged.
  11. Components, compile and null-safety only: `MonthGrid.tsx` places task
      pills by `taskCalendarDay` (skip null); `CalendarTaskSheet.tsx`'s
      `refresh` takes `old?: Date` (a no-day task passes undefined) and the
      callers' refresh implementations cope (redraw nothing for a missing
      day, then the router refresh they already do); `TaskDetailSheet.tsx`
      must not crash on a null `dueDate` (C2 redraws its date lines; here
      a minimal guard is enough); `TaskForm.tsx` sends `deadline` (keep the
      task's existing deadline on edit; C2 rebuilds the field);
      `ScheduleView.tsx` type only, plus the ~:547 `refresh` handler and the
      ~:553 `onDueDateChanged` callback coping with a null day.
  12. Tests: `taskDays.test.ts` covers all four cases plus the positive
      control (an existing dueDate-only task returns its dueDate, isDue
      false) and `taskOverdueDay`; `calendarSearch.test.ts` adds a no-day
      match (lands in `anytime`, no crash) and a deadline-only match (filed
      on its deadline day); `scheduleWindowState.test.ts` /
      `timelineAllDay.test.ts` / `calendarWidget.test.ts` /
      `monthLayout.test.ts` each add a deadline-only and a no-day case;
      fixtures typed `CalendarTaskView` gain `deadline: null`. Count code
      lines of `scheduleWindowState.test.ts` before adding (it is near the
      cap); put new cases in a new small test file if it would cross 650.
- **Verification:** `npx prisma generate`, then the Gauntlet's tsc, eslint,
  `npm test`, the TZ=UTC and TZ=America/Los_Angeles direct commands, and
  `npm run build`, all green. `grep -rn "\.dueDate" src --include=*.ts --include=*.tsx`
  shows no remaining read that places a task on a day outside `taskDays.ts`
  callers (list every remaining hit and say why it is fine).
- **Evidence required:** the generated migration SQL beside the hand-written
  one; test counts before and after for all three test runs; the grep above
  with a line per hit; `wc -l` of every touched file; the diff stat.
- **Done criteria:** Fury re-runs the Gauntlet and reads the migration; the
  positive-control test exists and passes; no file outside the boundary in
  `git diff --stat`.
- **Report:** —

### C2 — The visible part: the form's two switch rows, the sheet's day lines, the Due mark, search's Anytime section

- **Status:** PENDING (after C1)
- **Boundaries:** may touch: `src/components/TaskForm.tsx`,
  `src/components/TaskDetailSheet.tsx`, `src/components/TaskCard.tsx`,
  `src/components/TimelineAllDayBar.tsx`, `src/components/MonthGrid.tsx`,
  `src/components/MonthCell.tsx` (only if the Due mark cannot be carried
  through MonthGrid's task-as-event shape), `src/components/CalendarSearch.tsx`,
  `src/components/CalendarWidgetTile.tsx` (only if it draws task titles
  itself), `src/lib/taskVocabulary.ts` (+ test). Must not touch: everything
  in C1's list not named here, `ScheduleView.tsx`, `ToggleSwitch.tsx`,
  `DESIGN.md`, `globals.css`.
- **What to build:** written after C1 reports and the planning chat answers
  the wording questions.

## Questions to the planning chat

Sent 2026-11-30. Recommendation first; building on it meanwhile.

1. Task sheet's date lines: "Do it on Wed, Dec 2" and/or "Deadline Fri,
   Dec 4"; a task with neither says "Anytime". (Today it says "Due Wed,
   Dec 2" for every task; under the new words "Due" means the deadline.)
2. The Due mark on Calendar: the word "Due" in front of the title on the
   Month pill, the all-day strip and the Schedule card, in the same color as
   the title (no new color).
3. Morning briefing: a deadline-only task reads "Due: Call the insurance
   company"; overdue ones keep "(2 days overdue)".

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|

## Handoff log

- 2026-11-30 — Mission opened. Banner's audit in. Contracts C1 written, C2
  outlined. Migration not yet applied.
- 2026-11-30 — Preflight C1: one hard failure, `prisma/schema.prisma` over the
  650 cap; STRUCTURE.md exempts the schema file (its "prisma/schema.prisma"
  entry), so it stands. REVIEW: `scheduleWindowState.test.ts` is 19 lines from
  the hard cap (the contract sends new cases to a new file). Wording questions
  sent to the planning chat. Stark dispatched on C1.

## Delivery

- **Shipped:** —
- **Shipped check:** —
- **Deliberate leftovers:** —
