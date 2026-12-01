# Mission: A habit under a shared goal can't turn Private

**Project:** family-hub (Marshee)
**Status:** DELIVERED
**Started:** 2026-11-30 · **Updated:** 2026-11-30

## Brief

- **Goal:** Close the gap mission 103's Vision gate found (its "Deliberate
  leftovers"): a habit already filed under a goal the other person can see
  (a goal that is not private) can still be switched to Private from the
  habit editor or by Winnie, so the spouse keeps seeing its name under that
  goal. Mission 103 already blocks the reverse (filing a private habit under
  a shared goal, `attachHabitToGoal` with `fitsPrivacyOf`).
- **Done means:**
  1. Saving a habit with Private on is refused, with a clear error, when the
     habit was not private before and sits under at least one goal that is not
     private. This holds for the app's `updateHabit` action AND the Assistant
     API `PATCH /habits/{id}`, because both go through the one shared write
     `src/lib/habits/habitWrites.ts` `updateHabit`.
  2. The rule reuses `fitsPrivacyOf` in `src/lib/habits/access.ts` (no second
     copy of the rule).
  3. The habit editor (`/habits/[id]/edit`) does not offer the Private switch
     for such a habit: it mirrors mission 103's existing `privateHidden`
     pattern (hidden switch, save sends not private). This also stops the
     "hours + Just me turns Private on" auto-rule from producing a refused
     save.
  4. A habit that is ALREADY private under a shared goal (old data from before
     this fix) is left alone: its switch still shows so it can be turned off,
     and saving it is not refused.
  5. Pure tests in `src/lib/habits/` cover the rule; the gauntlet is green.
- **Out of scope:** changing a goal from private to shared while private
  habits sit under it (a separate gap, a follow-up for the planning chat);
  wording ideas from mission 103 (Private helper text); data clean-up of old
  rows.

## Danger register

From AGENTS.md, absolute: never `db:seed` / `db:reset`; never a clean or reset
script for `User`; migrations additive only (none expected here); secrets
never in git or chat; never push to `main` (branch, PR, Gauntlet, merge);
never `git add -A` / `git add .`; the dev branch holds real family data,
treat it as private.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`

## Assembled

- Stark + Vision (always). Vision also carries the cheap structure checks
  (file caps, habit policy lives in `src/lib/habits/`, no new dependency).
- Strange: the editor changes what a person sees (one switch hidden).
- Captain: out. Small diff, no new module; Vision covers placement.
- Banner: out. Fury read the code inline.

## Decisions

- **Mirror, don't ask.** Mission 103 already hides the Private switch with
  no explanation where a habit can't be private (`privateHidden`, a Together
  topic). Hiding it the same way here is that pattern, so per the brief it
  needs no question for Bryce. Wording for a helper line stays on mission
  103's list of wording ideas.
- **Refuse turning Private on, not being private.** The server refuses only
  the change from not private to private. Old rows already private under a
  shared goal stay editable, so nobody is locked out of a habit they own.

## Contracts

### C1: server rule, editor, tests

- **Objective:** Refuse turning a habit Private while it sits under a goal
  that is not private, in the shared write and both callers, and hide the
  Private switch in the editor for such a habit.
- **Boundaries, may touch:**
  - `src/lib/habits/access.ts` (a small pure helper built on `fitsPrivacyOf`)
  - `src/lib/habits/access.test.ts` (or a new `src/lib/habits/*.test.ts`)
  - `src/lib/habits/habitWrites.ts` (`updateHabit`: the check inside its
    transaction)
  - `src/app/actions/habits.ts` (`updateHabit` action: map the refusal to
    `{ error }`)
  - `src/app/api/assistant/v1/habits/[id]/route.ts` (map the refusal to a
    400 via `toWriteFailure(invalid(...))`)
  - `src/lib/habitGoalFiling.ts` (the refusal words live beside
    `HABIT_PRIVATE_GOAL_SHARED`)
  - `src/lib/habitFormData.ts`, `src/app/(app)/habits/[id]/edit/page.tsx`,
    `src/lib/habitsRead.ts` (only if needed to load "under a shared goal")
  - `src/components/HabitForm.tsx`, `src/components/useHabitFormState.ts`
    (only to pass the existing `privateHidden`)
- **Must not touch:** `prisma/schema.prisma`, `src/lib/planItemWrites.ts`
  (its `updateHabit` calls never send `isPrivate`), `goalWrites.ts`,
  `CLAUDE.md`, `STRUCTURE.md`, `package.json`.
- **Verification:** the gauntlet above, all green; a pure test showing:
  turning private under a shared goal refused; under only private goals
  allowed; no goals allowed; already private stays allowed; turning private
  off always allowed.
- **Evidence required:** command outputs (pass counts), the diff stat, and
  the file:line of each guard.
- **Done criteria:** Fury reads the diff; Vision re-runs the gauntlet.

## Log

- 2026-11-30: Fury read mission 103's follow-ups and the code. Every habit
  save (app action, Winnie's PATCH) ends in `habits/habitWrites.ts`
  `updateHabit`; `planItemWrites.ts` calls it too but never with
  `isPrivate`. The reverse direction is already refused by
  `attachHabitToGoal` (mission 103). C1 dispatched to Stark.
- 2026-11-30: C1 done and committed (gauntlet green, 2696 tests). Vision and
  Strange dispatched.

## Gates, pass 1 (2026-11-30)

- **Vision: BLOCKED.** Gauntlet green (re-run). One blocker: the Weekly
  Planning "Edit everything" sheet (`WeeklyPlanStepSheets.tsx`) edits an
  existing habit through `HabitForm` without `privateHidden`, so there the
  switch still shows and Hours + Just me turns Private on, then the save is
  refused. Server stays safe. Notes: a millisecond race with
  `attachHabitToGoal` (two transactions at once); Assistant undo restores row
  copies directly and could put back Private after a later filing; the guard
  checks "was not private" twice (redundant); `habitsRead.ts` 417 lines
  (already past the 350 soft cap).
- **Strange: PASS.** In the running app (dev branch, test rows made and
  removed through the UI) at 375 and 1180, light and dark: shared goal hides
  Private (also after tapping Hours); private goal shows it; a stale editor's
  refused save shows the words in the form's warn alert and nothing saves;
  old data (private under a shared goal) keeps its switch and saves; turning
  it off works and the switch is gone next visit. Notes: the hidden switch
  explains nothing (a muted helper line is a wording idea for Bryce, beside
  mission 103's); `ToggleSwitch` hit area 56x44, under 48 (existing
  component); making a goal shared over a private habit is still allowed
  (follow-up already listed).
- F1 dispatched to Stark.

### F1: the Edit everything sheet

- **Objective:** pass `privateHidden={data.privateHidden}` to the
  `HabitForm` in the "Edit everything" sheet. (The redundant guard stays:
  its early checks skip the goal query on every ordinary save.)
- **Boundaries, may touch:** `src/components/WeeklyPlanStepSheets.tsx`.
  Must not touch anything else.
- **Verification / evidence / done:** the gauntlet green; diff stat.

## Gates, pass 2 (2026-11-30)

- **Vision: PASS.** Gauntlet re-run with exit codes: tsc, eslint,
  `npm test` 2696 pass, UTC 2686 pass and 10 skipped, Los Angeles 2696 pass,
  build. The Edit everything sheet now passes `privateHidden`; no other
  `HabitForm` with an existing habit lacks it. Note: the phone test names a
  Together goal only; a non-private Mine goal follows the same rule.
- **Strange: PASS** (pass 1). **Captain:** not assembled.

- Renumbered from 104 to 105 while merging main: PR #169 (Winnie API
  announcements) merged first as `mission-104-winnie-api-announce.md`.
  Commits on this branch before the renumber say "Mission 104".
- Renumbered again, 105 to 106: PR #171 (security fixes) merged first as
  `mission-105-security-fixes.md`.

## Deliberate leftovers and follow-ups

- Making a goal shared while a private habit sits under it is still allowed
  (the same leak from the goal's side). A follow-up for the planning chat.
- Assistant undo restores row copies directly, so undoing an old "make not
  private" after the habit was filed under a shared goal puts Private back.
- A millisecond race between turning Private on and `attachHabitToGoal`
  (two transactions at once). Recorded, not fixed.
- Wording idea for Bryce: a muted helper where the hidden switch would be,
  for example "Under a goal others can see, so it can't be private", beside
  mission 103's wording ideas.
- `ToggleSwitch` hit area measured 56x44, under the 48px headline (existing
  component).
- Trend: `habitsRead.ts` 417 lines (past the 350 soft cap), `habitWrites.ts`
  344.

## Delivery

- Merged as PR #170 (merge commit de8571b) on 2026-11-30 after the
  Gauntlet passed. The Vercel production deploy for de8571b reported
  success. No migration.
- `git log origin/main..HEAD` was empty on the build branch after the merge.
- The branch merged main 8 times while waiting (`git log --first-parent
  --merges e705825..d099763`). Every conflict was the checklist in
  `.avengers/status.md`; two merges renumbered this mission (104 to 105 to
  106) because other PRs took those numbers first.
