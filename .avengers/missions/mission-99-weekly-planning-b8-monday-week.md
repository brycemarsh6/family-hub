# Mission 99: Weekly Planning build 8, Monday starts the week

**Project:** family-hub (Marshee)
**Status:** APPROVED, contracts being written (code waits for build 6 on main)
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

(Written after Bryce's yes on the mock.)

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|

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

## Delivery

(Not yet.)
