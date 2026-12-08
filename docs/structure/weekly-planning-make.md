# STRUCTURE.md companion: Weekly Planning, making and changing

Part of [STRUCTURE.md](../../STRUCTURE.md)'s "One source of truth" list, split
out of [weekly-planning.md](weekly-planning.md) by mission 102 (Weekly Planning
build 6) when that file reached 401 lines (mission 100's size record: "its
next build splits 'Making and changing' into its own companion file first").
Every rule here binds exactly like STRUCTURE.md; a second definition is a
BLOCKER. Plan: `.avengers/plans/weekly-planning-v1.md`.

## Making and changing (build 4, mission 100)

Mission 100. A step can make a goal or plan and change what it links. The
server side (the sheets are in `WeeklyPlanStepSheets` and friends):

- **The link actions live in `src/app/actions/weeklyPlanLinks.ts`**
  (`linkWeeklyPlanItem`, `unlinkWeeklyPlanItem`, `refreshWeeklyPlanLinks`),
  moved out of `weeklyPlan.ts`, behaviour unchanged. They open with the
  shared `weeklyPlanGuard` (weekly-planning.md, "Scheduling from a step"). `refreshWeeklyPlanLinks({ topicId, week })` changes nothing; it
  returns the topic's links as the viewer reads them now (the viewer must be
  able to read the topic's current key). The step calls it after a check-in, a
  goal edit, a target change or a plan made under a goal, because the links
  are `useState` in the session and `router.refresh` would not update them.
- **What the reader adds** (`WeeklyPlanTopicLinks`, no new query: the same
  six at most): each goal has `editable` (`canEdit` for the viewer) and
  `checkIn` (`{ unit, start, target, current }`, null with no number); each
  plan has `target` (`habitTargetOf`, null when the viewer may not edit the
  habit, `canEditHabit`, or its target is not a number) and `isNew` (from
  `planResult`: the habit was made after last week's window ended, the same
  `startDay` rule that hides "Last week").
- **One rule for a changed target:** `src/lib/habitTarget.ts`
  (`checkHabitTarget`, `habitTargetOf`, pure, tested). A checks habit takes
  `{ times }` (weekly or monthly only; every day, set weekdays and every other
  week are changed in the full editor), a time habit `{ weeklyMinutes }` (judged by the
  stored habit's unit through `checkWeeklyTarget`: whole hours 1 to 80, or
  15 to 600 minutes in 15s; mission 127).
  `setHabitTarget` (`actions/habits.ts`) guards like `updateHabit`, then
  `setHabitTarget` in `planItemWrites.ts` writes it in one transaction:
  `updateHabit` with that one column, plus `timesPerPeriod` on every plan item
  pointing at the habit (an hours goal lives only on the Habit). There is no
  second copy of the rule.
- **Form data as actions**, each answering `{ error }` for a refusal:
  `loadGoalFormValues(goalId)` (`actions/goals.ts`; only when the goal is
  visible and editable) and `loadHabitFormData(habitId?)` (`actions/habits.ts`;
  the Tablet refused, an id only when `canEditHabit`). They build what the
  pages' own reads build.
- **Words** (`weeklyPlanLinkVocabulary.ts`): the new buttons, sheet titles,
  `targetWas(old)` and `linkedButFailed` (a goal or plan was made but linking it
  failed).

The sheets (C3). `WeeklyPlanStepLinks` keeps one `StepSheet` state per step
(`WeeklyPlanStepSheets.tsx`), so only one sheet is ever open and one Escape
closes one; a new sheet replaces the one before it (the picker's "+ New goal"
or "+ New plan" closes the picker and opens the form).

- **The frame** is `WeeklyPlanStepFormSheet.tsx`: `StepFormSheet` (title, one close
  control, a scrolling body, the one Escape listener) and `StepSheetLoader` (asks a
  load action for a sheet's data, `lead` drawn above its loading and failed states).
  The target sheet, New goal, New plan's own-habit path and the edit sheets all use
  it. No step component types a word: closes, "Loading", "Saving…" and `loadError`
  are in `WEEKLY_PLAN_LINK_WORDS`.
- **New goal:** `GoalForm` create in a `StepFormSheet`, starting on the topic's
  area and on Mine (Separate) or Together (Together topic, where "Keep private"
  is hidden and the goal saved shared). On save the sheet closes and
  `linkWeeklyPlanItem` links it; its `links` replace the topic's.
- **New plan:** "Habit or chore" opens `WeeklyPlanNewPlanSheet`: the full `HabitForm`
  ("New habit or chore", from `loadHabitFormData()`) with an optional Goal chip row (the
  topic's linked editable goals, then None; the first goal is preselected). With a goal the
  habit is filed under it via `attachHabitToGoal` (`src/lib/planItemWrites.ts`, action in
  `src/app/actions/planItems.ts`); it is always linked to the step. If filing fails the habit
  stays and is still linked: `HabitForm` passes a notice as `onSaved(habitId, notice)` and the
  step shows it in a `role="status"` line under the Plan section. A private habit is refused under a goal that is not private (the rule is `fitsPrivacyOf` in `src/lib/habits/access.ts`, the one habit policy; the plan item carries the habit's title, and goals show every item), so the form hides the Goal row while Private is on. `HabitForm`'s
  `privateHidden` prop (hides Private and sends not private) is used on a Together topic only
  when making a habit, because the link refuses a private habit there. Edit everything never
  passes it: it would save a private habit as shared without the person seeing the switch. On
  a Together topic the habit form also gets `startTogetherWith` (the step's other people's ids;
  ids not on the form's roster are dropped, since a topic keeps a deactivated person's id, the
  `weeklyPlanSchedule.ts` seed rule): Who starts on Together with them picked, still
  changeable; `/habits/new` and edit never pass it.
- **Failure words:** a make that worked but whose link failed shows
  `linkedButFailed` in the step's error line and closes.
- **Tap targets:** a goal's name (when `editable`) opens Edit goal; "Log" (when
  it has a number) opens Check in; "Habit or chore" (Plan section) opens the new
  habit form with the first editable linked goal picked; a plan (when its `target` is set) opens
  `WeeklyPlanTargetSheet` (a label line, "Times a week", "Times a month" or
  "Hours a week"; a stepper whose unit is the whole phrase, "3 times a week"; `targetWas(old,
  period)`, "every month" for a monthly habit; Save through `setHabitTarget`,
  "Edit everything", which swaps to `HabitForm` (from `loadHabitFormData`) for
  any plan). A daily habit shows no stepper there. Save compares with
  the stored value (a 6½ hours habit shows 7 and can be saved at 7). `setHabitTarget`
  refuses an archived habit.
- **Freshness (F1):** after a sheet changes or makes something, the step calls the
  session hook's `reload(topicId)` or `made(topicId, target)`. Both go through the
  hook's per-topic queue like a tap, so an older answer never draws over a newer
  one, and both also call `router.refresh()` so the picker's lists (props of the
  session) hold the new goal or habit. That refresh does not reset the session: the
  boxes, the step and the links are `useState` initial values.
- **Focus:** closing a sheet puts focus back on the control that opened it
  (`WeeklyPlanStepLinks` notes the tapped button, only while no sheet is open).
- **Loading:** the edit sheets open through `StepSheetLoader`, which shows grey
  blocks while the form's data loads. A refusal shows the server's words, a failed or
  thrown call shows `loadError` ("Couldn't load that. Try again."), each with one
  Close in the title row.
- **One rule each:** the "Pick how many times" sentence is `timesRangeMessage`
  (`habitVocabulary.ts`); the time limits are `TIME_LIMITS` and
  `checkWeeklyTarget` (`habitHoursVocabulary.ts`), and a unit switch on the
  form is `switchTimeUnit` (`habitTarget.ts`); "time" or "times"
  is `timesUnit`, hours' "hour" or "hours" is `unitFor`. A habit's count is stored on
  the habit and on its plan item; `setHabitTarget` and `updateLinkedHabit` (both in
  `planItemWrites.ts`) carry cross comments, so change both together.
