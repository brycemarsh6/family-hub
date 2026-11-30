# Mission: A habit under a shared goal can't turn Private

**Project:** family-hub (Marshee)
**Status:** BUILDING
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
