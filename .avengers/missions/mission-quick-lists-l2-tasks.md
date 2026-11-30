# Mission: Quick Lists L2, tasks with optional days

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR #172 merged 2026-11-30, production checked)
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

- **Status:** DONE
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
- **Report:** DONE. Stark: 28 tracked files changed (+293/-81) and 6 new
  (migration, `taskDays.ts` + test, `taskVocabulary.ts` + test, and
  `scheduleWindowStateTaskDays.test.ts`, a new small file because
  `scheduleWindowState.test.ts` sits at 632 lines). Ordering: DB order
  `[dueDate, deadline, createdAt]` asc (NULL dueDate last; every consumer
  places by day itself). Search: `arrangeSearch` returns `anytime` (task ids,
  title order, uncapped). Fury re-ran: migration SQL read (exactly the plan's
  three statements plus a header comment); dev host `ep-hidden-pine`
  confirmed; `prisma migrate status` showed only this migration pending
  (plus two on the dev DB from other unmerged chats: L1's
  `20261130100000_quick_lists` and Build 9's `20261130185031_weekly_plan_topic_parts`);
  `npx prisma migrate deploy` applied it; the drift check now lists only
  those other chats' objects and no Task line; tsc and eslint clean; tests
  2675/2675 Denver, 2665 pass + 10 zone skips UTC, 2675/2675 Los Angeles
  (before: 2659). Stark's notes taken into C2: the search action does not yet
  carry `anytime` to the page; a both-days task whose "Do it on" passed and
  whose deadline is today is missing from the briefing; the form cannot yet
  save a no-day task. Stark used a named `git stash` once for a baseline and
  restored it by SHA; `git stash list` is empty after.

### C2 — The visible part: the form's two switch rows, the sheet's day lines, the Due mark, search's Anytime section, and the briefing's deadline-today line

- **Status:** DONE (preflight: 0 hard failures)
- **Boundaries:** may touch: `src/lib/taskVocabulary.ts`,
  `src/lib/taskVocabulary.test.ts`, `src/components/TaskForm.tsx`,
  `src/components/TaskDetailSheet.tsx`, `src/components/TaskCard.tsx`,
  `src/components/TimelineAllDayBar.tsx`, `src/components/MonthGrid.tsx`,
  `src/components/MonthCell.tsx` (only if the Due mark cannot ride on the
  title MonthGrid builds), `src/components/CalendarSearch.tsx`,
  `src/app/actions/calendarSearch.ts`, `src/lib/calendarSearch.ts` (only if
  the result type needs it), `src/components/CalendarWidgetTile.tsx` (only if
  it draws task titles itself rather than through `TaskCard`),
  `src/lib/briefing.ts`, `src/lib/briefing.test.ts`. Must not touch:
  `prisma/**`, `src/lib/taskDays.ts`, `src/lib/types.ts`,
  `src/lib/calendarTaskQuery.ts`, `src/app/actions/tasks.ts`,
  `src/components/ScheduleView.tsx`, `src/components/ToggleSwitch.tsx`,
  `src/components/EventDateTimeFields.tsx`, `DESIGN.md`, `STRUCTURE.md`,
  `src/app/globals.css`, any Weekly Planning file, `package.json`.
- **What to build (words are Bryce's, approved 2026-11-30; see "Questions to
  the planning chat"):**
  1. `taskVocabulary.ts`: `TASK_DEADLINE_LABEL` becomes `"Hard deadline"`.
     Add `taskDoItOnLine(dayLabel)` → `"Do it on Wed, Dec 2"` and
     `taskDeadlineLine(dayLabel)` → `"Hard deadline Fri, Dec 4"` (built from
     the label constants), and pin them in the test.
  2. **Task form (`TaskForm.tsx`), mock screen E:** replace the "Due date"
     field with one card holding two switch rows, "Do it on" then "Hard
     deadline", each optional, **no helper note under them**. Each row:
     a Lucide outline icon (`CalendarDays` for Do it on, `Flag` for Hard
     deadline), the label, and the canonical `ToggleSwitch` (DESIGN.md: the
     only on/off switch) at the right; the row is at least 48px tall. When a
     switch is on, its day shows under the label as the native
     `<input type="date">` the form uses today (same classes, min-h-12), so
     the person can change it; off hides it and saves null. Style the card
     with the existing field tokens (`bg-surface-2`, `rounded-xl`, a
     `border-line` divider between rows); no new colors, text in rem.
     Defaults (Fury's call 6): new task, "Do it on" ON on `initialDateISO`
     or today (seeded as today), "Hard deadline" OFF; turning Hard deadline
     on starts it on the "Do it on" day if that is on, else today. Edit:
     each switch reflects the stored value. Submit works with both off; it
     is disabled only while saving, or while a switch is on and its day is
     not set yet. `onSaved` carries both values. Keep the disabled "Repeat ·
     coming soon" row exactly as it is. Use `TASK_DO_IT_ON_LABEL` /
     `TASK_DEADLINE_LABEL` for the labels and the switches' `label` props.
     Keep `TaskForm.tsx` under 350 code lines.
  3. **Task sheet (`TaskDetailSheet.tsx`):** where it says "Due {day}"
     today, show `taskDoItOnLine(...)` when the task has a "Do it on" day and
     `taskDeadlineLine(...)` when it has a deadline (both lines when both),
     and `TASK_ANYTIME_LABEL` ("Anytime") when it has neither. Same day
     format as today (`formatDayLabel`). It is a split candidate: do not grow
     it by more than ~10 lines; if it would, report rather than split.
  4. **The Due mark:** a task whose `taskCalendarDay(task)?.isDue` is true
     shows `TASK_DUE_MARK` ("Due") in front of its title, in the title's own
     color (font-semibold is enough; no new color), on `TaskCard` (Schedule,
     search, and the widget if it uses `TaskCard`), the all-day strip's
     `AllDayTaskBar`, and the Month pill. Its accessible name reads
     "Due: {title}" (plus ", completed" when done, as today). Search's
     highlight still marks words in the title. A task with a "Do it on"
     day looks exactly as it does today.
  5. **Search's Anytime section:** `src/app/actions/calendarSearch.ts`
     loads the `anytime` ids through `getTasksByIds` (same viewer mapping as
     the other task results) and returns `anytime: CalendarTaskView[]`;
     `CalendarSearch.tsx` shows them after the upcoming days and before past
     results, under a heading `TASK_ANYTIME_LABEL` drawn like a day
     section's date heading, as `TaskCard`s that open the same task sheet
     (`CalendarTaskSheet`, the only mount). Nothing shows when it is empty.
  6. **Briefing (`briefing.ts`):** a task with a deadline of today that is
     not otherwise on today's list (for example both days set, "Do it on"
     already passed) reads `taskDueTitle(title)` among today's tasks, never
     "(0 days overdue)". Every existing briefing test passes unchanged; add
     this case.
- **Verification:** the Gauntlet (tsc, eslint, `npm test`, both direct
  zone runs, `npm run build`), all green; `wc -l` plus code-line counts of
  `TaskForm.tsx` and `TaskDetailSheet.tsx`.
- **Evidence required:** test counts for the three runs; diff stat; for
  each surface of the Due mark, the file:line where it is drawn; the
  vocabulary test output.
- **Done criteria:** Fury re-runs the Gauntlet; `git diff --stat` stays
  inside the boundary; Strange then screenshots the form, the sheet, the
  Due mark on Month, Schedule and the timeline, and search's Anytime
  section, in light and dark at 375px and iPad landscape.
- **Report:** DONE. Stark: 12 files (+159/-31), all inside the boundary.
  Form: one `bg-surface-2` card, two rows (local `DayRow`), `CalendarDays` /
  `Flag`, `ToggleSwitch`, the date input in `bg-surface` inside the card.
  Due mark: `TaskCard.tsx:91` (Schedule, search, widget), `TimelineAllDayBar.tsx:95`,
  `MonthGrid.tsx:44` (rides on the pill title, "Due title", so `MonthCell.tsx`
  untouched). Search: `CalendarSearchResult.anytime: CalendarTaskView[]`,
  drawn after upcoming, before Past. Briefing: deadline today with "Do it on"
  passed reads "Due: title". Line counts: `TaskForm.tsx` 316 / 226 code,
  `TaskDetailSheet.tsx` 369 / 255 code. Fury re-ran: tsc, eslint clean;
  tests 2677/2677 Denver, 2667 + 10 zone skips UTC, 2677/2677 Los Angeles;
  build exit 0.

### F1 — Pass 1 fixes: an edit tells Schedule the task's new calendar day (Vision), the Small widget shows the Due mark (Strange)

- **Status:** DONE
- **Boundaries:** may touch: `src/components/TaskDetailSheet.tsx`,
  `src/components/CalendarTaskSheet.tsx`, `src/components/ScheduleView.tsx`
  (only the one `onDueDateChanged` line at ~:553, no net growth),
  `src/components/CalendarWidgetTile.tsx` (only the Small tile's title at
  ~:194), `src/components/TaskCard.tsx` (only the Due mark's gap at ~:91).
  Must not touch: everything else.
- **What to build (Vision's finding):** after an edit, `CalendarTaskSheet`
  works out the new day from `updated.dueDate` alone and `onChanged` carries
  only `{ dueDate }`, so an edit that makes a task deadline-only, or moves a
  deadline-only task's deadline more than 7 days, never re-fetches the new
  day in Schedule (`refreshChunkFor` covers about 7 days), and Schedule's
  re-seated copy keeps a stale `deadline`. Fix: `TaskDetailSheet`'s
  `onChanged` carries `{ dueDate, deadline }`; `CalendarTaskSheet` computes
  the new day with `taskCalendarDay(updated)` (then
  `allDayInstantToLocalDay`), keeping its same-day check; `onDueDateChanged`
  becomes `onDaysChanged(days: { dueDate; deadline })` and ScheduleView's
  line re-seats both (`{ ...prev, ...days }`).
  **Strange's finding:** the Small "Tasks only" widget draws the title
  itself (`CalendarWidgetTile.tsx:194`) and leaves out the Due mark; a
  deadline-only task there must read "Due {title}" (`taskCalendarDay`,
  `TASK_DUE_MARK`), matching the all-day bar's form. **Strange's NOTE taken
  with it:** `TaskCard.tsx:91` separates the mark with `mr-1`, so copied text
  reads "DueTitle"; render the mark followed by a real space instead.
- **Verification:** the Gauntlet; `grep -n "dueDate" src/components/CalendarTaskSheet.tsx`
  shows no placement read outside `taskCalendarDay`.
- **Evidence required:** diff of the three files; gauntlet counts.
- **Done criteria:** Vision pass 2 re-runs his probe scenario (Do it on Dec 2
  → deadline-only Dec 20) and it lands on Dec 20.
- **Report:** DONE. Stark: 5 files, ~25 lines. `CalendarTaskSheet` places the
  edit by `taskCalendarDay(updated)`; `onChanged` carries both days;
  `onDaysChanged` re-seats both in ScheduleView (one line, no growth); Small
  widget reads "Due {title}"; TaskCard's mark is followed by a real space.
  tsc, eslint, build clean; tests 2677 Denver, 2667 + 10 skips UTC, 2677 LA.
  Left as is: a slightly stale comment at `TaskDetailSheet.tsx` ~:80.

### F2 — Bryce's call: a flag instead of the word "Due" on the phone's Month pill

- **Status:** DONE
- **Why:** Strange pass 1 NOTE: at 375px the Month pill showed only "☐ Due …",
  hiding the title. Bryce, via the planning chat 2026-11-30: "Yes, use the
  flag". Approved as: on the phone's Month view only, a deadline-only task
  shows a small flag (the same Lucide `Flag` as the form's Hard deadline row)
  instead of the word, so the title fits; everywhere else (Schedule, the
  all-day strip, search, iPad Month, the dashboard tile) keeps the word
  "Due"; the flag has the accessible name "Due".
- **Boundaries:** may touch: `src/components/MonthGrid.tsx`,
  `src/components/MonthCell.tsx`. Must not touch: everything else
  (F1 owns TaskCard, CalendarWidgetTile, TaskDetailSheet, CalendarTaskSheet,
  ScheduleView).
- **What to build:** MonthGrid stops baking the mark into the pill title
  and instead tells MonthCell which slots are deadline-only (for example a
  `taskDue` boolean beside `taskStatus`, from `taskCalendarDay(task)?.isDue`).
  MonthCell draws, before the title on such a slot: below Month's existing
  48rem container breakpoint (the `@container` in MonthGrid, mission-46/C2),
  the Lucide `Flag` sized to the pill text, outline, `aria-hidden` with the
  word "Due" carried in the accessible name; from that breakpoint, the
  word `TASK_DUE_MARK` and a space, as now. Same color as the title, no new
  color; done state struck and muted as today. Use the same container
  variant MonthCell already uses for its 48rem switch (CSS only, no JS
  width reads). The pill's accessible name reads "Due: {title}" at both
  widths. A task with a "Do it on" day looks exactly as before. Keep
  MonthCell under its current size class (report raw and code lines).
- **Verification:** the Gauntlet (tsc, eslint, `npm test`, both TZ direct
  runs, `npm run build`).
- **Evidence required:** diff; line counts; test counts; the classes used
  for the breakpoint and where MonthCell already uses the same variant.
- **Done criteria:** Strange pass 2 sees the flag and the title at 375px and
  the word at 1180px, light and dark.
- **Report:** DONE. Stark: MonthGrid passes `taskDue` per slot (title no
  longer carries the word); MonthCell draws an `sr-only` "Due: ", a 9px
  `Flag` with `@min-[768px]:hidden`, and the word with `hidden
  @min-[768px]:inline` (the same px container variant the cell already uses
  for its 3 to 4 lane switch). MonthCell 352 to 367 raw / 243 to 255 code;
  MonthGrid 287 to 288. tsc, eslint, build clean; tests 2677 Denver, 2667 +
  10 skips UTC, 2677 LA. No component test exists for MonthCell; Strange's
  pass 2 is the check.

## Questions to the planning chat

Sent 2026-11-30. **Answered 2026-11-30: Bryce approved all three**, quoted
by the planning chat: "I'm good with all those recommendations." (He also
asked whether "Do it on" and "Deadline" should merge into one date; the
planning chat recommends keeping both, as built, and will say if he changes
his mind.)

**Update 2026-11-30 (planning chat, Bryce quoted):** "maybe we just add hard
deadline and that kind of helps the idea there". Both dates stay; the label
"Deadline" becomes **"Hard deadline"** on the form's switch row and the
sheet's line ("Hard deadline Fri, Dec 4"). Unchanged: the "Due" mark on
Calendar, the "Due Fri" tag and the briefing's "Due: <title>". The column
stays `deadline`. C1 writes `TASK_DEADLINE_LABEL = "Deadline"`; C2 changes
that one constant (and its test) to "Hard deadline".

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
| 1 | Strange | BLOCKED (at 5e17c4a) | Small "Tasks only" calendar widget draws the task title itself (`CalendarWidgetTile.tsx:194`) without the Due mark (found in source; this login's dashboard has no calendar widget); fix F1 | Passed on screen at 375 light/dark and 1180x820: form (rows 60/92px, switch 56x44, inputs 48px, Lucide CalendarDays/Flag), sheet lines, Due mark on Month, all-day strip, Schedule, search, Anytime section, completed states; control tasks unchanged. NOTES: at 375 the Month pill shows only "☐ Due …" (title hidden; question sent to the planning chat: flag icon on Month only?); TaskCard's mark uses a margin not a space (taken into F1); sheet reads "Hard deadline Wednesday, Dec 2" (long weekday, the sheet's existing `formatDayLabel`); a no-day task saved from Calendar leaves no trace until L3 (expected; a "Saved to Anytime" message is an L3 idea); a both-days task shows only on its Do it on day (decision 9); nothing stops a deadline before the Do it on day (no rule in the plan); dark-mode date picker glyph faint (existing, iOS unaffected); pre-hydration paint shows an empty date with Add disabled (existing). Four "L2 test" tasks created through the form and deleted; search confirmed none left. |
| 1 | Vision | BLOCKED (at 5e17c4a) | Schedule loses a task edited onto a deadline-only day more than 7 days away (CalendarTaskSheet places by `updated.dueDate` only; `onChanged` and Schedule's re-seat drop `deadline`); fix F1 | Month pill's spoken name is "Due {title}" not "Due: {title}" (reads the same); a POST leaving out `deadline` is refused, keep it so; search's Anytime is uncapped, revisit in L3; deadline-only tasks inherit the existing UTC-midnight bounds exactly (Denver, UTC, LA correct; the documented east-of-UTC gap unchanged); existing tasks unchanged on every surface; briefing cases all as contracted and nothing from a no-day task reaches Winnie; boundaries clean; gauntlet re-run green (2677) |
| 2 | Vision | PASS (at 65d1d05) | none | Pass 1 probe re-run in Denver, UTC, LA: an edit onto deadline-only Dec 20 refreshes Dec 2 and Dec 20, a second edit reads Dec 20; probe tells old and new code apart. F1/F2 boundaries clean. F2: `taskDue` only for deadline-only tasks; readable text "Due: {title}" at both widths; events, habit days and "Do it on" tasks unchanged. NOTES: dev drift check exits 2 only for other branches' objects on the shared dev DB (QuickList, WinnieApiAnnouncement, main's WeeklyPlanTopic columns this branch had not synced); CI's fresh-database step is the authority; a done deadline-only pill on a phone shows an unstruck muted flag (text strike does not reach an SVG; the ✓ still says done); flag is a fixed 9px icon beside rem text (icon px exception); stale comment at `TaskDetailSheet.tsx` ~:80. |
| 2 | Strange | PASS (at 65d1d05) | none | On screen: Month 375 light/dark shows ☐, a 9px outline Flag (currentColor, aria-hidden), then the title for a deadline-only task; a "Do it on" task and real events unchanged (0 flags on an events-only month); done pill muted with the struck title (the SVG flag is not struck; ✓ says done). Month 1180 light/dark shows the word "Due", no flag. Accessible names "Due: {title}". Small "Tasks only" widget reads "Due {title} / Thu" and links to the deadline's day (added to Bryce's dev dashboard through Customize, then removed with "Remove widget"; the seven widgets restored in the same order and sizes). TaskCard gap 4.03px vs the old 4px; copies as "Due title". NOTES (existing, not this mission): a just-added default calendar tile briefly reads "Nothing in the next 7 days"; Schedule shows the split week twice across a month boundary; the form's pre-hydration paint. Three "L2 test" tasks created and deleted; search returns none. |

## Handoff log

- 2026-11-30 — Mission opened. Banner's audit in. Contracts C1 written, C2
  outlined. Migration not yet applied.
- 2026-11-30 — Preflight C1: one hard failure, `prisma/schema.prisma` over the
  650 cap; STRUCTURE.md exempts the schema file (its "prisma/schema.prisma"
  entry), so it stands. REVIEW: `scheduleWindowState.test.ts` is 19 lines from
  the hard cap (the contract sends new cases to a new file). Wording questions
  sent to the planning chat. Stark dispatched on C1.
- 2026-11-30 — Bryce approved the three wording picks, then renamed
  "Deadline" to "Hard deadline" (both via the planning chat, quoted above).
- 2026-11-30 — C1 DONE; Fury reviewed and applied the migration to dev and
  re-ran the gauntlet (see C1's report). C2 written. Next: preflight C2,
  dispatch Stark.
- 2026-11-30 — C2 DONE, Fury re-ran the gauntlet (see C2's report). Fury
  added "Which day a task sits on" to `docs/structure/calendar-tasks-search.md`.
  Next: Vision and Strange.
- 2026-11-30 — Pass 1: Vision BLOCKED (Schedule after a deadline edit),
  Strange BLOCKED (Small widget). F1 fixed both (e412ce0). Bryce chose the
  flag for the phone Month pill; F2 built it. Next: pass 2 of both gates.
- 2026-11-30 — Pass 2 at 65d1d05: Vision PASS, Strange PASS. Next: sync
  with main, CLAUDE.md line, phone test in status.md, PR, merge, production
  check.
- 2026-11-30 — Synced with origin/main (c446947, 29 commits, clean merge;
  no new task-day reader came in). Merged tree: tsc, eslint clean; tests
  2716/2716 Denver, 2706 + 10 zone skips UTC, 2716/2716 LA; build exit 0.
  CLAUDE.md Calendar line names the optional days (still 250 lines).
  Phone test added to `.avengers/status.md`. Next: push, PR, Gauntlet.

## Delivery

- **Shipped:** the migration (`dueDate` nullable, `deadline` + index), the
  rule file `taskDays.ts`, the words in `taskVocabulary.ts`, every task-day
  reader moved onto the rule, the form's "Do it on" / "Hard deadline" switch
  rows, the sheet's day lines, the Due mark (flag on the phone's Month pill),
  search's Anytime section, the briefing's "Due: title". PR and production
  check: see below.
- **Shipped check:** PR #172 merged to `main` as `2284380` (2026-11-30,
  20:23 UTC) after the Gauntlet passed on head `1d8498c` (main merged in
  twice; the only conflict was `.avengers/status.md`, both sides kept).
  Vercel Production deployment `dpl_5op4vPjtPAzPbdrbvYdZzhPiHsM8` for
  `2284380` is READY. Its build log shows `migrate-on-production` against
  the production host applying `20261130100000_task_optional_days` and
  "All migrations have been successfully applied." `git log
  origin/main..HEAD` on the L2 branch was empty. Bryce's phone test is the
  L2 item in `.avengers/status.md`.
- **Deliberate leftovers:** a task saved with no days leaves no trace on
  Calendar until L3's to-do list (search finds it under Anytime); search's
  Anytime list is uncapped (revisit in L3); nothing refuses a Hard deadline
  before the "Do it on" day (the plan sets no rule); a done deadline-only
  pill's flag is muted but not struck (SVG); stale comment at
  `TaskDetailSheet.tsx` ~:80; the sheet uses its existing long weekday
  ("Wednesday, Dec 2"); a both-days task shows only on its "Do it on" day
  (decision 9). Existing, not this mission: the form's pre-hydration paint,
  a just-added calendar tile's first frame, Schedule's split week shown
  twice across a month boundary, the faint dark-mode date picker glyph.
