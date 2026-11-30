# Mission 99: Weekly Planning build 8, Monday starts the week

**Project:** family-hub (Marshee)
**Status:** DELIVERED
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/weekly-planning-b8-monday-week-576b36` (from origin/main 5a903c8)
**Plan:** `.avengers/plans/weekly-planning-v1.md` (decision 12: the week runs Monday to Sunday)
**Number:** 99 (97 is build 3, 98 is build 7).

## Brief

- **Goal:** every week Marshee *tracks* runs Monday to Sunday: habits and
  chores (schedules, every-other-week, hours habits, streaks, chore chart,
  stats, Report), Meal Plan, Weekly Planning's "last week", Winnie's
  Assistant API reads and the morning briefing. The Calendar *display* keeps
  Sunday first. Stored Sunday-keyed rows land on the same real days after
  the change.
- **Done means:** on the dev database and then production, the Habits week,
  chore chart, stats and Report count Monday to Sunday; an every-other-week
  habit is "on" in exactly the same real weeks as before; a chore override
  covers exactly the same days as before; Meal Plan shows Monday to Sunday;
  Weekly Planning's last week is Monday to Sunday; Winnie and the briefing
  agree; Calendar still shows Sunday first; Bryce approved the mock; gates
  pass; Gauntlet green; merged; production deploy checked;
  `git log origin/main..HEAD` empty; phone test in `.avengers/status.md`.
- **Out of scope:** Calendar display order; builds 3 to 6; any change to
  logins or the `User` table.

## Bryce's calls (relayed by the planning chat, his words)

- "I want everything in Marshy other than the calendar display to run as
  Monday being the start of the week ... that's going to be that way for
  meal planning as well for habits and chores ... it's okay if it shows
  that way on the calendar display because that's how most calendars show.
  But as far as how we're tracking it, I want it to be from Monday to
  Saturday." Then confirmed: "Yes Monday to Sunday".
- Floated a Settings choice: "how would you like your week ordered? Default
  on the calendar itself is going to be Sunday to Saturday". Its scope is a
  mock question.
- Said yes (build 7 mock) to the Meal Plan page and the Settings choice
  being in a follow-up PR; that follow-up is this build.
- 2026-11-29, on mock version 1 (relayed by the planning chat, which asked
  "yes to picks 1 to 6, with no changes for 7?"): "yes to both". So:
  1. an every-other-week habit's Sunday joins the week before (Mon to Sat
     unchanged); 2. a one-week chore move to or from Sunday keeps its change,
     Sunday = the new week's last day; 3. Meal Plan is a Monday view, no saved
     meal moves; 4. the goals recap and chore shout-out move to Monday; 5. no
     Settings week-order choice; 6. Winnie's habit and meal weeks move to
     Monday; 7. no wording or layout changes.
- 2026-11-29, Bryce directly in this session: "I agree with all your
  recommendations".

## Danger register

- AGENTS.md register in full: local dev on the Neon `dev` branch only; no
  `db:seed` / `db:reset`; never touch the `User` table; migrations additive;
  any data UPDATE is reviewed SQL, applied to dev first; secrets never in
  git or chat; never `git add -A` / `git add .`; branch, PR, Gauntlet, merge.
- This mission's special risk: a data migration that re-keys live rows
  (chore overrides, every-other-week anchors, possibly meal plans). A wrong
  shift silently moves the family's chores and habits to other weeks.
  Each move needs a written meaning, a before/after test, and dev-branch
  proof before merge.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`
- GitHub "Gauntlet" check green on the PR.

## Assembled

- Banner: about 20 files read weeks; the map comes before any contract.
- Stark + Vision (always).
- Strange: Habits, chore chart, Meal Plan and possibly Settings change on screen.
- Captain: a new week helper and a data migration across many files.

## Coordination

- Build 3 (`claude/quirky-bassi-bb5a3c`) must merge first; no code here
  until it does, then sync with main.
- Build 5 runs beside this one (event and task forms only).
- Build 4 (`HabitForm`) waits until this merges.

## Mock

https://claude.ai/artifact/Az6ogLqdFcQnvebEyoNqYM (version 1; source in the
side-session notes `mocks/weekly-planning-build8.html`). Sent to the
planning chat 2026-11-29 with six picks plus wording (recommendations in
brackets): 1 every-other-week Sunday joins the week before (Mon to Sat
unchanged); 2 a chore move to or from Sunday keeps the change, Sunday = the
new week's last day; 3 Meal Plan is a view, no meal moves; 4 goals recap and
chore shout-out move to Monday; 5 no Settings week-order choice; 6 Winnie's
habit and meal weeks move to Monday.

**Dev copy counts (read-only, 2026-11-29, host checked `ep-hidden-pine-`):**
0 biweekly habits; 3 `ChoreWeekOverride` rows, all Sunday-keyed, none since
Nov 15, none from or to Sunday; 3 live "monsat" hours habits; 7 meal plans;
10 live times-a-week habits. Re-count on production data via the migration's
own dry-run SELECTs before merge (Fury cannot query production).

**Builds 3 to 5 re-check (merged at f74c99f):** new week spots are
`habitFormData.ts:32-38` (`thisSunday`/`nextSunday`, used by `HabitForm`,
`HabitFormWhenWho`, `PlanItemSheet`, `WeeklyPlanStepFormSheet`),
`weeklyPlanWeek.ts:68` (`liveHabitsWeek`), `weeklyPlanLinkRead.ts:116, 199`,
`weeklyPlanLinkResults.ts:89`. Build 5's `weeklyPlanSchedule.ts` has no week math.

## Banner's map (2026-11-29, read at main 5a903c8; re-check after syncing)

Line numbers are as of 5a903c8. Builds 3 to 6 merge first, so re-grep before
writing contracts (build 4 changes `HabitForm` and the habit sheets).

**Headlines**
- **Weekly Planning is already Monday.** `weeklyPlanWeek.ts` (`mondayOf`,
  `previousWeek`, `weekStartInstant`) and all four `WeeklyPlan*` tables store
  a Monday UTC midnight. Only its reads of *other* features' weeks move.
- **`startOfWeek` (`householdDate.ts:195`) is the one Sunday lever** for about
  25 tracking callers: habits, chores, Plans & Goals, briefing, Assistant
  summary, the server meal path (`serializeMealPlan.ts:19` `weekForDate`) and
  `weeklyPlanMeals.ts:25`. **The Calendar does not use it**: it uses
  `sundayOf` in `calendarViewConfig.ts:189`, `monthLayout.ts:50`,
  `ScheduleView.tsx:115` and `daysOfWeek` (`calendarDates.ts:29`), plus
  Sun-first labels in `TimelineDayHeader`, `DaySection`, `MonthGrid`,
  `MiniMonth`. So the tracking week can change without the calendar moving,
  but meal storage callers of `startOfWeek` must be split off first (they
  mean "the stored Sunday row", not "the tracking week").
- `dayOfWeek` (`householdDate.ts:180`) is 0 = Sunday and is a day identity;
  it stays.
- Browser meal helpers: `sundayOf`, `SHORT_DAY_NAMES`, `FULL_DAY_NAMES`
  (Sun-first) in `mealPlanDates.ts:42, 60, 69`.

**Tracking callers by feature** (all switch to Monday weeks)
- Habits engine: `habits/schedule.ts:68` (anchor snapped to Sunday),
  `:86` (`isDueWeek` parity), `:111` (`periodWindow`); `progress.ts:59`,
  `habitsCalendar.ts:40, 77`, `actions/planItems.ts:174`,
  `habits/planPrompts.ts:31-66`; `habits/hours.ts:33-34` ("monsat" pace,
  loop ends Saturday), `:48, 67, 102-147` (hours week and streaks);
  `streakWrites.ts:166`; `choreStreak.ts:113`; `habitsHours.ts:265-282`;
  `habitsStats.ts:354` (`weeklySeries`); `habitsStatsRead.ts:173, 267`;
  `habitsReportScope.ts:55, 243`; `habitsRead.ts:145, 186, 298`.
- Chore chart: `choreChart.ts:81, 196`, Sunday shout-out `:106`;
  `weekOverrides.ts:14`; `choreWrites.ts:108`.
- Habit form: `habitInput.ts:115` (anchor must be a Sunday),
  `habits/new/page.tsx:19`, `habits/[id]/edit/page.tsx:28` (`thisSunday`),
  `HabitScheduleField.tsx:53-56` (This week / Next week chips),
  `HoursLogSheet.tsx:81`.
- Plans & Goals: `goalsRead.ts:43, 142, 219`; `goalsRecap.ts:39` (Sunday
  recap day), `:56`; `goalsWeek.ts:20`.
- Meal Plan: `MealPlanList.tsx:205` (`todaySunday`), `CreatePlanSheet.tsx:33`,
  `AddToMealPlanSheet.tsx:64`, `dashboard.ts:34-44` (Today's meals tile),
  `mealPlanWrites.ts:36-58, 85, 170`, `actions/mealPlans.ts:44-58, 228-244`,
  `weeklyPlanMealsRead.ts:34-43`.
- Assistant API: `api/assistant/v1/summary/route.ts:29-37`,
  `assistant/summary.ts:29`, `summaryReads.ts:13, 29`, meal-plan routes
  (`meal-plan/route.ts:16`, `grocery-needs/route.ts:18`,
  `days/[date]/[slot]/route.ts`), `schemasMealPlan.ts:8` (`?weekOf=`, "its
  Denver Sunday"), `habitReads.ts:90, 154`, `serializeHabits.ts:95-112`
  (`weekStart` on the wire), `serializeGoals.ts:120-128`, `goalReads.ts:76`.
- Briefing: `briefingRead.ts:42-63`.
- Not affected: Rewards (timestamps only), voice (comment only).

**Display-only spots that should read Monday first** (labels and grids
outside the Calendar): `ChoreChart.tsx:56`, `ChoreChartSheet.tsx:94`,
`ReportWeek.tsx:5, 21`, `HabitMonthCalendar.tsx:7`, `HabitScheduleField.tsx:96,
105` (weekday picker), `habitsStats.ts:188`, `habitVocabulary.ts:267, 344`,
`habitsPrompts.ts:76`, `WeekGrid.tsx:37`, `WeekCard.tsx:49`,
`WeekSummaryCard.tsx:30`, `PastMealWeeks.tsx:80`, Sunday cards
`WeekRecapCard.tsx`, `ChoreShoutOutCard.tsx`.

**Stored columns**
- `Habit.weekdays` (7-char mask, Sunday first) and
  `ChoreWeekOverride.fromWeekday/toWeekday` (0 = Sunday): day identities, **no
  move**, only display order.
- `Habit.anchorWeek` (`schema.prisma:1025`, UTC midnight of a Sunday). Due if
  `|weeks between anchor and startOfWeek(day)| % 2 == 0`. **No single new
  anchor keeps every day the same:** anchor + 1 (the next Monday) keeps
  Monday to Saturday and flips Sunday; anchor - 6 keeps Sunday and flips the
  rest. Recommendation for the mock: anchor + 1 (keeps six of seven days;
  only an every-other-week habit that includes Sunday changes, and its Sunday
  then pairs with the Monday to Saturday before it). Count affected habits on
  dev before deciding. `schedule.ts:68` and `schedule.test.ts:53` snap the
  anchor and must change together with the data.
- `ChoreWeekOverride.weekStart` (`:1188`, Sunday UTC midnight; unique
  `[habitId, weekStart, fromWeekday]`). One row = one weekday's turn of one
  chore in one week, moved or skipped. Rows with `fromWeekday` 1 to 6 re-key
  to S + 1. Rows with `fromWeekday` 0 re-key to S - 6 (that Sunday ends the
  previous Monday week). A row "moved" across the new boundary (to or from
  Sunday) cannot be 1:1 and needs a rule. Only recent weeks matter in
  practice (`overrideWindowStart`); count on dev.
- `MealPlan.weekStart` (`:323`, unique, a Sunday at browser midnight or Denver
  midnight, read with a 14 hour tolerance) and `MealPlanEntry.dayOffset`
  (0 = Sunday). A Sunday row splits across two Monday weeks, so storage has no
  1:1 re-key. `weeklyPlanMeals.ts` already shows a Monday view over Sunday
  rows. Build 7 recommended keeping storage and making the page a view.
  Fury's leaning: same (no meal data moves), and keep Winnie's `?weekOf=`
  meal contract as it is unless Bryce wants it changed.
- `WeeklyPlan*` week columns: already Monday, no move.
- Cached streaks (`HabitParticipant.currentStreak`, `UserPreferences.choreStreak*`)
  are computed from Sunday weeks; plan a recompute after deploy (the admin
  Recompute streaks button exists).

**Tests to update or add**: `householdDate.test.ts:133-138`,
`habits/schedule.test.ts:53, 76, 97, 149`, `weekOverrides.test.ts:32`,
`hours.test.ts:19-199`, `choreChart.test.ts:70, 142, 164, 219`,
`habitsReport.test.ts:201`, `habitVocabulary.test.ts:94, 180`,
`weeklyPlanMeals.test.ts`, plus build 3's `liveHabitsWeek` test (that helper
becomes `mondayOf(today)` once habits are Monday). Glob: `package.json:11`.

**Settings**: no week-order setting exists anywhere. Per-login prefs live on
`UserPreferences` (`schema.prisma:775`) with the `startPage.ts` pattern and
`actions/preferences.ts`; household-wide on `HouseholdSettings` (`:1594`).

**Migrations**: 51 folders, newest on main `20261129500000_weekly_plan_adds`.
Data-UPDATE precedents: `20260904144140_add_tasks_and_fix_allday_storage`
(`:117-122`, re-keys all-day dates in place, best model),
`20261106000000_add_habits` (`:249`), `20261120000000_calendar_series_id` (`:6`).

**Questions for the mock (Bryce's calls)**
1. Every-other-week habits that include Sunday: which side of the new week
   does that Sunday join? (Recommend: it joins the week before, so Monday to
   Saturday stay exactly the same.)
2. Chore changes that move a turn to or from Sunday across the new week line.
3. Meal Plan: view only (no saved meal moves), recommended, versus re-keying.
4. Sunday-only moments: the goals recap (`goalsRecap.ts:39`) and the chore
   shout-out (`choreChart.ts:106`). They fall on the last day of the week
   today (Saturday); under Monday weeks the last day is Sunday, which is also
   the planning day. Recommend they stay on Sunday (now the week's last day).
5. Hours pace "Monday to Saturday" (skip Sundays) keeps its meaning; only its
   week window moves.
6. The Settings week-order choice: what it controls, or not built.
7. Winnie: whether her meal plan `weekOf` and habit `weekStart` move to
   Mondays (changes her API).

## Contracts

**Shared for every contract.** Base: branch `claude/weekly-planning-b8-monday-week-576b36`
synced with main at 7f3722d (builds 3 to 6 in). Run sequentially (they share
files). Every contract's verification is the gauntlet minus the build:
`npx tsc --noEmit` (0 errors), `npx eslint .` (0 errors), `npm test` (all pass,
count reported), and the direct
`TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
(all pass, same count). No database commands at all (Fury applies the
migration). No Calendar file (`calendarViewConfig.ts`, `monthLayout.ts`,
`calendarDates.ts`, `ScheduleView.tsx`, `TimelineDayHeader.tsx`,
`DaySection.tsx`, `MonthGrid.tsx`, `MiniMonth.tsx`, `TimelineGrid.tsx`,
`CalendarViews.tsx`) changes. Stage by explicit path, one commit per contract,
`git show --stat HEAD` in the report. Words on screen do not change except
where a date or day order changes (Bryce's pick 7).

**The rule (one source of truth).** In `src/lib/householdDate.ts`:
- `startOfTrackingWeek(date)` = the Monday on or before `date`
  (`addCalendarDays(date, -((dayOfWeek(date) + 6) % 7))`). Every week Marshee
  counts or plans uses it.
- `lastDayOfTrackingWeek(date)` or equivalent only if a caller needs it.
- `storedMealSunday(date)` = the Sunday on or before `date`: ONLY for finding
  the stored `MealPlan` row and its `dayOffset` (storage stays Sunday-keyed,
  pick 3). Named so no one mistakes it for a week rule.
- `TRACKING_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const`: the display order of
  weekdays outside the Calendar. Weekday *numbers* stay 0 = Sunday everywhere
  (`dayOfWeek`, `Habit.weekdays` mask, `ChoreWeekOverride.fromWeekday/toWeekday`).
- `startOfWeek` is deleted at the end of C1b, so the compiler proves every
  caller was chosen on purpose. `mondayOf` in `weeklyPlanWeek.ts` becomes
  `startOfTrackingWeek` (re-export or replace; one definition).

### C1a - the tracking week for habits, chores and the habit form
- **Status:** DONE (fe0f68b)
- **Objective:** add the rule above and switch the habits engine, chore chart
  and habit form to Monday weeks, leaving `startOfWeek` in place (marked
  deprecated) for C1b's callers.
- **Boundaries:** may touch: `src/lib/householdDate.ts`, `src/lib/householdDate.test.ts`,
  `src/lib/habits/schedule.ts`, `src/lib/habits/schedule.test.ts`,
  `src/lib/habits/weekOverrides.ts`, `src/lib/habits/weekOverrides.test.ts`,
  `src/lib/habits/choreWrites.ts`, `src/lib/habits/hours.ts`,
  `src/lib/habits/hours.test.ts`, `src/lib/habits/streakWrites.ts`,
  `src/lib/habits/choreStreak.ts`, `src/lib/habits/choreStreak.test.ts` (if it exists),
  `src/lib/habitsHours.ts`, `src/lib/habitsStats.ts`, `src/lib/habitsStatsRead.ts`,
  `src/lib/habitsReportScope.ts`, `src/lib/habitsRead.ts`, `src/lib/choreChart.ts`,
  `src/lib/choreChart.test.ts`, `src/lib/habitsReport.test.ts`, `src/lib/habitsStats.test.ts` (if it exists),
  `src/lib/habitInput.ts`, `src/lib/habitInput.test.ts` (if it exists),
  `src/lib/habitFormData.ts`, `src/components/HoursLogSheet.tsx`,
  and only to rename the `thisSunday`/`nextSunday` props to
  `thisWeekStart`/`nextWeekStart` (Monday date keys): `src/components/HabitForm.tsx`,
  `src/components/HabitFormWhenWho.tsx`, `src/components/HabitScheduleField.tsx`,
  `src/components/useHabitFormState.ts`, `src/components/PlanItemSheet.tsx`,
  `src/components/WeeklyPlanStepFormSheet.tsx`, `src/components/WeeklyPlanStepSheets.tsx`,
  `src/components/WeeklyPlanNewPlanSheet.tsx`, `src/app/(app)/habits/new/page.tsx`,
  `src/app/(app)/habits/[id]/edit/page.tsx`, and any other file the compiler
  names for that rename (list it). Must not touch: the Calendar files, the
  Meal Plan files, `prisma/`, goals, briefing, Assistant API, Weekly Planning
  files (C1b), any component's day ORDER (C3).
- **Specifics:**
  - `schedule.ts`: `scheduleFromRow` snaps the anchor with
    `startOfTrackingWeek`; `isDueWeek` and `periodWindow` use it (a week
    window is Monday to Sunday).
  - `habitInput.ts`: an anchor must be a Monday (same error words).
  - `hours.ts`: the hours week is Monday to Sunday; `countedDaysLeft` counts
    from today to that Sunday inclusive; "monsat" still skips Sundays.
    Comments that say "Sunday to Saturday" are corrected.
  - `choreChart.ts`: the chart week starts Monday; the shout-out shows on
    Monday (pick 4) for the week that ended the day before.
  - `weeklyPlanWeek.ts:36` (Sunday opens next week's planning) is a planning
    rule, not a week start: it stays (C1b's file anyway).
  - Everything else: replace `startOfWeek` with `startOfTrackingWeek`, and any
    `dayOfWeek(x) === 0` that means "first day of the week" with the Monday
    test. List every such spot in the report.
  - Tests: update every Sunday-week expectation to Monday weeks, and add pure
    tests: `startOfTrackingWeek` for each weekday, a year boundary, and the
    November and March clock-change weeks; `periodWindow` Monday to Sunday;
    biweekly parity across a DST week with a Monday anchor; `countedDaysLeft`
    on a Sunday (1 day, or 0 for monsat) and on a Monday; chore chart week
    Monday first; shout-out on Monday not Sunday.
- **Evidence required:** the four gauntlet outputs (tail with counts), the
  list of changed files, every `=== 0` / Sunday spot changed with file:line,
  `grep -rn "startOfWeek" src | grep -v generated` showing only C1b's callers.
- **Done criteria:** Fury re-runs the gauntlet; the grep shows no habits,
  chore or habit-form caller of `startOfWeek`; tests named above exist and pass
  in both zones.

### C1b - the tracking week everywhere else, and delete `startOfWeek`
- **Status:** DONE (see C1b report)
- **Added after C1a:** may also touch comments in `src/lib/habits/types.ts:14`
  and `src/lib/habits/planPrompts.ts:74`; C1a already moved the fixtures in
  `goalsProgress.test.ts`, `goalsRecap.test.ts`, `weeklyPlanLinkResults.test.ts`
  to Monday weeks, so expect their sources to need the switch to keep them green.
- **Objective:** switch Plans & Goals, Weekly Planning's reads of habit weeks,
  the briefing, the Assistant habit and summary reads to Monday weeks, point
  every stored-meal lookup at `storedMealSunday`, and delete `startOfWeek`.
- **Boundaries:** may touch: `src/lib/householdDate.ts` (delete `startOfWeek`
  only), `src/lib/householdDate.test.ts`, `src/lib/goalsRead.ts`,
  `src/lib/goalsRecap.ts`, `src/lib/goalsRecap.test.ts` (if it exists),
  `src/lib/goalsWeek.ts`, `src/lib/briefingRead.ts`, `src/lib/briefing.test.ts` (if needed),
  `src/app/api/assistant/v1/summary/route.ts`, `src/lib/assistant/summary.ts`,
  `src/lib/assistant/summaryReads.ts`, `src/lib/assistant/habitReads.ts`,
  `src/lib/assistant/serializeHabits.ts`, `src/lib/assistant/serializeGoals.ts`,
  `src/lib/assistant/goalReads.ts`, the matching `src/lib/assistant/*.test.ts`,
  `src/lib/assistant/serializeMealPlan.ts` (only `weekForDate` →
  `storedMealSunday`; its wire shape is C4), `src/lib/weeklyPlanWeek.ts`,
  `src/lib/weeklyPlanWeek.test.ts`, `src/lib/weeklyPlanMeals.ts`,
  `src/lib/weeklyPlanMeals.test.ts`, `src/lib/weeklyPlanLinkRead.ts`,
  `src/lib/weeklyPlanLinkResults.ts`, `src/lib/weeklyPlanLinkResults.test.ts`,
  `src/lib/weeklyPlanLinkVocabulary.ts` (comments only),
  `src/app/(app)/weekly-planning/page.tsx`, `src/lib/dashboard.ts` (only if
  it calls `startOfWeek`). Must not touch: Calendar files, C1a's files except
  `householdDate.ts`/its test, Meal Plan components, `prisma/`.
- **Specifics:**
  - Plans & Goals "This week" is Monday to Sunday; `goalsRecap.isRecapDay` is
    Monday and the recap covers the Monday to Sunday that just ended (pick 4).
  - Weekly Planning: `liveHabitsWeek` is removed (its callers use `mondayOf`,
    which is `startOfTrackingWeek`); the "last week" window in
    `weeklyPlanLinkRead.ts:116` and `weeklyPlanLinkResults.ts:89` reads the
    Monday to Sunday week before the planning week. A test proves that on
    Sunday Nov 29, 2026 the Next week tab's "last week" is Nov 23 to 29
    (fixing build 3's known "this week" wording on Sundays).
  - Assistant: habit `weekStart` on the wire is a Monday; goals `weekStart`
    too. The briefing and summary find today's meals through
    `storedMealSunday` (no behaviour change for meals).
  - `weeklyPlanMeals.ts` uses `storedMealSunday` (no behaviour change; its
    tests still pass unchanged).
- **Evidence required:** gauntlet outputs; `grep -rn "startOfWeek" src | grep
  -v generated` empty; the new Weekly Planning test name; changed file list.
- **Done criteria:** Fury re-runs; the grep is empty; Calendar files are not
  in `git diff --stat` for this commit.

### C2 - the data move for every-other-week habits and one-week chore changes
- **Status:** DONE (853c984), applied to dev
- **Objective:** a reviewed, additive-only migration that re-keys
  `Habit.anchorWeek` and `ChoreWeekOverride.weekStart` from Sundays to the
  Monday weeks Bryce chose, with a pure model of the move proven by tests.
- **Boundaries:** may touch: new `prisma/migrations/20261130000000_monday_weeks/migration.sql`,
  `prisma/schema.prisma` (the `///` comments on `anchorWeek`,
  `ChoreWeekOverride.weekStart`, `fromWeekday`, `toWeekday` only; no column,
  type, index or constraint change), new `src/lib/habits/mondayWeekMove.ts`,
  new `src/lib/habits/mondayWeekMove.test.ts`. Must not touch anything else.
- **The move (pick 1 and 2):**
  - `Habit.anchorWeek` on a Sunday S becomes S + 1 day (the Monday after).
    Monday to Saturday keep exactly the same on/off weeks; the Sunday joins
    the week before (it flips). Rows already on a Monday are left alone
    (idempotent).
  - `ChoreWeekOverride` keyed to Sunday S: `fromWeekday` 1 to 6 becomes S + 1;
    `fromWeekday` 0 becomes S - 6 (that Sunday ends the previous Monday week).
    `toWeekday` is unchanged (a move to Sunday now means the new week's
    Sunday, pick 2). Rows already on a Monday are left alone.
  - Both are single `UPDATE ... WHERE EXTRACT(DOW FROM col) = 0` statements in
    one migration; a header comment explains the meaning, why no unique key
    can collide (every new key is a Monday and every old key a Sunday), and
    that nothing is deleted. Never touches `User`. Add the dry-run `SELECT`s
    Fury runs first as comments.
- **Pure model and tests (`mondayWeekMove.ts`):** `anchorAfterMove(anchor)`
  and `overrideWeekAfterMove(weekStart, fromWeekday)` mirroring the SQL. The
  test re-implements the OLD Sunday-week rules locally (old `isDueWeek` with
  a Sunday `startOfWeek`, old `choreDayState` lookup by Sunday week) and
  compares them with the NEW engine (`schedule.ts`, `weekOverrides.ts`) after
  the move, day by day over two years spanning both DST changes, for anchors
  on many Sundays and every weekday mask: Monday to Saturday are identical,
  Sundays flip exactly as pick 1 says. For overrides: every combination of
  `fromWeekday` 0 to 6, action skipped or moved, `toWeekday` 0 to 6: the
  day the turn was taken FROM is excused or moved on the same real date
  before and after; a move whose target is a weekday 1 to 6 lands on the
  same real date unless it crosses Sunday (documented in the test name),
  and a move to Sunday lands on the new week's Sunday.
- **Evidence required:** the full SQL in the report; test output in both
  zones; `git diff --stat` showing only the boundary files;
  `npx prisma validate` passes.
- **Done criteria:** Fury reads the SQL line by line, runs the dry-run
  SELECTs on dev, applies with `npx prisma migrate deploy` after the
  `ep-hidden-pine-` host check, and re-runs the SELECTs (0 Sunday-keyed rows).

### C3 - weekdays read Monday first outside the Calendar
- **Status:** DONE (4c52e01)
- **Objective:** every weekday list, grid and letter row outside the Calendar
  shows Monday first using `TRACKING_WEEKDAYS`.
- **Boundaries:** may touch: `src/components/ChoreChart.tsx`,
  `src/components/ChoreChartSheet.tsx`, `src/components/ReportWeek.tsx`,
  `src/components/HabitMonthCalendar.tsx`, `src/components/HabitScheduleField.tsx`,
  `src/components/HabitManager.tsx`, `src/lib/habitVocabulary.ts` and its
  test, `src/lib/habitsPrompts.ts`, `src/lib/habitsStats.ts` (labels only),
  `src/lib/habitsReport.test.ts`, `src/lib/choreChart.ts` (day order only, if
  C1a's Monday week doesn't already order it), `src/lib/choreChart.test.ts`,
  `src/lib/mealPlanDates.ts` (only if a Monday-first name list is needed).
  Must not touch: Calendar files (`MiniMonth.tsx` keeps Sunday first),
  storage formats (the mask stays Sunday first).
- **Specifics:** the weekday picker on the habit form and the chore change
  sheet read M T W T F S S; a schedule summary like "Mon, Wed, Sun" lists
  Monday first; the Report's seven cells and the habit month calendar's rows
  start on Monday (the month calendar's leading blanks count from Monday).
  Saving a habit still writes the same Sunday-first mask (a test proves a
  Monday-first picker round-trips the same mask).
- **Evidence required:** gauntlet; a list of each screen changed; the mask
  round-trip test.
- **Done criteria:** Fury re-runs; Strange screenshots Habits, chore chart,
  Report, habit form, habit month calendar, and Calendar (unchanged).

### C4 - Meal Plan shows Monday to Sunday weeks, and Winnie's meal weeks follow
- **Status:** DONE (edf7204 lib and Assistant, 8d79388 page)
- **Added after C3:** may also fix the comment "The Sunday shout-out" at
  `src/lib/habitVocabulary.ts:261` (comment only).
- **Objective:** the Meal Plan page, Plan a week, delete a week, the recipe
  page's Add to meal plan, and the Assistant meal plan routes all use Monday
  to Sunday weeks as a VIEW over the unchanged Sunday-keyed rows (pick 3, 6).
- **Boundaries:** may touch: `src/lib/mealPlanDates.ts` (a browser `mondayOf(Date)`),
  new `src/lib/mealPlanMondayWeeks.ts` + test (pure: group stored plans into
  Monday view weeks), `src/lib/weeklyPlanMeals.ts` (reuse, not duplicate),
  `src/components/MealPlanList.tsx`, `src/components/CreatePlanSheet.tsx`,
  `src/components/WeekSummaryCard.tsx`, `src/components/PastMealWeeks.tsx`,
  `src/components/AddToMealPlanSheet.tsx`, `src/components/WeekCard.tsx`,
  `src/components/WeekGrid.tsx`, `src/app/(app)/kitchen/cooking/meal-plan/page.tsx`,
  `src/app/actions/mealPlans.ts`, `src/lib/mealPlanWrites.ts`, `src/lib/types.ts`
  (meal view types only), `src/lib/assistant/serializeMealPlan.ts`,
  `src/lib/assistant/mealPlanReads.ts`, `src/lib/assistant/openapiMealPlanPaths.ts`,
  `src/lib/assistant/schemasMealPlan.ts`, `src/lib/assistant/openapiHabitPaths.ts`
  and `src/lib/assistant/openapiGoalPaths.ts` (text only: any Sunday-first or
  Sunday-week wording becomes Monday, added after C1b), the three
  `src/app/api/assistant/v1/meal-plan/**/route.ts`, matching
  `src/lib/assistant/*.test.ts`, `src/lib/mealPlanDates.test.ts`,
  `src/lib/dashboard.ts`/test only if needed. Must not touch: `prisma/`,
  Calendar files, `WeeklyPlanMeals.tsx` unless the shared view needs a prop
  change (list it).
- **Specifics:**
  - A Monday view week M shows when the stored row for Sunday M - 1 exists or
    any saved meal falls on M to M + 6. Days are Monday first; Sunday's meals
    come from the next stored row. Coming up and Past weeks are Monday weeks.
  - Slot edits use the existing day-based actions (`setMealPlanEntryOnDay`,
    `clearMealPlanEntryOnDay`), keeping the optimistic update.
  - Plan a week offers Mondays (this week and the next three, as now); it
    creates the stored row for Sunday M - 1 through the existing create path.
  - Delete a week (parents and admins, one tap, no confirm) clears every meal
    on M to M + 6 across both stored rows and deletes the row for Sunday
    M - 1 only if it is then empty. New server action with the same role gate
    as `deleteMealPlan`.
  - Add to meal plan from a recipe: Monday weeks, day-based write.
  - "Which week is today" is still decided by the browser clock
    (`useToday`), as `mealPlanDates.ts` requires.
  - Assistant: `GET /meal-plan?weekOf=` returns `weekOf` = that day's Monday
    and seven days Monday to Sunday stitched from up to two stored rows;
    `planId` = the row holding Monday (or null) and a new `planIds` array of
    every row used; grocery-needs covers the same Monday week; the OpenAPI
    text says Monday. Day writes by date are unchanged.
  - Pure tests: grouping (a week split across two rows, a Sunday-only week,
    an empty planned week, a DST week), delete-week day range, Assistant
    `toWeek` Monday shape.
- **Evidence required:** gauntlet; the new action's role gate quoted; the
  Assistant response shape before and after.
- **Done criteria:** Fury re-runs; on dev (Fury or Strange) a meal saved on
  Sunday Dec 6 shows at the bottom of the Nov 30 week and in Winnie's week
  for any day Nov 30 to Dec 6; Strange screenshots Meal Plan phone and iPad.


- **C1a report (Stark):** 51 files, +575/-463. Added `dateInTrackingWeek(weekStart,
  weekday)` (weekday number to its date in a Monday week; replaces
  `addCalendarDays(weekStart, weekday)` in `choreWrites.ts`, `choreChart.ts`).
  Sunday checks changed: `choreChart.ts:106` (shout-out Monday),
  `habitInput.ts:115` (anchor Monday), `hours.ts:30-37, 73-79`. Gauntlet:
  tsc 0, eslint 0, 2625 tests pass in Denver and UTC (10 Calendar skips in UTC,
  pre-existing). **Fury's ruling:** the fixture-only edits to test files
  outside the list (habits, goals, Assistant, Weekly Planning tests) are in
  scope, because the contract ordered every Sunday-week expectation updated.
  Known until C3: Report cells are Monday first while their letters are Sunday
  first. Until C2 runs, Sunday anchors snap to the Monday before
  (they ship together, so production never sees that).
- **C1b report (Stark):** 21 files, +51/-79. `startOfWeek` deleted (grep empty);
  `mondayOf = startOfTrackingWeek`; `liveHabitsWeek` removed; goals recap on
  Monday; stored-meal lookups on `storedMealSunday`. New test "on Sunday Nov 29
  2026 the Next week tab's last week is Nov 23 to 29, not this week". Gauntlet:
  tsc 0, eslint 0, 2623 pass Denver, 2623 (10 Calendar DST skips) UTC.
- **C2 report (Stark):** migration `20261130000000_monday_weeks` (two UPDATEs,
  no DDL), `habits/mondayWeekMove.ts` + 6 tests (all 127 masks over 730 days
  around both DST changes; every from/action/to over 2026 and 2027). 2630 pass
  Denver and UTC. **Fury read the SQL line by line** (columns are
  TIMESTAMP(3) without zone, so DOW and day intervals are exact; collision
  argument holds: every old key is a Sunday, every new key a Monday).
  **Applied to dev 2026-11-29** after the `ep-hidden-pine-` host check:
  `migrate status` showed only this migration pending; dry run 0 Sunday
  anchors and 3 overrides (fromWeekday 4, 5, 6, weekStart Nov 1 to Nov 2);
  `migrate deploy` applied it; re-run 0 Sunday-keyed rows, 3 Monday-keyed.
  Note for production: the old deployment keeps serving until the new one is
  promoted, so a chore change saved in that minute would be Sunday-keyed and
  missed; tiny window, accepted, re-check with the SELECT after deploy is not
  possible for Fury (no production access).
- **C3 report (Stark):** 10 files, +34/-20: habit form picker, Manage list
  summaries, chore chart Default week, Report letters, habit month calendar
  (letters and leading blanks, `habitsStats.ts:251`). Mask round-trip test
  "weekday mask: a Monday-first picker (M T W T F S S) saves the same
  Sunday-first mask". 2631 pass Denver and UTC. Fury grep: no user-visible
  "Sunday" wording left that means the week's start.

### F1 - a Sunday-only row does not invent a week, and the dead meal actions go
- **Status:** DONE
- **Objective:** a stored row for Sunday S makes the Monday week S + 1 appear
  only when the row has no meals at all (a week planned with "Plan a week")
  or has a meal on Monday to Saturday (offsets 1 to 6); a row whose only meals
  are on its Sunday shows just the week before. Remove the Server Actions
  left with no caller after C4.
- **Boundaries:** may touch: `src/lib/mealPlanMondayWeeks.ts`,
  `src/lib/mealPlanMondayWeeks.test.ts`, `src/app/actions/mealPlans.ts`
  (delete `deleteMealPlan`, `setMealPlanEntry`, `clearMealPlanEntry` and any
  helper or import only they used), `src/components/WeekCard.tsx` (the comment
  naming `deleteMealPlan` only). Must not touch anything else.
- **Verification:** the preamble's gauntlet; `grep -rnw -e deleteMealPlan -e
  setMealPlanEntry -e clearMealPlanEntry src | grep -v generated` empty
  (comments included).
- **Evidence required:** gauntlet tails with counts; the grep; new test names.
- **Done criteria:** a test "a meal saved only on Sunday Dec 6 does not make
  an empty Dec 7 week" passes, and the existing "an empty planned week"
  test still passes.

### F2 - gate fixes, pass 1 (Vision and Captain)
- **Status:** DONE (20 files, +177/-72; 2648 pass Denver and UTC; new
  `clearMealOnDayAndPrune` and `deleteMealWeekRows` in `mealPlanWrites.ts`)
- **Objective:** fix Vision's and Captain's pass 1 blockers and the cheap
  notes, with no change to what any screen shows except removing the empty
  "next week" Vision found.
- **Boundaries:** may touch: `src/lib/mealPlanMondayWeeks.ts` + test,
  `src/lib/mealPlanWrites.ts`, `src/app/actions/mealPlans.ts`,
  `src/components/MealPlanList.tsx` (only if the reducers' signatures change),
  `src/lib/mealPlanDates.ts` + test, `src/lib/habits/mondayWeekMove.ts` + test,
  `src/lib/habits/schedule.ts` + test, `src/lib/habitsStats.ts` + test,
  `src/components/ReportWeek.tsx`, `src/components/HabitMonthCalendar.tsx`,
  `src/lib/weeklyPlanMealsRead.ts`, `src/lib/assistant/mealPlanReads.ts`,
  and comments only in `src/lib/habits/types.ts`, `src/lib/habitsToday.ts`,
  `src/components/HabitHoursStats.tsx`, `src/lib/assistant/serializeHabits.ts`,
  `src/lib/habits/progress.ts`. Must not touch: `prisma/`, Calendar files
  (`MiniMonth.tsx` keeps its own Sunday-first letters), docs (Fury does those),
  the Assistant `days/[date]/[slot]` route and its undo path.
- **Fixes:**
  1. (Vision BLOCKER) A stored row emptied of its last meal by clearing a
     Sunday (stored `dayOffset` 0) is deleted, and `deleteMealWeek` deletes the
     row holding the week's Sunday when its offset-0 clear empties it. Mirror
     both in `withoutMealOnDay` / `withoutMondayWeek`. Change the last test to
     expect `[]`; add "clearing the only Sunday meal does not make an empty next
     week" and "deleting the Nov 30 week leaves no Dec 7 week". Comment the known
     cost (an empty Plan-a-week row that gains and loses a Sunday meal goes too).
     This pruning is for the family's page actions only; Winnie's day route is
     unchanged (its undo restores entries, not rows).
  2. (Captain BLOCKER) The delete-a-week rule and the new prune move into
     `mealPlanWrites.ts` (`deleteMealWeekRows(monday)` and a family-path
     clear-and-prune helper): server-only, no session, no revalidate. The
     actions keep the session and role gates, the Monday check and
     `refreshMealPlanViews()`.
  3. (Captain BLOCKER) `mondayWeekMove.ts` uses `dayOfWeek` from
     `householdDate.ts`; delete `isSunday`. Add the dormant comment: "Dormant on
     purpose: no app caller; it proves migration 20261130000000_monday_weeks and
     guards stray Sunday anchors in schedule.ts." (adjust if fix 4 gives it a caller).
  4. (Vision NOTE, taken) `scheduleFromRow` treats a stray Sunday anchor (from a
     30-day Assistant undo or the old deployment) as the migration would:
     `startOfTrackingWeek(anchorAfterMove(anchor))`, with a test.
  5. (Captain NOTE, taken) `habitsStats.ts:251` uses
     `calendarDaysBetween(startOfTrackingWeek(first), first)`.
  6. (Captain NOTE, taken) one Sunday-first `WEEKDAY_LETTERS` beside
     `SHORT_DAY_NAMES` in `mealPlanDates.ts`, mapped through `TRACKING_WEEKDAYS`
     in `ReportWeek.tsx` and `HabitMonthCalendar.tsx`.
  7. (Captain NOTE, taken) move `localCalendarDate` / `localMidnight` from
     `mealPlanMondayWeeks.ts` into `mealPlanDates.ts`.
  8. (Captain NOTE, taken) `weeklyPlanMealsRead.ts` and `readMondayWeek` use
     `mealWeekStoredRanges` for the distinct stored Sundays.
  9. Comments: `habits/types.ts:40-41`, `habitsToday.ts:134`,
     `HabitHoursStats.tsx:43`, `serializeHabits.ts:95`, `habits/progress.ts:50`.
- **Verification:** the preamble's gauntlet plus `npm run build`;
  `grep -rnE "\(dayOfWeek\([^)]*\) \+ 6\) % 7|getDay\(\) \+ 6\) % 7" src | grep -v generated`
  shows only `startOfTrackingWeek` and the browser `mondayOf`.
- **Evidence required:** gauntlet tails with counts, the grep, new test names,
  `git show --stat HEAD`.
- **Done criteria:** Vision's probe scenario (plan Nov 30, add Mon and Sun Dec 6,
  clear Sunday or delete the week) gives no Dec 7 week, in a test.

- **C4 report (Stark):** C4a 13 files (+314/-58): `mealPlanMondayWeeks.ts`
  (119 lines, built on `weeklyPlanMeals.ts`), 9 tests, browser `mondayOf`,
  Assistant `toWeek` Monday shape (`weekOf` Monday, `planId` row holding
  Monday, new `planIds`, days Mon to Sun), OpenAPI text for meals, habits,
  goals. C4b 5 files (+105/-112): `deleteMealWeek` (gate `getVerifiedUser` +
  `MANAGER_ROLES`, one transaction), MealPlanList 360 to 336 lines,
  CreatePlanSheet and AddToMealPlanSheet on Mondays. 2640 pass Denver and
  UTC. Fury found a rule gap (a Sunday-only row invents an empty next week):
  F1.
- **F1 report (Stark):** 4 files (+25/-61); rule fixed; the three dead
  actions deleted (grep empty); tests "a meal saved only on Sunday Dec 6 does
  not make an empty Dec 7 week" and "a row with a Sunday meal and a Monday to
  Saturday meal shows both weeks, and clearing the last weekday meal drops the
  next week". Optimistic view runs the same `mondayWeekViews` over the
  reduced rows, so it matches the server. 2642 pass Denver and UTC.

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Captain | BLOCKED | 2: `mondayWeekMove.ts:9` private `isSunday` copies `dayOfWeek`; `deleteMealWeek` rule inline in the action, belongs in `mealPlanWrites.ts` | inline Monday offset `habitsStats.ts:251`; letter arrays in `ReportWeek`/`HabitMonthCalendar`; local Date helpers in `mealPlanMondayWeeks.ts`; distinct-Sundays step in 3 readers; dormant comment on `mondayWeekMove.ts`; stale comments `habits/types.ts:40`, `habitsToday.ts:134`; DESIGN.md Sunday cards wording; docs false: STRUCTURE.md `householdDate.ts` entry, `weekly-planning.md` Last week and Meals, `habits.md:161,164` (amendments A to E drafted) |
| 1 | Vision | BLOCKED | 1: an emptied Sunday row (clear the only Sunday meal, or delete a week) makes an unplanned empty next week appear | stray Sunday anchor via 30-day undo or old deployment flips Mon to Sat (harden); streak caches self-heal on next check, recommend admin Recompute after deploy (status line); stale comments; Friday plan prompt now leaves 3 days; gauntlet green, build green, 10 UTC skips pre-existing in 4 Calendar test files; migration model faithful line for line to 7f3722d |
| 2 | Captain | PASS | none | doc wording: `weekly-planning.md` Meals writes, STRUCTURE.md `storedMealSunday`/`sundayOf` sentence, `mondayWeekMove.ts` in the habits.md pure list (all applied at delivery) |
| 2 | Vision | PASS | none | `weekly-planning.md` "Plan a week" write claim false (fixed); stale `deleteMealWeek` comment (fixed); prune and week delete do not lock the row, a millisecond race could lose a meal (status.md follow-up); pruned rows make Winnie's undo refuse cleanly (accepted); stray Sunday anchor shows as "Keep its weeks" and saving unchanged is refused (pre-existing, rare); gauntlet green Denver 2648, UTC 2638 + 10 known skips, build green |
| 1 | Strange | PASS | none | real date was Sun Nov 29, every label true against it; Sunday night "This week" is the week ending tonight (in Bryce's phone test); Add to meal plan "Planned" tag misses a Sunday-only week (follow-up); delete-week trash 36px pre-existing (follow-up); one empty dev row Nov 29 from an earlier probe left as is; test data added and removed through the app |

## Handoff log

- 2026-11-29: mission opened; Banner dispatched to map every week-dependent
  spot. Next: mock as an Artifact for Bryce via the planning chat.
- 2026-11-29: **PAUSED by Bryce** (planning chat): build 8 now goes last,
  after builds 4, 5 and 6 ("I do want to prioritize building 4, 5, and 6
  over build 8 ... is there a way that we do build 8 at the very end since
  it's the biggest?"). Banner's map recorded above. No mock, no code. Resume
  when the planning chat says build 6 merged: sync with main first, re-grep
  (build 4 changes `HabitForm` and the habit sheets), then the mock.
- 2026-11-29: build 3 merged (PR #154). Its note for this build: switch
  `liveHabitsWeek` in `src/lib/weeklyPlanWeek.ts` and its test with the week
  (it becomes `mondayOf(today)`). Known until then: on Sundays the Next week
  tab's result lines say "this week". Also re-point `weeklyPlanLinkRead.ts`
  and `weeklyPlanLinkResults.ts` (they call `startOfWeek` / `previousWeek`).
- 2026-11-29: resumed (Bryce: "start build 8 when 4 and 6 merge"). Merged
  main (builds 3, 4, 5) as f74c99f, re-checked the map, counted dev rows,
  published the mock and sent it to the planning chat. Next: Bryce's picks,
  build 6 on main, sync, contracts.
- 2026-11-29: build 6 merged (PR #158); main merged here as 7f3722d. Bryce
  approved the mock ("yes to both", then directly "I agree with all your
  recommendations"). Contracts C1a, C1b, C2, C3, C4 written; preflight C1a
  0 hard failures, REVIEW items settled (`periodWindow` in `calendarPaging.ts`
  is only a comment; the Sunday `=== 0` checks are exactly the six known).
  Dispatching Stark on C1a.
- 2026-11-29: pass 2 Captain and Vision PASS, Strange pass 1 PASS. Gate
  notes applied to docs and one comment; phone test and follow-ups in
  status.md. Next: commit, record check, sync main, PR, merge, deploy check.

## Delivery

- **Merged** 2026-11-29 as PR #160, merge commit e833955. Production deploy
  dpl_E6f4JKupCA9kmVNmZoE13yP71jSi READY on marshee.themarshandco.com; the
  build hook applied `20261130000000_monday_weeks`. `git log
  origin/main..HEAD` was empty after merge.
- **Gates:** Vision PASS (pass 2), Captain PASS (pass 2), Strange PASS
  (pass 1). Gauntlet green on CI (5m12s).
- **Data:** dev before the move had 0 biweekly anchors and 3 Sunday-keyed
  chore overrides, all moved to Monday with the same real days; 0
  Sunday-keyed rows after. No stored meal moved.
- **Waiting on Bryce:** the phone test and "Recompute streaks once" in
  `.avengers/status.md`; review of STRUCTURE.md's tracking-week rule
  (added on Captain's ruling).
- **Left on purpose** (status.md "Open, not scheduled"): lock the
  `MealPlan` row before prune and week delete; the Add to meal plan
  "Planned" tag misses a Sunday-only week; the 36px delete-week button.
