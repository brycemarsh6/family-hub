# Mission 100: Weekly Planning build 4, make and change goals and plans in the step

**Project:** family-hub (Marshee)
**Status:** DELIVERING (all gates PASS; merge check with main pending)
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
- **Captain pass 1: BLOCK.** Blockers: (1) step sheets type words
  themselves (`aria-label="Close"` x2, "Loading", "Close", "Saving…",
  "hour"/"hours"/"time"/"times" in `WeeklyPlanNewPlanSheet.tsx:23,73,84`,
  `WeeklyPlanTargetSheet.tsx:69,92,118`): move to
  `WEEKLY_PLAN_LINK_WORDS`, add a `timesUnit(n)` shared with the
  vocabulary's own line 80; (2) `WeeklyPlanTargetSheet.tsx:92` second copy
  of the hour/hours rule: use `unitFor` from `habitHoursVocabulary.ts`.
  Notes (to weigh for the fix batch): guard/field copies in
  `weeklyPlanLinks.ts` (proposed amendment: share through a server-only lib
  module); `loadError` word (Bryce's wording); `timesRangeMessage` duplicate
  (`habitTarget.ts:54` vs `goals.ts:252`); `HABIT_TARGET_GONE` duplicates
  `HABIT_GONE`; dummy pace in `checkHoursTarget` call; hours clamp copy;
  target sheet should use `StepFormSheet`; move `StepFormSheet`/`Loaded` to
  `WeeklyPlanStepFormSheet.tsx` (rename `Loaded` to `StepSheetLoader`);
  second exported `Field` in `GoalFormNumber.tsx`; hooks-in-components
  amendment; `HabitFormInitial` defined from the lib type; cross comments on
  the two count copies; STRUCTURE.md trend lines and the structure doc's
  "Read only" line are stale (texts proposed in Captain's report).
- **Bryce, 2026-11-29, in this session:** a failed load says "Couldn't load
  that. Try again." (his answer: "Couldn't load that"). Word `loadError`.
- **Vision pass 1: BLOCK.** Gauntlet green (2570 tests, build passes),
  boundaries clean (C1b's one-line type import in GoalFormNumber accepted).
  Blocker: `WeeklyPlanStepSheets.tsx:208` passes `privateHidden` on the
  HabitForm *edit*, so "Edit everything" on a Together topic saves a
  private habit as shared without the person seeing the switch. Fix: only
  on create. Notes: `pickables` stay as loaded, so a just-made item is not
  in the picker ("Add it from the list" points nowhere; can't re-add after
  Remove); a habit made "On its own" without the viewer as a participant is
  made then refused; `linkMade`/`refresh` answer outside the hook's queue
  (display-only race); rounded hours stepper can't save the rounded value;
  `setHabitTarget` allows archived habits; manager Edit everything on
  another adult's goal habit refuses with an error; planItems doc comment
  wrong ("same words"); goalArea is the topic's.
- **Strange pass 1: BLOCK.** Ran its own server on port 3107 (build 5 holds
  3000), signed-in pane session, no password typed. Everything else works,
  both truth checks pass (goal, check-in, edit, plan in Plans & Goals;
  target 3 to 4 in Habits Manage), 48px, one dialog, one Escape. Blockers:
  monthly habit's target sheet says "every week"; a failed load says a save
  failed (and shows Cancel and Close); the stepper row lacks the "Times a
  week" / "Hours a week" label and splits the phrase around the + button.
  Notes: New plan header differs by For chip and the chips flash during
  load; Together topic HabitForm starts on "Just me" (Bryce asked);
  half-hour stepper Save; plan rows look like plain text; focus not
  returned on close; no scroll lock; dashed new button faint in dark.
  Dev data left (all "ZZZ Strange"): goal `cmx2o1bvb00011ejmmn1islve`
  ("ZZZ Strange goal separate edited", one check-in), habit
  `cmx2o228x00041ejmecyax90j` (under it), habit `cmx2o4cyo00091ejm7js4lii4`
  (on its own), both linked to Spiritual "Goals & Habits" week 2026-11-30.

### F1: gate fixes (Vision 1, Captain 1, Strange 1)

**Objective:** clear all five blockers and the cheap, real notes in one pass.

**May touch:** `src/components/WeeklyPlanStepSheets.tsx`,
`src/components/WeeklyPlanNewPlanSheet.tsx`, `src/components/WeeklyPlanTargetSheet.tsx`,
new `src/components/WeeklyPlanStepFormSheet.tsx`, `src/components/WeeklyPlanStepLinks.tsx`,
`src/components/WeeklyPlanSession.tsx` (wiring only, stay under 330),
`src/lib/useWeeklyPlanLinks.ts`, `src/lib/weeklyPlanLinkVocabulary.ts` (+ test),
`src/lib/habitTarget.ts` (+ test), `src/lib/habitVocabulary.ts`, `src/lib/goals.ts`
(only to share the times range message), `src/lib/planItemWrites.ts`,
`src/lib/habitHoursVocabulary.ts` (only to export the hours clamp),
`src/components/HabitHoursFields.tsx` (only to use the shared clamp and
`unitFor`), `src/app/actions/habits.ts`, `src/app/actions/planItems.ts`
(doc comment), `docs/structure/weekly-planning.md`, `STRUCTURE.md` (the
trend lines only, Captain's texts).
**Must not touch:** `WeeklyPlanSessionStep.tsx`, `prisma/`, pages, GoalForm,
HabitForm files, `package.json`.

**Spec.**
1. (Vision BLOCKER) `privateHidden` only when making a habit, never on the
   Edit everything HabitForm.
2. (Captain BLOCKER) No literal words in the step components: add
   `closeLabel`, `close`, `loading`, `saving` to `WEEKLY_PLAN_LINK_WORDS`;
   a pure `timesUnit(n)` ("time"/"times") shared with the vocabulary's own
   plural; hours via `unitFor` from `habitHoursVocabulary.ts`. Tests.
3. (Strange BLOCKER) `targetWas(old, period)`: "every month" for a monthly
   habit, else "every week". Test both.
4. (Strange BLOCKER; Bryce's words) `loadError: "Couldn't load that. Try
   again."` for a failed or thrown load (a refused load keeps the server's
   words). The failed state shows one close control, not Cancel and Close.
5. (Strange BLOCKER) Target sheet: a label line above the stepper ("Times a
   week", "Times a month", "Hours a week": reuse existing habit words if
   they exist, else add to the vocabulary), and the stepper's unit is the
   whole phrase ("3 times a week" reads as one) with no word split around
   the + button. Save compares against the stored value, so a 6½ habit
   shown as 7 can be saved at 7.
6. Frame: the target sheet uses the shared frame. Move `StepFormSheet` and
   `Loaded` to `WeeklyPlanStepFormSheet.tsx`, `Loaded` renamed
   `StepSheetLoader`. The New plan sheet keeps the For chips drawn while
   the "On its own" form loads, and both paths show the same title row
   (`newPlanTitle` with Cancel) where PlanItemSheet's `title`/`header`
   allow it (say what it can't).
7. Freshness: after a goal or habit is made in a step, the picker lists it
   (a `router.refresh()` updates `pickables`; check it does not reset the
   session's typed boxes or step, which are `useState` initial values) so
   "Add it from the list" is true and a removed one can be re-added.
   `linkMade` and `refresh` go through the hook's per-topic queue so an
   older answer can't draw over a newer one.
8. Focus: closing a sheet puts focus back on the control that opened it.
9. `setHabitTarget` refuses an archived habit (the reader can also omit
   `target` for one). `HABIT_TARGET_GONE` reuses the existing "That habit
   no longer exists." constant; the times range message is one function
   used by `goals.ts` and `habitTarget.ts`; the hours clamp is one exported
   function used by the target sheet and `HabitHoursFields`; a cross comment
   at the two plan item / habit count copies; `checkHoursTarget` dummy pace
   replaced by a weekly-hours-only check split out of it (tests stay green).
10. Docs: the structure doc's "Read only" line (Captain's text), where the
    frame lives now, the F1 rules; STRUCTURE.md's trend lines (Captain's
    texts, with the counts after this fix).

**Verification:** the full gauntlet including `npm run build`; `wc -l`.
**Evidence:** tails, line counts, a line per item with file:line.
**Done:** all ten items, gauntlet green.
- **F1 reported (Stark):** all ten items done, committed. Gauntlet: tsc,
  eslint clean; 2576 tests pass (Denver, UTC, Los Angeles); build passes.
  `WeeklyPlanStepFormSheet.tsx` (new) holds `StepFormSheet` and
  `StepSheetLoader`. Not done (outside bounds): the reader still gives an
  archived habit a `target` (the action refuses it, so the sheet shows the
  error); PlanItemSheet's own frame ("for <goal>", ×) stays on the goal
  path of New plan. Unverified in a browser: focus return, refresh not
  disturbing the session, chips during load. Gates pass 2 dispatched.
- **Captain pass 2: PASS.** Both blockers fixed. Notes for a later doc
  pass: the structure doc's New plan bullet still names
  `refreshWeeklyPlanLinks` (now the hook's `reload`); `habits.md:319` size
  watch says 457 (now 462 / 272 code); STRUCTURE.md registry entries could
  list `checkWeeklyHours`, `clampWeeklyHours`, `timesRangeMessage`;
  `timesUnit` belongs in `habitVocabulary.ts` when habits next touches its
  older copies; `HABIT_GONE` imported into `planItemWrites.ts` from
  `weeklyPlanWrites.ts` (better in a shared vocabulary).
- **Vision pass 2: PASS.** Blocker fixed; gauntlet re-run green (2576;
  UTC 10 known DST skips); F1 inside its boundary; `router.refresh()` keeps
  typed text, step and queued links (no `key` on the session, state is
  initial values); `made`/`reload` queued; focus capture never blocks taps
  or swipes. Notes: try focus return on iPad (may scroll a little);
  refresh re-reads the whole session page; archived habit still gets a
  target sheet whose Save refuses; pass 1 leftovers (habit made without the
  viewer, manager Edit everything on another adult's goal habit, goalArea).
- **Strange pass 2: PASS.** All three blockers fixed in the browser
  (monthly wording, load error with one Close, label above the stepper and
  the whole phrase inside it). Focus returns to the opener in seven cases;
  a made item shows in the picker and can be re-added after Remove; refresh
  keeps the step and typed text; For chips stay drawn while loading; Edit
  everything keeps Private. Notes: 2px gap between number and unit;
  PlanItemSheet frame differs on the goal chip; a monthly habit made this
  month gets no "New this week"; square focus outline in dark. Dev data
  left (dev branch, "ZZZ Strange"): goals `cmx2on1cc0007dajmgwakzo3q`,
  `cmx2oo4bk000cdajmb1wc8f63`, habit `cmx2olssh0003dajml9qaqlh7` (private),
  " pass2" text on Goals & Habits and Prayers notes.
- **All gates PASS:** Vision 2, Captain 2, Strange 2.
- Fury: merged `origin/main` (build 5, mission 101) as 0139f39. Conflicts:
  `actions/weeklyPlan.ts` imports and STRUCTURE.md trend lines. Took
  mission 101's shared `src/lib/weeklyPlanGuard.ts` in `weeklyPlanLinks.ts`
  too (closes Captain's guard-copy note). After the merge: tsc, eslint,
  2590 tests (UTC 2580 + 10 known DST skips), build all pass.
  `WeeklyPlanSession.tsx` 342, `weekly-planning.md` 350 (trend lines say the
  next build splits first). Vision merge check (pass 3) dispatched.

- **Bryce, 2026-11-29, in this session:** a habit made "On its own" on a
  Together topic starts on Who "Together" (his answer: "Together").

### F2: Together topic habits start on Together

**Objective:** New plan, On its own, on a Together topic opens HabitForm
with Who "Together" and the topic's people picked.

**May touch:** `src/components/useHabitFormState.ts`, `src/components/HabitForm.tsx`
(prop pass-through), `src/components/WeeklyPlanNewPlanSheet.tsx`,
`src/components/WeeklyPlanStepSheets.tsx`, `src/components/WeeklyPlanStepLinks.tsx`,
`src/components/WeeklyPlanSession.tsx` (pass the step's `others` ids only;
it is 342 lines, stay at or under 345), `docs/structure/weekly-planning.md`
(one line).
**Must not touch:** everything else.
**Spec:** HabitForm gets optional `startTogetherWith?: string[]` (create
only; ignored with `initial`). When it has ids: Who starts "together",
`selectedIds` starts as the solo person plus those ids (no duplicates),
and nothing else changes (the person can still pick Just me or Side by
side; Hours still turns Together into Side by side). The step passes the
step's other people's ids on a Together topic only (the `others` the
session reader already returns). `/habits/new` and edit never pass it.
**Verification:** the gauntlet incl. `npm run build`; `wc -l`.
**Evidence:** tails, line counts, the prop's doc comment pasted.
**Done:** gauntlet green; no other behaviour changes.

## Delivery

- **Shipped:** from any notes step, make a goal or a plan (under a goal or
  on its own), already linked; change a habit's weekly target; log a goal's
  number; edit a goal; "+ Plan for this goal". Words as Bryce approved,
  plus "Couldn't load that. Try again." (his pick); a habit made on a
  Together topic starts on Together (his pick).
- **Gates:** Vision PASS (pass 2, merge check pass 3), Captain PASS
  (pass 2), Strange PASS (pass 2).
- **Deliberately not done / follow-ups:**
  - The reader still gives an archived habit a target sheet (Save refuses).
  - A habit made "On its own" without the viewer as a participant is made,
    then its link is refused (error shown).
  - A manager's Edit everything on another adult's goal habit shows an error.
  - The goal path of New plan keeps PlanItemSheet's own frame.
  - A monthly habit made this month gets no "New this week".
  - 2px gap between the stepper number and its words; square focus outline
    in dark; no scroll lock behind sheets.
  - Doc tidy: `habits.md` size watch (462), registry entries for
    `checkWeeklyHours`, `clampWeeklyHours`, `timesRangeMessage`; move
    `timesUnit` to `habitVocabulary.ts`; `HABIT_GONE` into a shared
    vocabulary.
  - Captain's proposed amendment on hooks in `src/components/`
    (`useHabitFormState.ts`) for Bryce.
  - Dev data from the gates, all "ZZZ Strange" (ids in the Log).
- **Vision pass 3 (merge check): PASS.** Both builds' wiring intact; link
  actions refuse exactly as before with the shared guard (one extra read
  of household adults after the refusals). STRUCTURE.md count fixed to 274.
  F2 dispatched.
- **F2 (a33efe2):** Vision BLOCKER: a topic keeps a deactivated person's
  id, which would be ticked but not shown, and Save would fail.
- **F2b (7745712):** `startTogetherWith` ids not on the form's roster are
  dropped. Gauntlet: tsc 0, eslint 0, npm test 2590 pass, build 0.
  **Vision pass 5: PASS** (notes only: no hook test, by design of the suite).
