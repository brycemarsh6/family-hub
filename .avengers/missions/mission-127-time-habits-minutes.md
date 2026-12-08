# Mission 127: Time habits (hours or minutes)

**Project:** family-hub (Marshee)
**Status:** DELIVERING
**Started:** 2026-12-07 · **Updated:** 2026-12-07
**Branch:** `claude/habits-minutes-time-adjustment-8d6df0` (from `origin/main` at `8ac1d541`)
**Mock:** https://claude.ai/artifact/ThKeSmNRmiwTBq3kSpyfc9 (Bryce confirmed 2026-12-07)

## Brief

- **Goal:** An hours habit (mission 37) becomes a **Time** habit that
  counts in **Hours** (today's behaviour, unchanged) or **Minutes**, chosen
  on the habit form. A minutes habit like "Guitar, 120 min a week" logs
  15 or 30 minutes at a time and reads in minutes everywhere.
- **Done means:** on the habit form, Track reads "Checks | Time"; picking
  Time shows "Count in: Hours | Minutes"; a Minutes habit saves its goal
  (15 to 600 min, 15-min steps, default 60) and every surface that shows
  it (Today, Whole family, Manage, goal page, This week, dashboard tiles,
  stats, the log sheet, Winnie's API) reads minutes; the log sheet for it
  has − / + in 5-min steps, chips 15/30/45/60 min, starts at 30; an
  existing hours habit looks and behaves exactly as before; the Gauntlet
  passes in both timezones; gates pass; PR merged; production deploy READY.
- **Out of scope:** Time on chores (stays Checks only); changing hours
  habits' limits (30-min steps, 1 to 80 hours); converting existing habits;
  a per-day (not weekly) goal.

## Bryce's decisions (2026-12-07)

1. Wording as mocked: Track "Checks | Time"; "Count in: Hours | Minutes". (Bryce, on the card)
2. Log sheet for a minutes habit: − and + move 5 minutes; chips 15, 30, 45, 60 min; starts on 30 min as mocked. (Bryce, in chat: "the - and + should move in 5 but the preset chips can stay in 15 minutes increments until 60 min like in the mock")
3. Minutes goal: 15-min steps, 15 to 600, default 60. (Claude's pick, told to Bryce; he can change it)
4. Time stays habits-only; chores stay Checks. (Claude's pick, told to Bryce; he can change it)
5. The mock's helper lines ("Steps of 15 minutes, from 15 to 600" and "− and + move 5 minutes") are notes only, not shown on screen. (Bryce, on the card: "No, notes only")

## Structure calls (Fury)

- **New nullable column `Habit.timeUnit`** ("hours" | "minutes"; null on a
  checks habit; anything unknown reads as "hours"). Additive migration.
  Chosen over a third `track` value so every existing `track === "hours"`
  rule (always open, never required, weeks streak, pace) keeps working
  untouched; only limits and words branch on the unit.
- Entries and goals stay stored in minutes (they already are), so no data
  changes. Switching an existing habit's unit keeps the same amount of time
  (2 hours becomes 120 min).

## Danger register

From AGENTS.md, absolute for every agent:
- Never `npm run db:seed` / `db:reset`; scoped `db:seed-*` / `db:clean-*` only.
- Never a clean/reset script for `User`. Dev branch holds real family data: private.
- The migration is additive only (one nullable column); review the SQL before applying. Applied to dev by `prisma migrate dev` only on the Neon dev branch; production gets it from the Vercel build hook on merge.
- Never `git add -A` / `git add .`; stage by path; `git show --stat HEAD` after.
- No direct push to `main`; branch, PR, Gauntlet green, merge.
- Secrets never in git, chat or code.
- Hill only in bypass permissions mode; otherwise ask Bryce.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npx next build`

## Assembled

- Stark + Vision (always).
- Strange: the form, log sheet and rows change words people see.
- Captain: touches many files across lib, components and the API; a migration.
- Banner: the hours feature spans dozens of files; a touchpoint map before contracts.

## Contracts

Banner's brief (2026-12-07) mapped every touchpoint; its traps are folded
into the contracts below. Run **sequentially** (C1 → C2 → C3 → C4): each
builds on the one before, and parallel builders in one worktree would see
each other's half-done edits. Every contract keeps the Gauntlet green at its
end; a contract may touch a caller outside its main area **only** to pass a
changed type through mechanically (no new behaviour, no new words there).

### Shared definitions (all contracts)

In `src/lib/habitHoursVocabulary.ts` (C1 adds them; later contracts use them, never restate them):

- `TIME_UNITS = ["hours", "minutes"]`, `type TimeUnit`, `toTimeUnit(raw)`: anything unknown is `"hours"`.
- `TIME_LIMITS: Record<TimeUnit, …>`, all in minutes:
  - hours: entryStep 30, entryGrain 15, entryMin 30, entryMax 720, entryDefault 60, chips [30, 60, 120], targetStep 60, targetMin 60, targetMax 4800, targetDefault 300, paceStep 15 (today's numbers, unchanged).
  - minutes: entryStep 5, entryGrain 5, entryMin 5, entryMax 720, entryDefault 30, chips [15, 30, 45, 60], targetStep 15, targetMin 15, targetMax 600, targetDefault 60, paceStep 5.
  - `HOURS_LIMITS` stays only if still needed, and then its numbers are read from `TIME_LIMITS.hours` (one source of truth).
- Words for a minutes habit: amounts "5 min" … "720 min" (always "min", never "hour"); "45 of 120 min this week"; "75 min left · about 15 a day"; "120 min a week". Hours habits keep every word they have today.
- Track label "Hours" becomes **"Time"** (key stays `"hours"`; no data change). New field label **"Count in"**, options **"Hours" | "Minutes"**.
- Refusal words (exact): "Pick checks or time." · "Time is for habits, not chores." · "Time habits are for one person each, not Together." · "Time habits don't carry over." · "That habit tracks time." · "That habit doesn't track time." · "Time habits don't pay stars." · weekly goal: hours "Pick 1 to 80 hours a week.", minutes "Pick 15 to 600 minutes a week." · entry: hours "Pick a time from half an hour to 12 hours, in quarter hours." (unchanged), minutes "Pick a time from 5 minutes to 12 hours, in 5-minute steps."

### C1 — Data and rules: store a habit's time unit and check goals and entries by it

- **Status:** DONE (committed)
- **Boundaries:** may touch: `prisma/schema.prisma` (one nullable column `Habit.timeUnit String?` with a comment), new `prisma/migrations/20261207000000_habit_time_unit/migration.sql` (exactly `ALTER TABLE "Habit" ADD COLUMN "timeUnit" TEXT;`), `src/lib/habitHoursVocabulary.ts`, `src/lib/habits/habitRows.ts`, `src/lib/habits/hours.ts`, `src/lib/habits/habitWrites.ts`, `src/lib/habits/streakWrites.ts`, `src/lib/habitTapWrites.ts`, `src/lib/habitInput.ts`, `src/lib/habitTarget.ts`, `src/lib/goals.ts`, `src/lib/planItemWrites.ts`, `src/lib/weeklyPlanLinkRead.ts`, `src/lib/assistant/habitReads.ts`, `src/lib/assistant/undoModels.ts`, `src/lib/assistant/schemasHabits.ts` and `src/lib/assistant/schemasGoals.ts` (mechanical only: map today's `weeklyHours` to `weeklyMinutes = weeklyHours * 60, timeUnit: "hours"`), `src/lib/assistant/schemasRewards.ts` (the one star refusal word), `src/app/actions/habits.ts`, `src/app/actions/habitHours.ts`, `src/app/actions/planItems.ts`, `src/components/useHabitFormState.ts`, `src/components/PlanItemSheet.tsx`, `src/components/WeeklyPlanTargetSheet.tsx`, `src/components/HabitHoursFields.tsx`, `src/components/HabitFormWhenWho.tsx`, `src/lib/habitFormData.ts`, `src/lib/habitsHours.ts`, `src/lib/weeklyPlanLinkVocabulary.ts` (all six mechanical only: pass the new types and the unit through where C1 renamed or re-signed a function they call; no new words, no look change; preflight 2026-12-07 found they call `clampWeeklyHours`, `hoursInitialOf`, `paceMinutesPerDay`, `HabitTargetView` or send `weeklyHours`), and the matching `*.test.ts` files of every lib file named here. · must not touch: any other component, `src/lib/assistant/openapi*.ts`, `src/lib/assistant/serializeHabits.ts` (C4), `package.json`, `.env`, any other migration.
- **What:**
  1. Shared definitions above, in the vocabulary file. `checkEntryMinutes(minutes, unit)`; `checkWeeklyTarget(weeklyMinutes, unit)` (whole minutes, a multiple of targetStep, inside the range) and `checkTimeTarget(weeklyMinutesRaw, unitRaw, paceRaw)` replace `checkWeeklyHours`/`checkHoursTarget`/`clampWeeklyHours` (delete the old ones once unused). `TRACK_LABELS.hours.label` = "Time". New `TIME_UNIT_LABELS` = Hours / Minutes. `hoursInitialOf` carries `timeUnit`.
  2. Habit and plan-item inputs carry `weeklyMinutes` + `timeUnit` (not `weeklyHours`) through `checkHabitInput`, `validatePlanItemInput`, `habitInputFromPlan`, `PlanItemInput`, `planItemWrites`. `HabitTargetRequest` becomes `{ weeklyMinutes }`; the unit is read from the stored habit on the server. `HabitTargetView` gains `timeUnit` and `weeklyMinutes`.
  3. `StoredHoursFields` and `hoursFromRow` carry `timeUnit`. `habitColumns`: a checks habit stores `timeUnit: null`; a time habit stores `toTimeUnit(input)`, with its goal snapped to the unit's step and clamped to the unit's range (default by unit). `scheduleChanged` does **not** compare the unit (the stored minutes don't change).
  4. `paceMinutesPerDay` rounds up to the unit's paceStep (hours 15, minutes 5); `hoursWeek` takes the unit.
  5. `logHours` and `addHabitTime` check and clamp by the stored habit's unit (select `timeUnit` in the guard), so a 5-minute entry on a minutes habit saves as 5, and on an hours habit is refused as today.
  6. Every explicit Prisma `select` naming hours fields adds `timeUnit` (Banner: `streakWrites.ts` SCHEDULE_SELECT, `weeklyPlanLinkRead.ts` habits select, `assistant/habitReads.ts` HABIT_SELECT, the `addHabitTime` guard). `HABIT_COLUMNS` in `undoModels.ts` gains `timeUnit` like `paceDays`.
  7. The refusal words above, wherever today's hours refusals live.
- **Verification:** `npx prisma generate` → ok; `npx tsc --noEmit` → 0 errors; `npx eslint .` → 0 errors; `npm test` → all pass; the `TZ=UTC` test command in the Gauntlet → all pass. Do **not** run any `prisma migrate` command (Fury applies the migration to the dev branch after reviewing it).
- **Evidence required:** the migration SQL in full; test counts before and after for both test commands; the tail of tsc and eslint output; new tests proving: a minutes habit accepts a 5-minute entry and 45-minute goal, refuses 0, 7 and 610; an hours habit still refuses 15 and 45-minute goals and accepts 30/45-minute entries in quarter hours; `toTimeUnit(null)` is hours; `habitColumns` clears the unit on checks; pace for 75 min over 5 days on minutes is 15, on hours is 15, for 70 min over 3 days on minutes is 25.
- **Done criteria:** Fury re-runs the Gauntlet's tsc and both test commands; `git diff --stat` stays inside the boundaries; `grep -rn "weeklyHours" src` shows only the Assistant API's public field and its mechanical mapping.
- **Report:** Stark DONE. 35 files, +383/−199. Migration is the one ALTER above. Tests 3151 → 3161 both timezones. Fury re-ran: tsc 0 (after `npm ci`: the worktree's node_modules dated 2026-09-05 lacked canvas-confetti, @dnd-kit, html-to-image, @vercel/blob), eslint 0, `npm test` 3161/3161, TZ=UTC 3161 (3151 pass, 10 skipped). Migration reviewed and applied to dev (`ep-hidden-pine`, `prisma migrate deploy`). Builder notes carried to C2/C4: `habitsRead.ts` builds `PlanHours` without `timeUnit` (C2); `viewOf` passes `"hours"` to the pace on purpose (C2); `serializeHabits.ts` calls `hoursWeek` without a unit (C4); `logHours` and `setHabitTarget` each read `timeUnit` with one extra `findUnique` because `HabitForAction` lives in `habitsRead.ts` (C2 may fold it in); `LATE_COLUMNS.Habit` gained `timeUnit` so older audit copies stay undoable.

### C2 — Words and views: every place an hours habit is drawn reads its unit

- **Status:** DONE (committed)
- **Boundaries:** may touch: `src/lib/habitsHours.ts`, `src/lib/habitHoursVocabulary.ts` (phrases only), `src/lib/habitChanges.ts`, `src/lib/goalsProgress.ts`, `src/lib/goalsRecap.ts`, `src/lib/weeklyPlanLinkVocabulary.ts`, `src/lib/weeklyPlanLinkResults.ts`, `src/lib/weeklyPlanLinkRead.ts`, `src/lib/habitsFamily.ts`, `src/lib/habitsToday.ts`, `src/lib/habitsRead.ts`, `src/lib/habitsStatsRead.ts`, `src/lib/goalsRead.ts`, `src/lib/habitLookNote.ts`, `src/components/HabitHoursStats.tsx` (its literal words only), `src/components/PlanItemRow.tsx` (its label only), and the matching `*.test.ts` files. · must not touch: the schema, migrations, any write or validation file from C1, other components, `src/lib/assistant/*`.
- **What:** `formatHours` stays hours-only. Add one unit-aware formatter set (`formatTime(minutes, unit)`, the unit word, `formatAmount(minutes, unit)`, `timeAWeek(target, unit)`, done/left/pace/last-week text) used by every builder. `HoursRowView` gains `unit` and `viewOf`/`RowContext`/`addHoursMinutes` keep it. `HoursSpec`, `PlanHours`, `managerHours`, `buildHoursStats` carry it. Minutes words exactly as the shared definitions; the pace number shows exact minutes ("about 15 a day"). `HOURS_PHRASES.hoursHabit` becomes "Time habit". Stats on a minutes habit: "Total minutes", "Minutes by day", the bar's hidden word "minutes", "Switched to time on {date}" for both units. Weekly Planning texts ("45 of 120 min") and the goals recap's `hoursText` follow the unit.
- **Verification:** tsc, eslint, both test commands, as C1.
- **Evidence required:** test counts before and after; new tests pinning: "45 of 120 min this week", "75 min left · about 15 a day", "120 min a week", "Thu · 20 min" (a stats entry), a 20-minute minutes entry never reads "¼", and every existing hours string unchanged (the old tests still pass untouched except where a refusal or label word changed by design).
- **Done criteria:** Fury re-runs; `grep -rn "formatHours(" src --include=*.ts*` shows no caller that can be handed a minutes habit.
- **Report:** Stark DONE. 12 files, +145/−55, inside the boundary. Tests 3161 → 3168. Fury re-ran: tsc 0, eslint 0 errors (1 old warning, WeeklyPlanSession.tsx), both test commands 3168 pass. `hoursAWeek` replaced by `timeAWeek(target, unit)`; new `formatTime`, `timeUnitWord`. HabitHoursStats.tsx chart labels moved to `formatTime` (past "literal words only", needed so 20 min never reads "¼"; Fury accepts). Handed to C3: `WeeklyPlanTargetSheet.tsx:45` still calls `formatHours`; `HoursLogSheet.tsx` must pass the unit to `formatAmount`; `formatAmount` and `hoursDoneText` default their unit to "hours" (C3 makes it required).

### C3 — The screens: Time on the form, Count in, the goal stepper and the log sheet

- **Status:** DONE (committed)
- **Boundaries:** may touch: `src/components/HabitHoursFields.tsx`, `src/components/useHabitFormState.ts`, `src/components/HabitFormWhenWho.tsx`, `src/components/HabitForm.tsx`, `src/components/PlanItemSheet.tsx`, `src/components/WeeklyPlanTargetSheet.tsx`, `src/components/HoursLogSheet.tsx`, `src/lib/habitFormData.ts`, `src/lib/habitTarget.ts` (view fields only), `src/lib/weeklyPlanLinkVocabulary.ts` (target sheet label and stepper unit only), `src/lib/habitsHours.ts` (only to make the `unit` parameter of `formatAmount` and `hoursDoneText` required and fix their callers), and their `*.test.ts`. · must not touch: the schema, migrations, write rules, `src/lib/assistant/*`.
- **What:** Track shows "Checks | Time". With Time lit, a **Count in** segmented field (Hours | Minutes, using the existing `Segmented`) sits right under Track, then the goal: hours "Hours a week" stepper in whole hours 1 to 80 (unchanged); minutes "Minutes a week" stepper in 15-min steps 15 to 600, default 60, reading "120 min". Switching unit keeps the same time where it fits: hours→minutes keeps the minutes (over 600 clamps to 600), minutes→hours rounds to the nearest whole hour (at least 1). Editing a 75-minute habit opens on 75 (never rounded). The plan sheet (goal page) gets the same fields. The Weekly Planning target sheet steps by the habit's unit. The Weekly Planning target sheet's "Was …" note uses `formatTime` with the habit's unit (today `formatHours`, line 45). The log sheet reads its limits and words from the row view's unit: minutes = − and + by 5, chips 15/30/45/60 min, starts on 30; hours unchanged. No new colors, Lucide icons only, 48px targets.
- **Verification:** tsc, eslint, both test commands; `npx next build` → ok.
- **Evidence required:** test counts; tests for the unit switch conversion (120→2 hours, 75→1 hour, 30→1 hour, 3 hours→180, 12 hours→600) as a pure function; build tail.
- **Done criteria:** Fury re-runs; Strange screenshots the form, the log sheet, a Today row and the stats page for both units at 390 and 820, light and dark.
- **Report:** Stark DONE. 13 files, +164/−74, inside the boundary. Tests 3168 → 3169. `switchTimeUnit` in `habitTarget.ts`, tested (120→120, 75→60, 30→60, 15→60, 180→180, 720→600, 4800→600). Builder ran `next build` ok. Fury re-ran tsc 0, eslint 0 errors, both test commands 3169 pass. Not yet seen in a browser (Strange). Notes: STRUCTURE.md still names `HOURS_LIMITS`/`checkHoursTarget` (Fury, delivery).

### C4 — Winnie's API: create, edit and read a minutes habit

- **Status:** DONE (committed)
- **Boundaries:** may touch: `src/lib/assistant/schemasHabits.ts`, `src/lib/assistant/schemasGoals.ts`, `src/lib/assistant/serializeHabits.ts`, `src/lib/assistant/openapiHabitPaths.ts`, `src/lib/assistant/openapiGoalPaths.ts`, `src/app/api/assistant/v1/habits/route.ts`, `src/app/api/assistant/v1/habits/[id]/route.ts`, `src/app/api/assistant/v1/habits/[id]/hours/route.ts` (comment), and their `*.test.ts`. · must not touch: everything else.
- **What:** Create and patch accept optional `timeUnit` ("hours" | "minutes", default "hours") and optional `weeklyMinutes`; `weeklyHours` stays for hours habits (back-compatible). A minutes habit needs `weeklyMinutes`; giving both is refused. `habitInputFromRow` round-trips `weeklyMinutes` + `timeUnit`, so patching a 75-minute habit's title keeps 75. Habit JSON gains `timeUnit` (null on checks). The docs say the entry rule per unit (hours: 30 to 720 in 15s; minutes: 5 to 720 in 5s). No endpoint added or removed.
- **Verification:** tsc, eslint, both test commands, `npx next build`.
- **Evidence required:** test counts; tests for create minutes, patch title on a 75-minute habit, both-fields refusal, JSON `timeUnit`.
- **Done criteria:** Fury re-runs; Vision audits the whole branch.
- **Report:** Stark DONE. 10 files, +161/−20. Tests 3169 → 3176. Fury re-ran: tsc 0, eslint 0 errors, both test commands 3176 pass, `next build` ok. Refusals: "Send weeklyHours or weeklyMinutes, not both.", "A minutes habit takes weeklyMinutes, not weeklyHours." Plan-item bodies take the same fields (past the habit-only wording; same files, Fury accepts). Note: plan-item JSON in `serializeGoals.ts` has no `timeUnit` (outside C4; a fix contract after the gates).

### C5 — Gate fixes, pass 1 (Vision 1 and Captain 1 blockers, plus cheap notes)

- **Status:** DONE (committed)
- **Boundaries:** may touch: `src/lib/assistant/schemasGoals.ts`, `src/lib/assistant/schemasHabits.ts`, `src/lib/assistant/serializeGoals.ts`, `src/lib/assistant/openapiGoalPaths.ts` (the plan-item `timeUnit` field only), `src/components/useHabitFormState.ts`, `src/components/PlanItemSheet.tsx`, `src/components/HabitHoursFields.tsx`, `src/components/WeeklyPlanTargetSheet.tsx`, `src/lib/habitsRead.ts` (`HabitForAction` and `loadHabitForAction` only), `src/app/actions/habits.ts`, `src/lib/habitTapWrites.ts`, `src/lib/habitTarget.ts`, `src/lib/weeklyPlanLinkVocabulary.ts` (the `hoursResultText` default only), new `src/lib/habitsHoursWords.test.ts`, and the `*.test.ts` of every file named. · must not touch: the schema, migrations, `package.json`, STRUCTURE.md and `docs/` (Fury moves the doc entry), everything else.
- **What:**
  1. **Vision B1.** A plan-item PATCH on a linked minutes habit keeps its unit: in `patchedPlanItemRaw` the unit defaults to the item's stored unit (`current.hours?.unit`) when the body names none, and `timeGoalRefusal(body, storedUnit)` runs, so `weeklyHours` on a minutes item gets "A minutes habit takes weeklyMinutes, not weeklyHours." Tests: `{track:"hours", weeklyMinutes:120, paceDays:"monsat"}` on a minutes item stays minutes; `weeklyMinutes:150` on it is accepted as minutes (not refused with hours words). Create keeps its "hours" default, and with `track:"hours"` and no goal the refusal is the unit's goal sentence again (default the unit before the check; Vision note).
  2. **Plan-item JSON** (`serializeGoals.ts`) gains `timeUnit` on its `hours` object, documented in `openapiGoalPaths.ts`. No endpoint added or removed.
  3. **Vision B2.** On the habit form and the plan sheet, picking Minutes starts the goal at 60 (Hours at 5 hours) unless the goal is the person's own (a stored time habit's goal, or the stepper has been tapped); then `switchTimeUnit` converts as today. A stored 2-hour habit switched to Minutes still reads 120 min.
  4. **Captain B1.** `HabitForAction` gains `timeUnit: TimeUnit` (set in `loadHabitForAction` from the row it already loads). Delete the extra `findUnique` in `actions/habits.ts` `setHabitTarget` (and its `db` import) and in `habitTapWrites.ts` `logHours`; both use `habit.timeUnit`.
  5. **Captain B2 + note.** Pure helpers in `habitTarget.ts` beside `switchTimeUnit`: where a goal stepper starts for a stored goal and unit, and how one tap moves it (clamped, by the unit's step). `weeklyTargetRange(unit)` is used by `WeeklyPlanTargetSheet.tsx`; both the sheet and `HabitHoursFields.tsx` use the shared helpers instead of inline math.
  6. **Notes, cheap:** drop the `unit = "hours"` default on `hoursResultText`; one `weeklyHours`→minutes conversion and one refine exported from `schemasHabits.ts` and used by `schemasGoals.ts`; move the unit-word tests out of `habitsHours.test.ts` into new `habitsHoursWords.test.ts` (header names its module and sibling) so it falls back under 350 lines; add one undo test naming a Habit audit copy saved before `timeUnit` existed (beside the stars one), if it fits the files above, else note it.
- **Verification:** tsc, eslint, both test commands, `npx next build`.
- **Evidence required:** counts before (3176) and after; the new tests by name; `grep -n "findUnique" src/app/actions/habits.ts src/lib/habitTapWrites.ts`; `wc -l src/lib/habitsHours.test.ts`.
- **Done criteria:** Fury re-runs; Vision pass 2 and Captain pass 2.
- **Report:** Stark DONE. Tests 3176 → 3183. Fury re-ran: tsc 0, eslint 0 errors, both test commands 3183 (UTC 10 skipped), `next build` 0. No Habit `findUnique` left in `actions/habits.ts` or `habitTapWrites.ts`. `habitsHours.test.ts` 368 → 328. New helpers in `habitTarget.ts`: `startingTarget`, `stepTarget`, `targetStepperValue`, `targetAfterUnitSwitch`. Not done (outside its files): the undo test for a pre-`timeUnit` Habit copy (a NOTE carried to Delivery). Fury moved the STRUCTURE.md entry to `docs/structure/habits.md` "Time habits" (Captain note).

### C6 — Gate fixes, Captain pass 2

- **Status:** DONE (committed `43e5bf58`)
- **Boundaries:** may touch: `src/lib/habitsHours.test.ts` (header comment only), `src/lib/assistant/schemasGoals.ts` (imports and the `toTimeUnit` call only) · must not touch: everything else.
- **What:** the test header names what it pins and its sibling `habitsHoursWords.test.ts` (Captain 2 BLOCKER); the two `habitHoursVocabulary` imports become one; drop the needless `toTimeUnit` on an already typed unit.
- **Verification:** tsc, eslint, npm test.
- **Report:** Stark DONE. tsc 0, eslint 0 errors, npm test 3183 pass. Fury re-ran tsc and eslint on both files. Fury committed it with the `docs/structure/habits.md` stepper rule (every time-goal stepper goes only through the `habitTarget.ts` helpers; Captain's wording note "time-goal" applied after).

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCKED | B1 plan-item PATCH defaults a minutes habit to hours; B2 picking Minutes starts at 300 min, not 60 | 7 notes: serializeGoals timeUnit; plan-item no-goal refusal words; legacy NULL backfilled on edit (harmless); undo test for pre-timeUnit copy; switched habit's old 5-min entries read as quarters; 75→hours→minutes lands on 60 (by rule); extra findUnique reads |
| 1 | Captain | BLOCKED | B1 Server Action reads Habit directly (habits.md: a third reader is a BLOCKER); B2 `weeklyTargetRange` has no app caller | STRUCTURE.md entry over 15 lines (move to habits.md); start/step logic duplicated; weeklyHours conversion twice; old duplicate refusal words; label typed twice; hidden hours defaults; `unit` vs `timeUnit` naming; HOURS_LIMITS mostly test-only; habitsHours.test.ts over 350 |
| 1 | Strange | BLOCKED-ON-ACCESS | could not sign in (refused real passwords and forging a session, correctly) | none |
| 2 | Vision | PASS | none | label typed twice; hidden hours defaults (`hours.ts:62`, `HabitTargetFacts.timeUnit?`); undo test for a pre-timeUnit copy still unwritten |
| 2 | Captain | BLOCKED | B1 `habitsHours.test.ts` header still claims the unit words and doesn't name its sibling | none new |
| 2 | Strange | PASS | none | Count in sits at the top while the goal it changes is under Who (as C3 asked; the mock had them together); on a phone the "60 min" chip wraps alone (`CHIP` px-5, px-4 would fit); 11 hours to Minutes clamps to 600 and loses the 11 silently (by rule); `Segmented` is 44px, not 48 (pre-existing); `PlanItemSheet` not rendered (Bryce's phone test covers it) |
| 3 | Captain | PASS | none | mission file behind the branch (fixed here); stepper rule read literally covered the Checks "Times" stepper, reworded to "time-goal"; undo test carried |

## Handoff log

- 2026-12-07 — Mock confirmed by Bryce; mission file written; Banner dispatched to map every hours touchpoint.
- 2026-12-07 — Banner's brief in; C1 to C4 written. Preflight C1: 2 hard failures, both false (a code snippet read as a path; `prisma/schema.prisma` is exempt from the cap per STRUCTURE.md); its REVIEW lines found 6 callers outside C1, added to C1 as pass-through only. `.env` symlinked to the main checkout (dev host `ep-hidden-pine` checked). C1 dispatched.
- 2026-12-07 — C1 DONE and verified by Fury; migration applied to dev; committed. C2 dispatched.
- 2026-12-07 — C2 DONE, verified, committed. C3 widened by one file (habitsHours.ts, to drop the hidden "hours" default on two formatters). C3 dispatched.
- 2026-12-07 — C3 DONE, verified, committed. C4 dispatched (also: `serializeHabits.ts` must pass the unit to `hoursWeek`).
- 2026-12-07 — C4 DONE, verified, committed. Fury updated STRUCTURE.md and `docs/structure/weekly-planning-make.md` to the new names (each name checked by grep). Vision, Captain and Strange dispatched on the whole branch.
- 2026-12-07 — Vision 1 and Captain 1 BLOCKED (2 blockers each, all small, all accepted). Batched into C5 with the cheap notes. Strange held until C5 lands (B2 changes what the form shows; one dev server, one build at a time).
- 2026-12-07 — C5 DONE, verified, committed; doc entry moved. Vision 2, Captain 2 and Strange 1 dispatched.
- 2026-12-07 — Vision 2 PASS. Captain 2 BLOCKED (test header). Strange 1 could not sign in; Bryce away from the Mac window. C6 dispatched.
- 2026-12-07 — C6 DONE, verified, committed with the stepper rule. Captain 3 PASS. Fury built a temporary, never-committed review page (`src/app/(app)/zz-strange-harness/`, plus one `/zz-strange-harness` entry in `src/proxy.ts` PUBLIC_ROUTES) rendering the real components with fake data, as in mission 122; `pageGuards.test.ts` correctly fails while it exists. Strange 2 dispatched against it.
- 2026-12-07 — Strange 2 PASS (no blockers; dark forcing verified; console clean on all 10 views). Review page and proxy line removed; `git diff origin/main -- src/proxy.ts` empty. Delivery.

## Delivery

- **Gates:** Vision PASS (pass 2), Captain PASS (pass 3), Strange PASS (pass 2).
- **Gauntlet at delivery (Fury):** tsc 0; eslint 0 errors (1 old warning, `WeeklyPlanSession.tsx:146`); `npm test` 3183 pass; UTC run 3173 pass + 10 skipped; `next build` ok.
- **Migration:** `20261207000000_habit_time_unit` adds nullable `Habit.timeUnit` (additive; applied to dev; the Vercel build applies it to production).
- **Bryce's phone checks:** in `.avengers/status.md` ("Time habits in minutes").
- **Deliberate leftovers (NOTES, not this mission's job):**
  - Undo test for a Habit audit copy saved before `timeUnit` existed (beside the stars one).
  - A habit switched from hours to minutes keeps its old entries; any 5-minute entries logged before the switch would show as quarters if it switches back.
  - The "Time habit" label is typed twice; hidden hours defaults remain at `hours.ts:62` and `HabitTargetFacts.timeUnit?`; `unit` vs `timeUnit` naming; `HOURS_LIMITS` mostly used by tests; old duplicate refusal words.
  - Strange's polish: "60 min" chip wraps on phones; Count in far from the goal stepper; an 11-hour goal switched to Minutes clamps to 600 silently.
  - CLAUDE.md is at 249 of 250 lines; it was not touched.
