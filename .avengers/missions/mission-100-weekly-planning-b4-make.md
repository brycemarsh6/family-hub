# Mission 100: Weekly Planning build 4, make and change goals and plans in the step

**Project:** family-hub (Marshee)
**Status:** BUILDING (contracts written)
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/weekly-planning-b4-make-e58ca6` (rebase onto `main` after build 3 merges)
**Plan:** `.avengers/plans/weekly-planning-v1.md` ("The builds", item 4)

## Brief

- **Goal:** from any notes step, without leaving the session: make a new goal
  or a new plan (a habit, under a goal or on its own) from the "Add goal" /
  "Add plan" picker, linked to the topic automatically; change a linked
  habit's weekly target; log a goal's number; edit a linked goal.
- **Done means:** on the dev database, an adult makes a goal and a plan in a
  step and finds them in Plans & Goals and Habits & Chores, linked on the
  step; a changed target shows in Habits; a logged number shows in the goal's
  history; an edited goal shows its new values everywhere. Gauntlet green,
  PR merged, production deploy checked, `git log origin/main..HEAD` empty,
  phone test line in `.avengers/status.md`.
- **Bryce's words (relayed in the task):** "when you do tap add goal, instead
  of it just showing the picker, I want there to obviously show the option
  that's already been built, but then have an option you can make a custom
  goal or plan right there in the moment." "eventually, i definitely do want
  to be able to tap the goal and edit it right there in weekly planning so
  that it stays up to date and relevant." "plans turn into habits, goals
  don't." A weekly number set in a session is the habit's ongoing target.
- **Out of scope:** + Event / + Task (build 5, mission 101, in parallel,
  its own block under "Plan to do better"); week math (build 8, mission 99);
  meals steps (they show no links); deleting goals or habits from the step;
  the Assistant API.

## Mock

https://claude.ai/artifact/DZy2Wo5Q3dNZmZvn3htUiC (file: side-session notes
`mocks/weekly-planning-build4.html`). Sent to the planning chat with ten
numbered picks on 2026-11-29. **Bryce, 2026-11-29, in this session: "all
yes, go ahead and build it".** So, as drawn:
1. "+ New goal" / "+ New plan" pinned at the bottom of the picker.
2. Saving a new one closes the sheet, back on the step, already linked.
3. New goal starts on the topic's area; "For" starts Mine (Separate) or
   Together (Together topic); "Keep private" hidden on a Together topic.
4. New plan picks "For" first: this topic's linked goals, then "On its own".
   Under a goal: the plan item form (habit only). On its own: the full
   Habits form, linked straight to the topic.
5. Plans are habits only (no steps or reminders from the step).
6. Tap a plan: a small target sheet (+/- stepper, "Was N. This stays the
   target every week until you change it.", Save, "Edit everything").
7. Tap a goal's name: Edit goal (GoalForm, "For" fixed). "Log" on goals with
   a number opens the existing Check in sheet.
8. "+ Plan for this goal" inside each goal card (opens New plan, goal picked).
9. No deleting from the step.
10. Words as drawn (list in the mock's question 10).

## Banner's facts that shape the contracts (build 3 checkout)

- Link state lives in `useWeeklyPlanLinks` (`links` are `useState` initial
  values in `WeeklyPlanSession.tsx`; a `router.refresh` will not update
  them). New links must come from the link action's returned `links`.
- `GoalForm` (349 lines) and `HabitForm` (350, at the soft cap) navigate on
  save; both need an `onSaved` path (the `EventForm` / `TaskForm` pattern).
  `PlanItemSheet` (262) and `CheckInSheet` (146) already use `onSaved`.
- `createGoal`, `createPlanItem`, `createHabit` return `{ id }`; none
  redirect. They accept any non-device user, so the new "make and link"
  actions must also check `canUseWeeklyPlanning` and `canWriteLink`.
- A plan item's habit target is stored on `PlanItem.timesPerPeriod` and
  `Habit.times`; changing the target of a habit under a goal goes through
  `updatePlanItem` so both follow.
- No sheet-over-sheet precedent: the picker swaps out while a form sheet is
  open (the `PersonManageSheet` single-modal pattern).
- Turning a goal's number off deletes its check-ins (`goals.ts:59-64`);
  the edit path keeps that behaviour unchanged.

## Build 3's notes for this build (planning chat, after PR #154 merged as 3549da5)

- Branch fast-forwarded to `origin/main` 3549da5 on 2026-11-29.
- `src/app/actions/weeklyPlan.ts` is 369 lines: before adding an action,
  move the link actions into their own file (STRUCTURE.md soft-cap trend).
- The Meals step shows no links (unchanged here).
- A falling goal (weight) reads like its Plans & Goals card, "180 lb · now
  190 lb". Remove on a link is the neutral minus-in-a-circle.

## Danger register

As mission 97: dev branch only (`ep-hidden-pine`), never `db:seed` /
`db:reset` / `migrate reset` / `db push` / `migrate dev`, builders never
touch a database, migrations additive only (none expected here), never
`git add -A`, branch, PR, Gauntlet, merge. Build 5 shares
`WeeklyPlanSessionStep.tsx` / `WeeklyPlanSession.tsx`: small edits, sync
with `main` before merging.

## Gauntlet

Mission 97's list (prisma validate/generate, tsc, eslint, `npm test`, the
direct `TZ=UTC` line, `npm run build`, `grep -rn "@/app" src/lib/` empty,
`wc -l` on touched files, CLAUDE.md at most 250 lines).

## Assembled

Banner (done), Stark, Vision, Strange (new sheets), Captain (HabitForm
split, new components).

## Contracts

Shared for every contract: read `docs/structure/weekly-planning.md`,
STRUCTURE.md (file caps 350 soft / 650 hard, no types exported from
`"use server"` files, `src/lib` never imports `@/app`), DESIGN.md (48px
targets, sheets, steppers, words never typed in components). Run no command
that touches a database. Stage nothing, commit nothing: Fury commits.

### C1: server side (actions, reads, target write, words)

**Objective:** everything the step's new sheets call, with the link actions
moved out of the full `actions/weeklyPlan.ts`.

**May touch:** `src/app/actions/weeklyPlan.ts` (remove the link actions),
`src/app/actions/weeklyPlanLinks.ts` (new), `src/app/actions/habits.ts`,
`src/app/actions/goals.ts`, `src/app/actions/planItems.ts`,
`src/lib/weeklyPlanLinkRead.ts`, `src/lib/weeklyPlanLinkResults.ts` (+ test),
`src/lib/weeklyPlanLinkVocabulary.ts` (+ test), `src/lib/habits/habitWrites.ts`
or `src/lib/planItemWrites.ts` (target write only), one new pure module
`src/lib/habitTarget.ts` (+ `src/lib/habitTarget.test.ts`) if a rule is new,
`src/components/WeeklyPlanSession.tsx` and `src/lib/useWeeklyPlanLinks.ts`
(import path changes only), `docs/structure/weekly-planning.md`.
**Must not touch:** any other component, `GoalForm`, `HabitForm`,
`PlanItemSheet`, `CheckInSheet`, `WeeklyPlanSessionStep.tsx` (build 5),
`prisma/`, `package.json`, week math (`weeklyPlanWeek.ts`).

**Spec.**
1. Move `linkWeeklyPlanItem`, `unlinkWeeklyPlanItem`, `freshLinks`,
   `sessionWeekDay` and their imports to `actions/weeklyPlanLinks.ts`
   ("use server"; same `guard()` rule: reuse it, export it from a non-action
   lib or duplicate nothing; say what you did). Behaviour unchanged.
2. `refreshWeeklyPlanLinks({ topicId, week })` in the same file: the guard,
   the week check, the topic, `canReadLink` shape (the viewer may read the
   current key), returns `{ links }`. The step calls it after a check-in, a
   goal edit, a target change or a plan made under a goal.
3. Add to `WeeklyPlanTopicLinks`: on each goal, `editable: boolean`
   (`canEdit` for the viewer) and `checkIn: { unit, start, target, current } |
   null` (null when it tracks no number; what `CheckInSheet` needs); on each
   `PlanLinkView`, `planItemId: string | null` (the goal's item behind it, or
   null) and `target: { track: "checks"; period: "day" | "week" | "month";
   times: number } | { track: "hours"; weeklyHours: number } | null` (null when
   the viewer may not edit the habit, `canEditHabit`). Read from rows already
   loaded; no new query rounds if avoidable (say how many queries now).
4. `setHabitTarget(habitId, raw)` action (in `actions/habits.ts`): raw is
   `{ times }` (whole number 1 to the schedule's max, for checks habits with
   a weekly or monthly or daily count) or `{ weeklyHours }` (hours habits,
   the same limits and steps as `HabitHoursFields`). Refuses devices and
   anyone `canEditHabit` refuses. When the habit belongs to a goal's plan
   item, the item's `timesPerPeriod` (or hours) changes in the same
   transaction, so Plans & Goals and Habits agree (one write path; reuse
   `updatePlanItem`'s habit sync or `updateHabit` with only that field; never
   a second copy of the rule). Validation is pure and tested.
   `revalidatePath` as `updateHabit` does.
5. Form data for the sheets, as actions (reuse the pages' own reads; move a
   shared builder into `src/lib` when the page builds it inline, and make the
   page use it):
   - `loadGoalFormValues(goalId)` in `actions/goals.ts`: the `GoalFormValues`
     the edit page builds (`plans/goals/[id]/edit/page.tsx`), only when
     `canEdit`; plus `today` as "YYYY-MM-DD" or whatever GoalForm needs.
   - `loadHabitFormData(habitId?)` in `actions/habits.ts`: what HabitForm's
     new and edit pages pass (people, viewerId, canSetStars, thisSunday,
     nextSunday, initial for an id), refusing devices and, for an id,
     anyone `canEditHabit` refuses.
   - `loadPlanItemForEdit(planItemId)` in `actions/planItems.ts`: the
     `PlanItemView`, `goalId`, `goalTitle`, `goalArea` `PlanItemSheet` takes,
     only when the goal is editable.
6. Words in `weeklyPlanLinkVocabulary.ts` (exact): `newGoal: "+ New goal"`,
   `newPlan: "+ New plan"`, `newGoalTitle: "New goal"`, `newPlanTitle: "New
   plan"`, `editGoalTitle: "Edit goal"`, `cancel: "Cancel"`, `forLabel: "For"`,
   `onItsOwn: "On its own"`, `log: "Log"`, `planForGoal: "+ Plan for this
   goal"`, `newThisWeek: "New this week"`, `editEverything: "Edit
   everything"`, `save: "Save"`, `noGoals: "No goals yet. Make one here."`,
   `noHabits: "No habits yet. Make one here."` (replacing build 3's two),
   `targetWas(old: string)`: "Was 10. This stays the target every week until
   you change it." (the number as `HabitHoursFields`/stepper shows it, ½ for
   halves), the target sheet labels from the existing habit words where
   they exist ("Hours a week", "Times a week"). `linkedButFailed: "Saved,
   but it couldn't be added to this topic. Add it from the list."` for a
   create that worked and a link that failed. Tested.
   "New this week": a plan with no last week result because it was made
   this week (`lastWeek` null and the habit created on or after the planning
   week's Monday minus 7 days... use the rule `PlanResult` already uses for
   "a habit not yet made then"; add `isNew: boolean` to `PlanResult`).
7. Update `docs/structure/weekly-planning.md`: the links actions' new file,
   `refreshWeeklyPlanLinks`, the target write rule, the form data actions.

**Verification:** the gauntlet (mission 97's list). `wc -l` every touched
file. `grep -n "export async function" src/app/actions/weeklyPlan*.ts`.

**Evidence:** the gauntlet output tails, line counts, the new type shapes
pasted, test names added, the query count for item 3.

**Done:** all of the above with the gauntlet green; build 3's linking works
unchanged (the step imports the moved actions).

### C2: forms reusable in a sheet

**Objective:** `GoalForm`, `HabitForm`, `PlanItemSheet`, `CheckInSheet` can
be used on the Weekly Planning step without navigating away.

**May touch:** `src/components/GoalForm.tsx`, `src/components/HabitForm.tsx`,
new split files beside them (`GoalFormNumber.tsx`, `HabitFormWhenWho.tsx`,
`useHabitFormState.ts` in `src/components/` or `src/lib/`, names your
choice, STRUCTURE.md placement), `src/components/PlanItemSheet.tsx`,
`src/components/CheckInSheet.tsx`, `src/components/GoalDetail.tsx` (only if
CheckInSheet's prop type changes).
**Must not touch:** any action, any `src/lib` write or read, pages, the
Weekly Planning components (C3), `prisma/`.

**Spec.**
1. `GoalForm`: optional `onSaved?: (goalId: string) => void` (create: called
   with the new id instead of `router.push`; edit: called instead of
   `router.replace`); optional `onCancel?: () => void` (renders a Cancel
   control only when given, or leave cancel to the sheet: say which);
   optional create defaults `defaultArea?: LifeArea`, `defaultOwnership?:
   "mine" | "together"`; optional `privateHidden?: boolean` (hides "Keep
   private" and forces shared visibility). Existing pages unchanged in
   behaviour. Split so `GoalForm.tsx` ends under 330 lines (the number
   section is a natural piece).
2. `HabitForm`: optional `onSaved?: (habitId: string) => void` instead of
   `router.push(returnHref)`; optional `defaultLifeArea` if the form has a
   life area field (say). Split per Banner (state and `toInput` into a hook,
   "When and who" into a component) so every file ends under 300 lines.
   Behaviour on `/habits/new` and `/habits/[id]/edit` unchanged.
3. `PlanItemSheet`: optional `habitOnly?: boolean` (hides the kind choice,
   kind is "habit"); optional `header?: ReactNode` drawn above the fields
   (the "For" chips live there); optional `title?: string` override. It keeps
   its own overlay.
4. `CheckInSheet`: narrow its `goal` prop to the fields it reads (`id`,
   `measureUnit`, `startValue`, `targetValue`, `currentValue`) as an exported
   type, so the step can pass a small object; `GoalDetail` still passes a
   `GoalView`.

**Verification:** the gauntlet. `wc -l` every touched file. On the dev
server (`preview_start` is Fury's; you run `npm run build` only): none.

**Evidence:** gauntlet tails, line counts, the new prop types pasted, a line
per existing page saying what still navigates where.

**Done:** gauntlet green; every existing use compiles unchanged except the
narrowed `CheckInSheet` type.

### C3: the step's sheets (after C1 and C2)

**Objective:** the mock, working on the step.

**May touch:** `src/components/WeeklyPlanStepLinks.tsx`,
`src/components/WeeklyPlanLinkPicker.tsx`, new
`src/components/WeeklyPlanStepSheets.tsx` (one sheet open at a time: picker,
new goal, new plan, target, edit goal, check in, edit plan item, edit habit),
new `src/components/WeeklyPlanTargetSheet.tsx`, new
`src/components/WeeklyPlanNewPlanSheet.tsx`, `src/lib/useWeeklyPlanLinks.ts`
(a `replace(topicId, links)` for fresh links), `src/components/WeeklyPlanSession.tsx`
(wiring only; it is 314 lines: keep it under 330 by passing one bundle or
moving wiring into the hook), `docs/structure/weekly-planning.md`,
`src/components/HabitForm.tsx` / `HabitFormWhenWho.tsx` /
`useHabitFormState.ts` (only a `privateHidden` prop, used on a Together
topic: hides Private and sends not private).
**Must not touch:** `WeeklyPlanSessionStep.tsx` (build 5's file; the links
slot already renders `props.links`), C1 and C2 files except imports,
`prisma/`.

**Spec (mock https://claude.ai/artifact/DZy2Wo5Q3dNZmZvn3htUiC, Bryce's yes 1 to 10 above):**
1. Picker: the pinned `newGoal` / `newPlan` button at the bottom of the
   sheet (sticky inside the scroll area, safe-area bottom padding), the new
   empty words. Tapping it closes the picker and opens the form sheet (never
   two overlays; one Escape closes one sheet).
2. New goal: GoalForm (create) in a sheet titled `newGoalTitle` with
   `cancel`, `defaultArea` = topic area, `defaultOwnership` = "together" on a
   Together topic else "mine", `privateHidden` on a Together topic. On
   `onSaved(id)`: `linkWeeklyPlanItem({ topicId, week, goalId: id })`; links
   from its result; close. If the link fails, show `linkedButFailed` in the
   step's existing error style and close.
3. New plan: `WeeklyPlanNewPlanSheet` with the "For" chips (the topic's
   linked goals that are `editable`, then `onItsOwn`; preselected: the goal
   it was opened from, else the first goal, else on its own). A goal picked:
   `PlanItemSheet` (`habitOnly`, `header` = the chips, `title` = `newPlanTitle`)
   for that goal, then `refreshWeeklyPlanLinks`. On its own: HabitForm (data
   from `loadHabitFormData()`, the topic's area as default if it has one),
   `onSaved(id)` then `linkWeeklyPlanItem({ habitId: id })`. Switching the
   chip keeps the typed name where both forms have one, if simple; else say.
   On a Together topic, a habit made on its own is made shared and not
   private if HabitForm allows it (say what HabitForm does; if it can make a
   private habit, the link will be refused: then hide private there or
   show the failure line).
4. Goal card: the title is a button (48px) opening Edit goal when
   `editable` (GoalForm edit with `loadGoalFormValues`, then
   `refreshWeeklyPlanLinks`); a `log` button beside the number line when
   `checkIn` is set (CheckInSheet, then refresh); `planForGoal` line at the
   card's bottom when `editable` (New plan with that goal picked). Plans
   under it show `newThisWeek` when `isNew`.
5. Plan row (under a goal or direct): tapping opens `WeeklyPlanTargetSheet`
   when `target` is set: the habit's title, the stepper (`QuantityStepper`
   or the `HabitHoursFields` stepper, the same steps), `targetWas`, Save
   (`setHabitTarget`, then refresh), `editEverything` (swaps to
   `PlanItemSheet` edit via `loadPlanItemForEdit` when `planItemId`, else
   HabitForm edit via `loadHabitFormData(habitId)`; then refresh). The swipe
   Remove from build 3 keeps working; a tap is not a swipe.
6. While any form's data loads, the sheet shows the app's existing loading
   look; a failed load shows its error and a Close.
7. Doc: a "Making and changing (build 4)" section in
   `docs/structure/weekly-planning.md`.

**Verification:** the gauntlet; `wc -l`.
**Evidence:** gauntlet tails, line counts, a list of each mock card and the
file and line that draws it.
**Done:** gauntlet green; Fury then checks it in the browser on the dev
database before the gates.

## Log

- **C2 reported (Stark, 2026-11-29):** done; gauntlet green except
  `npm run build`, which fails on packages missing in this worktree
  (`@dnd-kit/*`, `@vercel/blob`, `canvas-confetti`, `html-to-image`):
  environment, Fury installs before the gates. Files: GoalForm 304,
  GoalFormNumber 93 (new, also holds `Field`, `INPUT_CLASSES`), HabitForm
  183, HabitFormWhenWho 97 (new), useHabitFormState 154 (new, in
  components because it imports component types), PlanItemSheet 275,
  CheckInSheet 154 (`CheckInGoal` type). Choices: no `onCancel` on GoalForm
  (the sheet owns Cancel); with `onSaved` HabitForm hides Archive/Delete and
  `habitOnly` PlanItemSheet hides Delete (pick 9); `privateHidden` applies to
  GoalForm create only. **For C3:** HabitForm can still make a private habit
  (shown when the viewer is the only participant), which a Together topic's
  link refuses: C3 adds a `privateHidden` prop to HabitForm /
  `HabitFormWhenWho` (added to C3's may-touch list).
- **C1 reported (Stark, 2026-11-29):** done, committed. Link actions in
  `actions/weeklyPlanLinks.ts` (own small `guard()`; an action file cannot
  export a helper), `refreshWeeklyPlanLinks`, `setHabitTarget` (one
  transaction in `planItemWrites.ts`, rule in `src/lib/habitTarget.ts`:
  weekly 1 to 7, monthly 1 to 31, hours 1 to 80 whole hours; daily, set
  weekdays and biweekly refused with "Change that one with Edit
  everything."), `loadGoalFormValues`, `loadHabitFormData`,
  `loadPlanItemForEdit`, the new link fields (no new queries), `isNew`, the
  words. Out of bounds but needed to compile: drafts in
  `useWeeklyPlanLinks.ts` got the new fields (accepted). Left open: the
  goal edit values and habit form data are second copies of the pages'
  inline builders: contract C1b.
- Fury: `npm ci` in the worktree (it had borrowed the main checkout's old
  `node_modules`), `prisma generate`; `tsc` clean.

### C1b: one builder for the form data (parallel with C3, disjoint files)

**Objective:** the edit-goal values and the habit form data are built once,
in `src/lib`, used by the pages and the actions.

**May touch:** new `src/lib/goalFormValues.ts` (+ test if it has a rule),
new `src/lib/habitFormData.ts` (`server-only` if it reads), `src/app/actions/goals.ts`,
`src/app/actions/habits.ts`, `src/app/(app)/plans/goals/[id]/edit/page.tsx`,
`src/app/(app)/habits/new/page.tsx`, `src/app/(app)/habits/[id]/edit/page.tsx`,
`src/components/GoalForm.tsx` (only to import `GoalFormValues` from the lib
file if you move the type there, which you should: lib never imports
components).
**Must not touch:** `HabitForm.tsx`, `HabitFormWhenWho.tsx`,
`useHabitFormState.ts`, every Weekly Planning file, `prisma/`.
**Spec:** move the `GoalFormValues` type and the mapping (goal row to
values) into `goalFormValues.ts`; the edit page and `loadGoalFormValues`
call it. Move the Sundays, roster, `canSetStars` and the edit page's
`initial` building into `habitFormData.ts`; both habit pages and
`loadHabitFormData` call it. Behaviour of every page unchanged. If the habit
`initial` type is `HabitFormInitial` from `useHabitFormState.ts`, return a
structurally equal type from lib without importing the component (say how).
**Verification:** the gauntlet including `npm run build` (packages are
installed now). **Evidence:** tails, `wc -l`, the before/after of each page.
**Done:** no second copy; gauntlet green.
- **C1b reported (Stark):** done, committed. `src/lib/goalFormValues.ts`
  (the `GoalFormValues` type and `goalFormValuesOf`), `src/lib/habitFormData.ts`
  (`buildHabitFormData`, server-only); the goal edit page, both habit pages
  and the two actions use them. `npm run build` passes.
- **C3 reported (Stark):** done, committed. Picker pinned button, one
  `sheet` state in `WeeklyPlanStepLinks`, every sheet in
  `WeeklyPlanStepSheets.tsx`, `WeeklyPlanNewPlanSheet.tsx` (also
  `StepFormSheet`, `Loaded`), `WeeklyPlanTargetSheet.tsx`, `replace`/`fail`
  in the hook, `privateHidden` on HabitForm. Choices: no new words (a failed
  load shows `saveError`; "Close", "Loading", "Saving…" literals as in the
  older sheets); goalArea passed as the topic's area; switching For starts
  the other form fresh; daily habits get Edit everything only; hours
  stepper starts rounded. Gauntlet green, build passes.
- Fury: copied build 3's `.env` (dev host `ep-hidden-pine` only, gitignored)
  into this worktree. Gates dispatched: Vision 1, Captain 1, Strange 1.
