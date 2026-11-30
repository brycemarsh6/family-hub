# STRUCTURE.md companion: Weekly Planning

Part of [STRUCTURE.md](../../STRUCTURE.md)'s "One source of truth" list,
started by mission 95 (Weekly Planning build 1). Every rule here binds
exactly like STRUCTURE.md; a second definition is a BLOCKER. Plan:
`.avengers/plans/weekly-planning-v1.md`.

## One source of truth

### Words and the suggested list

`src/lib/weeklyPlanVocabulary.ts` holds every word the Weekly Planning pages show (error messages stay beside the rule or write that raises them), the
area order (`WEEKLY_PLAN_AREA_ORDER`: Bryce's agenda order, which is not
`LIFE_AREAS` order), the Together and Separate labels and hints, the topic
kinds, the title limit, the topic groups (`WEEKLY_PLAN_TOPIC_GROUPS`: "Work"
and "Money", the sub-headings inside Work & Money), the narrowers, and
`WEEKLY_PLAN_TEMPLATE` (the
suggested list, in Bryce's order and wording, one unique `key` per topic).
Area names come from `lifeAreaInfo()` in `goalVocabulary.ts`; a page or
component that types an area name or a Weekly Planning word itself is a
BLOCKER. It reads no database, so client components may import it.

The session screens' words (the week switch and card, the step, Finish, the
plan list, History) are in the second file,
`src/lib/weeklyPlanSessionVocabulary.ts`, except the Meals step's own words
(its three links and their paths, the prep button, the prep sheet), which are
in the third, `src/lib/weeklyPlanMealsVocabulary.ts` (mission 98), and the
feedback step's own words, in the fourth, `src/lib/weeklyPlanFeedbackVocabulary.ts`
(mission 102). The meal
week, its slot sheet and the event form keep the words of their own
components (WeekCard, SlotEditSheet, EventForm). The second file has `WEEKLY_PLAN_SESSION_WORDS`, the
functions where a number or a name goes in, the short area names
(`lifeAreaInfo().short`, with one override: financial shows "Work") and the
Work and Money grouping rule (`weeklyPlanGroupRuns`). A component never types
a word, a button name or the grouping itself; no word function uses a
gendered pronoun (a name stands in). All four files are pure and tested.

`sharing` uses the `Habit.sharing` words: `"together"` (one set of notes)
and `"each"` (shown as "Separate": each person's notes are private).

### Who may use it

`canUseWeeklyPlanning(viewer, ownerCopy)` in `src/lib/weeklyPlanAccess.ts`
is the only rule for who may open Weekly Planning or call its actions: an
adult (`MANAGER_ROLES`), not a device login, on the owner copy
(`isOwnerCopy()`). Pages redirect to the dashboard when it is false; every
action in every `src/app/actions/weeklyPlan*.ts` file refuses. Topic validation (`validateTopicInput`) and who may be put on a topic
(`validateTopicPeople`: an active adult, or someone already on it) are in
the same file; actions read the already-on ids on the server. Who sees a topic's notes and
links (builds 2 and 3) is decided there too, never in a query.

The side menu row carries `adultsOnly: true` in `NAV_SECTIONS`
(`src/lib/nav.ts`). The app layout computes one boolean with
`canUseWeeklyPlanning` and passes it down as `showAdultsOnly`; `NavList`
skips flagged rows when it is false, and `START_PAGE_OPTIONS`
(`src/lib/startPage.ts`) never offers a flagged row. While Weekly Planning
is the only flagged row, "adults only" in the menu also means "owner copy
only". When a relative's copy gets Weekly Planning, change the rule in
`canUseWeeklyPlanning`, not the menu.

### Reads and writes

`src/lib/weeklyPlanRead.ts` is the only reader and
`src/lib/weeklyPlanWrites.ts` the only writer of `WeeklyPlanTopic` and
`WeeklyPlanTopicPerson` (both `server-only`; writes carry no session check
and no `revalidatePath`, the action adds them). Topics are household-wide:
every adult sees and manages every topic; the people on a topic decide who
gets it in a session.

- Setup from the suggested list runs once: it refuses when any topic row
  exists, archived ones included. "Everyone" topics get every active adult
  at setup time; one-person topics start with nobody, and the main page
  asks who.
- Removing a topic archives it (`archivedAt`); nothing deletes a topic.
  Restoring, or moving a topic to another area, puts it at the end of that
  area.
- Reordering is per area: the ids sent must be exactly that area's active
  topics.

### Notes and the session

Mission 96. The tables: `WeeklyPlanNote` (review and plan, by topic, week and
`noteKey`), `WeeklyPlanRecommit` (one row per person tick) and
`WeeklyPlanSession` (where a person stopped and when they finished).

- **Who reads a note** (`canReadNote`): a person always reads their own
  Separate note (history survives being taken off a topic); a Together note
  only people on the topic; nobody ever reads another person's Separate note.
- **Who writes a note** (`canWriteNote`): on the topic, topic not archived,
  and the key matching the topic's setting now. History weeks are read only:
  the actions refuse any week but this week or next (`parseSessionWeek`).
- **The key rule:** `noteKey` is "together" for a Together topic, else the
  writer's user id (`noteKeyFor`). It has no foreign key. A topic switched
  between Together and Separate keeps its old rows; the step shows the key
  that matches the topic now.
- **Recommit is per person on every topic**, even a Together one: a
  `WeeklyPlanRecommit` row means ticked, unticking deletes it, and a person
  only reads their own ticks (`canRecommit` decides who may tick).
- **Weeks:** stored as the Monday at UTC midnight. `weeklyPlanWeek.ts` is the
  only week rule; a week crosses to the browser only as `YYYY-MM-DD`
  (`weekKey`), never a `Date`. Callers pass `today` from `householdToday`.
- **Readers:** `weeklyPlanSessionRead.ts` is the only reader of the note,
  Recommit and session tables (every note passes `canReadNote`); topics come
  from `weeklyPlanRead.ts`. Writes: `weeklyPlanWrites.ts`, no auth, no `revalidatePath`.
- **A week is "started"** when a session row, any tick or any note text exists:
  one boolean, `started`, from `loadWeeklyPlanSession`.
- **Saves never drop text.** The session's `flushAll` sends every box (on any
  step) whose text differs from its last good save, on every move, on unmount
  and on the page being hidden or closed; a failed box is retried by the next
  one. The boxes' text, saves and errors live in `useWeeklyPlanNotes`
  (`src/lib`, the save action passed in); `flushAll` joins its `flush` with the
  feedback hook's. Every fraction is a `ProgressBar` (`size="thick"` on the area sections).
- **A note save is the one Notes box.** It sends the whole text as `review`
  with `plan: ""` (the old Plan half is cleared), so two people editing a
  Together note is last-save-wins. A box that did not change is never sent.
- **`WeeklyPlanSession.topicCount`** is how many Recommit-on topics were the
  person's that week, written by the step save and Finish
  (`countWeeklyPlanSteps`). Null on older rows. The step save refuses an archived topic.
- **History is past weeks only** (`parseHistoryWeek` stops before this
  week's Monday) and read only; rows are never deleted (only an unticked
  Recommit row goes). A History row shows "N of M recommitted" when
  `topicCount` is stored, else "N recommitted". Every word the session
  screens show is in `weeklyPlanSessionVocabulary.ts`, or for the Meals step
  `weeklyPlanMealsVocabulary.ts`.
- **Why note, Recommit and step saves skip `revalidatePath`:** the pages are
  `force-dynamic` and the browser holds the state; a refresh mid-typing would
  fight the boxes. Finish does refresh.

### Links (mission 97)

Mission 97. A step can link the viewer's goals (Plans & Goals) and habits
(Habits & Chores). Linking itself writes only `WeeklyPlanLink` rows; making and changing goals and habits from a step is build 4, below, and goes through the Plans & Goals and Habits & Chores actions.
The table is `WeeklyPlanLink` (a topic, a `linkKey`, and exactly one of
`goalId` / `habitId`, enforced by the write).

- **The key rule:** `linkKey` is "together" for a Together topic, else the
  writer's user id (`linkKeyFor`, which calls `noteKeyFor`). No foreign key.
  A topic switched between Together and Separate keeps its old rows;
  `isCurrentLinkKey` makes the step show only the key that matches now.
- **Who reads and writes a link:** `canReadLink` / `canWriteLink` are the note
  rules. A link then also needs its target to be visible to the viewer:
  `canShowLinkedGoal` (`canSee`) and `canShowLinkedHabit` (`canSeeHabit`), so
  the other adult never sees a private goal or habit through a Together link.
- **What the picker offers:** `canPickGoal` (visible, not completed) and
  `canPickHabit` (visible, a participant, not archived). A private goal or
  habit is never pickable on a Together topic. The actions check the target
  again on the server. The shared device never gets this far:
  `canUseWeeklyPlanning` refuses it at the page and in every action, so the
  pick rules do not test it again.
- **One reader:** `weeklyPlanLinkRead.ts` (topics still come from
  `loadWeeklyPlanSessionTopics`). **One place for the numbers:**
  `weeklyPlanLinkResults.ts` only calls the Plans & Goals and Habits & Chores
  engine (`buildPlanItemView`, which reads hours through `planHoursView`, and
  `periodWindow`); it counts nothing itself. A Side by side habit linked directly reads the viewer's own
  checks (`logsForUser`). A goal's habits follow `planHabitFor`.
- **"Last week"** is the habit's own Habits & Chores week, read at
  `previousWeek(week)`: Monday to Sunday since mission 99, so it is the week
  right before the planning week. Monthly habits show "this month" instead.
  This week's plan (main page) shows the live line from the same results,
  text only (`liveProgressLines`), and only on the planning week that holds
  today (`mondayOf(today)`; `liveHabitsWeek` was removed in mission 99); the
  other tab shows none, since its numbers would be this week's.
- **A goal's number** reads "190 of 200 lb" when it rises and the Plans &
  Goals card's "180 lb · now 190 lb" when it falls (`goalNumberLine`).
- **Unlinking deletes only the link row.** Deleting a goal or habit cascades
  its links away. Every word, including the screen-reader labels, is in
  `weeklyPlanLinkVocabulary.ts`. Link actions
  skip `revalidatePath` for the same reason as notes: they return the topic's
  fresh links and the step redraws from them.

Weekly Planning is not part of the Assistant API, so these writes have no
audit or undo.

### Making and changing (build 4, mission 100)

Moved to [weekly-planning-make.md](weekly-planning-make.md) (mission 102).

### Meals step

Mission 98. The Meals step shows the Meal Plan's real week and plans prep.

- **A Monday to Sunday view over stored Sunday weeks.** The Meal Plan stores
  Sunday to Saturday weeks; `src/lib/weeklyPlanMeals.ts` (pure) maps a planning
  Monday to its seven days, each with the stored Sunday it lives in and its
  `dayOffset` there (Monday to Saturday in one stored week, the planning Sunday
  as offset 0 of the next). `stitchMealWeek` renumbers to Monday = 0. **No
  stored meal ever moves.** Since mission 99 the Meal Plan page is the same
  Monday to Sunday view: `src/lib/mealPlanMondayWeeks.ts` (pure) builds the
  page's weeks and its optimistic updates on `mealWeekDays` and
  `stitchMealWeek`. Every meal slot write (the page, Add to meal plan, the
  Meals step) goes through `setMealPlanEntryOnDay` /
  `clearMealPlanEntryOnDay` (the old by-plan-id actions are gone); Plan a
  week makes an empty row with `createMealPlan`. Deleting a week clears a Monday week across
  its two stored rows through `mealPlanWrites.ts`. Storage stays
  Sunday-keyed, and `storedMealSunday` finds a row.
- **Writes go by calendar day**, never by stored week: `setMealPlanEntryOnDay` and
  `clearMealPlanEntryOnDay` (`src/app/actions/mealPlans.ts`) take "YYYY-MM-DD",
  turn it into the stored week with `weekForDate`, and write through
  `setMealPlanEntryInWeekRow` (shared with the Assistant API; finds the plan
  by distance, creates a missing one) and `clearMealOnDayAndPrune` (the
  family's clear: a row emptied by clearing its Sunday is deleted). Winnie's
  day route clears with `clearMealPlanEntryRow` and keeps the row, because
  its undo restores entries, not rows.
- **`WeeklyPlanAdd`** records what a person scheduled from a step (today a prep's
  calendar event, `kind` "event"; a plain event or a task from build 5): topic, planning
  Monday, user, `refId` (the event or task id, no foreign key; a deleted one drops
  off the list) and `mealKeys` ("YYYY-MM-DD:Slot", preps only).
  `recordWeeklyPlanPrep` records it after `createCalendarEvent` made the event.
  The table has two readers: `src/lib/weeklyPlanMealsRead.ts` reads only the
  viewer's own prep rows (`isPrepAdd`) for the Meals step's prep list, and
  `src/lib/weeklyPlanAddsRead.ts` reads every kind, filtered by `canReadAdd`,
  for the step's list and This week's plan. So on a Together topic a partner's
  prep shows in the summary but not in that person's prep list.
- **Words.** Every word the Meals step and the prep sheet show (links, the
  prep button and sheet, "Prep set", "Mon dinner", the save error) is in
  `src/lib/weeklyPlanMealsVocabulary.ts`; the links' labels come from the
  side menu (`navLabelForPath`), only their paths live there.
- **Quick picks** are `MEAL_PRESETS` in `src/lib/mealPresets.ts`, the one list;
  the prep list skips any meal titled with one (any case).
- **The kind and the switch.** A topic's `kind` is "notes", "meals" or "feedback"
  (`WEEKLY_PLAN_TOPIC_KINDS`). The topic sheet's "Meal plan" switch (under
  "On this page") sets it; the suggested list's "Meal Plan" topic
  starts as "meals". `validateTopicInput` treats a missing kind as "notes" and
  refuses an unknown one. `canRecordPrep` also needs kind "meals".
- **The meals step's layout.** `WeeklyPlanSessionStep` has a `meals` case built
  from the notes step's own pieces (`stepParts`, never a second copy). Phone
  order: header, last week, the week, the tools, the boxes, Recommit. When the
  step's own measured width is at least `COLUMN_MIN_WIDTH_PX[3]`: header, the
  week, then two equal columns (tools left; last week, boxes, Recommit right).
  `WeeklyPlanSession` keeps its column at `max-w-2xl` for every kind but meals,
  which takes the page's full width. The session page loads the roster and
  the sync targets for every session, the meals only when a step is meals.

### The step's layout (mission 103, C2a)

A notes or feedback step, top to bottom, each part only when its switch is on:
header (with the pencil), **Goal** (`showGoal`), **Plan** (`showPlan`),
**Notes** (`reviewPlan`), the spouse feedback section on a feedback step,
**Last week's check-in** (`showLastWeek`), **Recommit** (`showRecommit`). Meals
keeps its own layout (no Goal or Plan sections; its Notes box and last week
follow the same rules).

- **Goal** (`WeeklyPlanStepLinks`): the linked goal cards (title opens Edit
  goal when editable, progress, Log) and "Link a goal". No plans under a goal:
  `loadWeeklyPlanLinks` no longer reads a goal's plan items.
- **Plan** (`WeeklyPlanStepPlan`): one list of the linked habits (target sheet,
  swipe to remove) and what the step scheduled this week (preps left out), each
  with a kind tag ("Habit", "Chore", "Task", "Event"; the link read carries the
  habit's kind). Under it "Habit or chore" (the
  `newPlan` sheet, starting on the first editable linked goal, else none),
  "Task" and "Event" (`WeeklyPlanScheduleSheet`), then "Add one you already
  have" (the habit picker) and "View calendar" (`stepCalendarHref`: Calendar on
  the planning Monday with a back link to this step).
- **The pencil's edit** (`TopicSheet` `onSaved` to `WeeklyPlanSession.topicSaved`):
  `applyTopicEditToStep` (`weeklyPlanStepSwitches.ts`) updates title, area and
  switches in place; a change of sharing, people or kind (`topicEditNeedsReload`)
  flushes the notes then reloads `/weekly-planning/session?week=&topic=`.
  `recommitProgress` and `openRecommitSteps` leave Recommit-off topics out;
  `topicCount` (History's M) counts Recommit-on topics. `validateTopicInput`
  reads a missing switch as on. Filing words: `habitGoalFiling.ts`.
- **Notes** is ONE box. It shows the stored review, then a blank line and the
  stored plan (`mergeNotesText`); saving writes the whole text to `review` and
  clears `plan`, so old rows need no migration. Last week's check-in shows last
  week's notes the same way ("No notes last week" when empty).

### Scheduling from a step (mission 101)

- **Two kinds.** On a notes or feedback step "Task" and "Event" are two of the
  three buttons under the Plan list (see "The step's layout" above); on Meals
  "+ Event" and "+ Task" stay in the tools column. Both open
  `WeeklyPlanScheduleSheet`, which holds Calendar's real `EventForm` and
  `TaskForm`. The wizard never writes a `CalendarEvent` or `Task` itself:
  `createCalendarEvent` and `createTask` do, so the Google push holds. Only
  after that does `recordWeeklyPlanScheduled` (`src/app/actions/weeklyPlanAdds.ts`)
  add the `WeeklyPlanAdd` row (kind "event" or "task", no meal keys). If the
  record fails the item still exists in Calendar and the sheet says so.
- **A prep is an add with meal keys** (`isPrepAdd`, `weeklyPlanSchedule.ts`),
  the one rule. The Meals reader keeps only those as preps; the step's
  "Scheduled this week" leaves them out, the summary includes them.
- **Who records:** `canRecordAdd` (on the topic, not archived, any kind;
  `canRecordPrep` adds kind "meals"). **Who reads:** `canReadAdd` (the author
  always; anyone else only on a Together topic they are on).
- **One reader:** `src/lib/weeklyPlanAddsRead.ts` (`loadWeeklyPlanScheduled`)
  feeds both the step and This week's plan (up to three per topic, then "+ N more").
- **Where the forms start** (`scheduleSeed`): planning a week that has not
  begun, its Monday at 9:00 AM for an hour (a task due Monday); the current
  week, today (the event at the next hour). `scheduleSeedPeople`: everyone on a
  Together topic starts ticked, only the viewer on a Separate one, and anyone
  not on the form's roster (the active people; a topic keeps a deactivated
  person's id) is left out.
- **Quick picks** ("Text someone", "Call someone", "Hangout") are
  `WEEKLY_PLAN_QUICK_PICKS` in the session vocabulary, shown on Fun and
  Relationships topics only (`quickPicksFor`).
- **The guard** every Weekly Planning action file shares (`weeklyPlan.ts`,
  `weeklyPlanAdds.ts`, `weeklyPlanLinks.ts`, `weeklyPlanFeedback.ts`) is `src/lib/weeklyPlanGuard.ts`, and
  `WEEK_REFUSED` ("That week can't be changed here.") lives there too.
- **Shared pieces.** `ScheduledItemIcon` (event, open task, done task; done is
  `text-accent`) draws the icon in both the step's list and the summary.
  `eventWhenLabel` (`weeklyPlanSchedule.ts`) is the one event label for both readers.
- **Opening an item:** an event opens `/calendar/{id}/edit`; a task has no page,
  so it opens `/calendar?date=<due day>`.

### Spouse feedback (mission 102)

- **What it is.** A topic with kind "feedback" and exactly two people shows, on
  its step, "Feedback for [name]": five numbered boxes (things done well), one
  box (one thing to improve) and a "2 of 6 filled in" count, saved per person
  and week (`WeeklyPlanFeedback`). Below it, what the other person wrote about
  the viewer, read only. With one person or three on the topic the step is
  drawn as a plain notes step.
- **The reveal rule (the privacy core).** The other's words reach the viewer
  only when BOTH have all six boxes filled in. `spouseFeedbackView`
  (`weeklyPlanAccess.ts`) is the only function that puts them into a value;
  `weeklyPlanFeedbackRead.ts` and the save action go through it, so unrevealed
  text is never in a page, an RSC payload or an action reply. Every word the
  section shows comes from `weeklyPlanFeedbackVocabulary.ts`.
- **The write.** `saveWeeklyPlanFeedback` (`src/app/actions/weeklyPlanFeedback.ts`)
  guards with `weeklyPlanGuard`, then `upsertWeeklyPlanFeedback`
  (`weeklyPlanFeedbackWrites.ts`, no auth) saves the six boxes. Like the notes
  save it skips `revalidatePath`: the browser holds the state.
- **After a reveal.** An open session keeps the words it was shown until the
  page reloads or the viewer's next save (the no-refresh note rule above): the
  other person's later edits do not push into it.
- **The step.** `WeeklyPlanSessionStep` has a `feedback` case: the notes
  step's pieces, then `WeeklyPlanFeedback`, between Notes and Last week's
  check-in.
  `WeeklyPlanSession` lets a feedback step that has a spouse use the full page
  width (like meals), never the Finish screen. When the step's own measured
  width is at least `COLUMN_MIN_WIDTH_PX[2]`, Notes, last week's check-in and
  Recommit take the first column of a matching grid, and
  the section goes to two columns (yours left, theirs right).
- **Saving.** `useWeeklyPlanFeedback` (the Server Action comes in as a
  parameter) keeps each topic's drafts, saves on blur and on every flush, one
  save queue per topic, and keeps the text on a failed save. Its `flush` joins
  the session's `flushAll`, so Back, Next, Finish (which waits), unmount and
  page hide all send it; Finish does not go on while a feedback save is unsaved
  (`hasUnsaved`). The shown view is "hidden" whenever the local draft is
  not complete, else the server's latest view (load or the last successful
  save), so emptying a box hides theirs at once and completing the sixth box
  shows theirs the moment the save answers. The "filled in" count is
  `feedbackFilledCount`, beside `isFeedbackComplete`.
- **The switch.** The topic sheet's "Spouse feedback" switch sets `kind`; it
  and "Meal plan" turn each other off. The existing Marriage improvement topic
  is switched on by hand (no data update); a fresh setup starts it on.
- **History.** `loadWeeklyPlanHistoryFeedback` lists, for a past week, each
  topic the viewer wrote on (a topic only the other wrote on is skipped), with
  the other's words only when revealed; a row whose own boxes are all empty is
  skipped, and the card's labels leave out "this week". `WeeklyPlanHistoryFeedback` draws one
  read-only card per topic below the week's areas; the page's empty message
  shows only with no areas and no feedback.
