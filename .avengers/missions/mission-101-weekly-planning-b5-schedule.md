# Mission 101: Weekly Planning build 5, schedule from any step

**Project:** family-hub (Marshee)
**Status:** MERGED and deployed (2026-11-29)
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/weekly-planning-b5-schedule-000028` (from origin/main 5a903c8)
**Plan:** `.avengers/plans/weekly-planning-v1.md` ("The builds", item 5; decision 9)
**Number:** 101. 97 is build 3, 99 is build 8, 100 left for build 4 (told its session).

## Brief

- **Goal:** "+ Event" and "+ Task" on every session step open one sheet
  (Calendar's real `EventForm` and `TaskForm`). Events go through
  `createCalendarEvent` with real `loadSyncTargets`, so a ticked Google
  calendar gets a copy. What a step scheduled is a `WeeklyPlanAdd` row
  (kind "event" | "task") shown on the step and on This week's plan.
  Fun topics get quick picks (Bryce: "a task, an event, or a reminder to
  text someone").
- **Done means:** merged and live; from any step Bryce adds an event
  (copied to Google when ticked) or a task without leaving the session, and
  it shows on the step and the summary. Google copy verified on dev.
- **Out of scope:** build 4 sheets, build 6 feedback, week math (build 8),
  task Google sync, editing scheduled items inside the session.

## Mock

https://claude.ai/artifact/2DDhZZJCFrfa8HKM7TZVPe (version 1; source in the
side-session notes `mocks/weekly-planning-build5.html`). Nine questions,
each with a recommendation.

## Research (Banner, 2026-11-29)

- `EventForm` already has `onSaved(eventId)`, `initialTitle`,
  `initialStartHour` (mission 98). `createCalendarEvent`
  (`src/app/actions/calendar.ts`) pushes copies via `pushEventCopies`.
- `TaskForm.onSaved` is edit-shaped (`{title, details, dueDate, people}`)
  and the create path drops `createTask`'s `{id}`: add `id` to the payload.
- `recordWeeklyPlanAdd` is typed kind "event" only; `canRecordPrep` needs
  kind "meals". A general record rule for every kind is needed
  (`canRecordAdd`), plus a task reader joined to `Task` (dueDate,
  completedAt).
- Session page loads people and sync targets only when a meals step
  exists: widen to every session.
- Step: `NotesStep` order header, lastWeek, boxes, recommit; the row goes
  between boxes and recommit. Build 3 adds a `links` prop after the header
  (local branch `claude/quirky-bassi-bb5a3c`, not on origin yet).
- Summary: `WeeklyPlanWeekPlan.tsx` (56 lines) shows no adds today.

## Bryce's calls this mission

- 2026-11-29, directly in this session, on mock version 1: "yes, go with
  all your recommendations". Settled, all nine:
  1. "+ Event" and "+ Task" under "Plan to do better", above Recommit, on
     every step; on Meals, in the tools column under "Plan when to prep".
  2. One sheet, "Add to this week", Event / Task switch at the top,
     starting on the button tapped.
  3. Planning next week: Monday 9:00 AM for an hour (task due Monday);
     planning the current week: today at the next hour (task due today).
  4. Together topic: everyone on it starts ticked; Separate: just you.
     Google "Sync to" ticks start as Calendar's do.
  5. Quick picks on Fun and Relationships topics only: "Text someone" and
     "Call someone" (tasks titled "Text " / "Call "), "Hangout" (an event
     "Hangout with ").
  6. Together topic: everyone on it sees everything anyone scheduled there
     (a name under the ones not yours); Separate: only your own.
  7. Tapping a scheduled item opens it in Calendar.
  8. This week's plan: up to three per topic, then "+ N more"; preps count.
  9. The words as drawn.

- 2026-11-29 (relayed by the planning chat, Bryce's words quoted there) on
  the live Google copy test: "skip it". The dev branch has no linked Google
  account (0 accounts, 0 synced calendars, checked read-only). Instead Vision
  confirms the code path (step EventForm, `createCalendarEvent`,
  `pushEventCopies`, real `loadSyncTargets`), and Bryce's phone test checks
  a real copy.

## Fury's calls (inside Bryce's decisions)

- A task has no page of its own (`/calendar/[id]/edit` is events only; the
  task sheet opens from the calendar day). Tapping a task opens
  `/calendar?date=<due day>`, where one more tap opens it. An event opens
  `/calendar/{id}/edit` (as a prep's "Open" does).
- Preps are the `WeeklyPlanAdd` rows with meal keys (`isPrepAdd`). The step's
  "Scheduled this week" leaves them out (the Meals step already lists them);
  the summary includes them. The prep reader keeps its own-only rule.
- The new action goes in its own file (`src/app/actions/weeklyPlanAdds.ts`):
  `weeklyPlan.ts` is at 369 lines, over the soft cap. Its guard moves to
  `src/lib/weeklyPlanGuard.ts` so both action files share one.
- Nothing is optimistic: after the record succeeds the sheet closes and
  `router.refresh()` re-reads (the prep sheet's tested shape). The page is
  `force-dynamic`, so the summary is always fresh.

## Danger register

AGENTS.md register applies in full: dev Neon branch only, no
`db:seed`/`db:reset`, additive migrations only, never `git add -A`, branch,
PR, Gauntlet, merge.

## Gauntlet

`npx prisma validate`, `npx tsc --noEmit`, `npx eslint .`, `npm test`, the
direct `TZ=UTC node --import tsx --test ...` line from AGENTS.md,
`npm run build`, `grep -rn "@/app" src/lib/` empty, `wc -l` on touched files.

## Assembled

Banner (done), Stark, Vision, Strange (visible change), Captain (new
files, shared step component).

## Contracts

### C1: server, rules and words

**Objective:** everything below the components: the record and read rules
for any kind, the guard shared by two action files, the record action, the
reader for the step and the summary, the seed and quick-pick rules, the words.

**Boundaries.** May touch:
- `src/lib/weeklyPlanAccess.ts` and its test (`canRecordAdd`, `canReadAdd`;
  `canRecordPrep` rebuilt on `canRecordAdd`)
- `src/lib/weeklyPlanSchedule.ts`, `src/lib/weeklyPlanSchedule.test.ts` (new, pure)
- `src/lib/weeklyPlanSessionVocabulary.ts` and its test (new words only)
- `src/lib/weeklyPlanWrites.ts` (`recordWeeklyPlanAdd` only)
- `src/lib/weeklyPlanAddsRead.ts` (new, `server-only`)
- `src/lib/weeklyPlanMealsRead.ts` (import the shared event label only)
- `src/lib/weeklyPlanGuard.ts` (new, `server-only`)
- `src/app/actions/weeklyPlan.ts` (use the moved guard; nothing else)
- `src/app/actions/weeklyPlanAdds.ts` (new)

Must not touch: `prisma/` (no schema change: `kind` is a string,
`mealKeys` defaults to ""), any component or page, `EventForm`, `TaskForm`,
`actions/calendar.ts`, `actions/tasks.ts`, `weeklyPlanWeek.ts`,
`constants.ts`, `package.json`, any database.

**Spec.**
- `weeklyPlanSchedule.ts` (pure; imports `householdDate.ts`,
  `weeklyPlanWeek.ts`, `goalVocabulary.ts` types only):
  - `WEEKLY_PLAN_ADD_KINDS = ["event", "task"] as const`, type
    `WeeklyPlanAddKind`, `parseAddKind(raw): WeeklyPlanAddKind | null`.
  - `isPrepAdd(add: { mealKeys: string }): boolean`: stored meal keys non-empty
    (`readStoredMealKeys(...).length > 0`). The one rule for "a prep".
  - `SCHEDULE_START_HOUR = 9`; `scheduleSeed(monday: CalendarDate, today:
    CalendarDate): { dateISO: string | null; startHour: number | null }`:
    when `monday` is after `today`, `{ dateISO: weekKey(monday), startHour: 9 }`;
    else both null (the forms then start today, the event at the next hour).
  - `scheduleSeedPeople(step: { sharing; others: { id }[] }, viewerId)`: a
    Together topic gives the viewer then every other id; Separate the viewer only.
  - `summaryScheduled<T>(items: T[], limit = 3): { shown: T[]; more: number }`.
  - Tests: a Sunday planning next Monday (seed set), a Monday and a Saturday
    of the current week (null), the daylight saving week (Monday 2026-11-02)
    and a year end (Monday 2026-12-28); kinds parse and refuse; `isPrepAdd`
    on "" and a stored key; people both ways; summary 0, 3, 5 items.
- Vocabulary (`weeklyPlanSessionVocabulary.ts`): `addEventButton: "Event"`,
  `addTaskButton: "Task"`, `addEventLabel: "Add an event"`, `addTaskLabel:
  "Add a task"` (aria labels; the button shows a Plus icon and the word),
  `scheduleSheetTitle: "Add to this week"`, `scheduleCancel: "Cancel"`,
  `scheduleEventTab: "Event"`, `scheduleTaskTab: "Task"`,
  `scheduledHeading: "Scheduled this week"`, `taskDone: "Done"`,
  `quickAddHeading: "Quick add"`, `scheduleSaving: "Saving…"`,
  `scheduleClose: "Close"`, `scheduleRecordFailed: "Check your connection."`;
  functions `taskDueLabel(dayLabel)` = "Due " + label,
  `scheduledByLine(name)` = "Added by " + name, `scheduledMore(n)` =
  "+ " + n + " more", `scheduledSummaryLine(title, when)` = title + " · " +
  when, `scheduleRecordError(actionError)` = "It's in Calendar, but it was not
  added to this step. " + actionError, `openScheduledLabel(title)` = "Open " +
  title. `WEEKLY_PLAN_QUICK_PICKS`: `{ key: "text", label: "Text someone",
  kind: "task", title: "Text " }`, `{ key: "call", label: "Call someone",
  kind: "task", title: "Call " }`, `{ key: "hangout", label: "Hangout", kind:
  "event", title: "Hangout with " }`; `quickPicksFor(area: LifeArea)`: the
  three for "fun" and "relationships", else `[]`. Tests: non-empty words,
  the functions, picks only on those two areas, keys unique.
- `weeklyPlanAccess.ts`: `canRecordAdd(topic: { personIds; archived },
  viewerId)`: on it and not archived (any kind). `canRecordPrep` =
  `topic.kind === "meals" && canRecordAdd(topic, viewerId)` (behaviour
  unchanged). `canReadAdd(topic: { sharing; personIds }, authorId,
  viewerId)`: the author always; anyone else only on a Together topic they
  are on. Tests: own on Separate yes; other's on Separate no; other's on
  Together yes when on it, no when not on it; author taken off a topic still
  reads their own; archived refused by `canRecordAdd`.
- `weeklyPlanWrites.ts`: `recordWeeklyPlanAdd` takes `kind: WeeklyPlanAddKind`
  and `mealKeys?: readonly string[]` (default `[]`). The prep caller is
  unchanged.
- `weeklyPlanGuard.ts`: move `guard()` and its two error words out of
  `actions/weeklyPlan.ts` verbatim as `weeklyPlanGuard()`; `weeklyPlan.ts`
  imports it (rename the local calls or alias `guard`). No other change there.
- `weeklyPlanAddsRead.ts`: `eventWhenLabel(event: { startAt; allDay })` (the
  meals reader's `whenLabel`, moved here and exported; the meals reader
  imports it). `loadWeeklyPlanScheduled(viewerId, topicIds: string[], monday:
  CalendarDate): Promise<Record<string, WeeklyPlanScheduledItem[]>>`, every
  topic id present (empty array when none). One query for the adds of those
  topics and that week (`weekStartInstant`), one for the topics' sharing and
  people, one for the authors' names; keep a row only when `canReadAdd`
  passes; then one `calendarEvent.findMany` and one `task.findMany` by
  `refId`; a row whose event or task is gone is left out. Item: `{ addId;
  kind; refId; title; whenLabel; done: boolean; prep: boolean; byName: string
  | null; openHref: string }`: event `whenLabel` = `eventWhenLabel`, `done`
  false, `openHref` `/calendar/{id}/edit`; task `whenLabel` =
  `taskDueLabel(formatWeekdayShortDate(calendarDateFromUtcMidnight(dueDate)))`,
  `done` = `completedAt !== null`, `openHref` `/calendar?date=<due YYYY-MM-DD>`;
  `prep` = `isPrepAdd`; `byName` the author's display name when not the
  viewer, else null. Oldest first. Plain data only (no `Date`).
- `actions/weeklyPlanAdds.ts` (`"use server"`): `recordWeeklyPlanScheduled(raw:
  { topicId; week; kind; refId }): Promise<{ error?: string }>`:
  `weeklyPlanGuard()`; `parseSessionWeek(week, householdToday(new Date())!)`
  (this week or next only); `parseAddKind`; topic via
  `loadWeeklyPlanTopicAccess`; `canRecordAdd`; the event (kind event) or task
  (kind task) exists with `createdById === viewer`; then `recordWeeklyPlanAdd`
  with no meal keys. Error words beside the rules in this file. No
  `revalidatePath` (the pages are `force-dynamic`; the sheet refreshes).
  Export no types (a `"use server"` file).

**Verification.** `npx tsc --noEmit`, `npx eslint` on touched files,
`npm test` (count before and after), the direct TZ=UTC line from AGENTS.md,
`grep -rn "@/app" src/lib/` empty, `wc -l` on touched files, `git diff
src/app/actions/weeklyPlan.ts` (only the guard move), `git status --short`.

**Evidence required.** Outputs, test counts, line counts, the
`weeklyPlan.ts` diff.

**Done criteria.** All pass; no schema change; prep behaviour unchanged;
boundary held.

**Result:** DONE (Stark, 2026-11-29). 2572 tests (was 2560), tsc and eslint
clean, `actions/weeklyPlan.ts` 356 lines (was 369). Stark's finding: the
meals reader still reads every `kind: "event"` add as a prep, so a plain
event added on a Meals step would show in the prep list. Fixed in C2
(boundary widened to `weeklyPlanMealsRead.ts`).

### C2: the sheet, the block, the forms, and the wiring

**Objective:** the visible part: two additive form props, the sheet, the
step block, the step and session wiring, both pages loading the data, the
summary lines, and the structure doc.

**Boundaries.** May touch:
- `src/components/EventForm.tsx` (additive: `initialUserIds?: string[]`;
  when `initialTitle` is given, focusing the title puts the caret at the end)
- `src/components/TaskForm.tsx` (additive: `initialTitle?`, `initialUserIds?`,
  the same caret rule; `onSaved` payload gains `id`: the new id on create,
  `defaultValues.id` on edit; create with `onSaved` calls it instead of the push)
- `src/components/WeeklyPlanScheduleSheet.tsx` (new)
- `src/components/WeeklyPlanSchedule.tsx` (new: buttons, list, sheet mount)
- `src/components/WeeklyPlanSessionStep.tsx` (a `schedule?: ReactNode` prop:
  NotesStep draws it after the boxes, before Recommit; MealsStep draws it in
  the tools cell after the meals tools; nothing else)
- `src/components/WeeklyPlanSession.tsx` (pass the schedule block per step)
- `src/components/WeeklyPlanWeekPlan.tsx` (the scheduled lines)
- `src/app/(app)/weekly-planning/session/page.tsx`,
  `src/app/(app)/weekly-planning/page.tsx`
- `docs/structure/weekly-planning.md` (a "Scheduling from a step" section)
- `src/lib/weeklyPlanMealsRead.ts` (the preps keep only `isPrepAdd` rows;
  nothing else)

Must not touch: C1's other files (read them), `WeeklyPlanPrepSheet.tsx`,
`WeeklyPlanMeals.tsx`, `TaskDetailSheet.tsx` (its `onSaved` gets `id`
extra and ignores it), every calendar page and action, the schema, any
database, `CLAUDE.md`, `STRUCTURE.md`.

**Spec.**
- Pages. Session page: load the roster and `loadSyncTargets` for every
  session (one `eventForm` object: `{ syncTargets; people; currentUserId }`,
  the shape `PrepEventForm` already has; meals steps reuse the same object),
  and `loadWeeklyPlanScheduled(user.userId, stepIds, week)` beside the links.
  Pass `scheduled`, `eventForm`, `seed` (`scheduleSeed(week, today)`) to
  `WeeklyPlanSession`. Main page: when a session exists, load
  `loadWeeklyPlanScheduled` for its steps and pass each topic's items to
  `WeeklyPlanWeekPlan` (all weeks it shows, not only the live progress week).
- `WeeklyPlanSchedule.tsx` (client) props: `topicId`, `weekKey`, `area`,
  `seedPeople: string[]` (`scheduleSeedPeople(step, viewer)`), `seed`,
  `eventForm`, `items` (the topic's items). Draws: a two-column row of 48px+
  buttons (Lucide `Plus` + `addEventButton` / `addTaskButton`, `aria-label`
  the label words), then, when any non-prep item exists, `scheduledHeading`
  and one row per non-prep item: Lucide `CalendarDays` for an event,
  `Square` for an open task, `SquareCheck` (ok colour) for a done one with
  the title struck and `taskDone` after the when line; title bold, when line
  muted, `byName` line under it when set (`scheduledByLine`), a
  `ChevronRight`, the whole row a `Link` to `openHref` with `aria-label`
  `openScheduledLabel(title)`. 48px+ rows, tokens by job, rem text.
- `WeeklyPlanScheduleSheet.tsx` (client): the sheet shape of
  `WeeklyPlanPrepSheet` (bottom sheet on a phone, centered card from `md`,
  Escape and backdrop close, safe-area padding). Header `scheduleSheetTitle`
  and `scheduleCancel`. When `quickPicksFor(area)` is non-empty,
  `quickAddHeading` and one pill per pick (48px tap height); a pick switches
  to its kind and remounts the form with its title (form `key` = mode plus
  pick). The Event / Task switch: two segment buttons with `aria-pressed`,
  starting on the button tapped; switching remounts the form. Event:
  `EventForm` with `syncTargets`, `people`, `currentUserId`,
  `initialDateISO`/`initialStartHour` from the seed (omitted when null),
  `initialUserIds` = `seedPeople`, `initialTitle` from a pick, `onSaved(id)`
  records. Task: `TaskForm` with `people`, `currentUserId`, `initialDateISO`
  from the seed, `initialUserIds`, `initialTitle`, `onSaved({ id })` records.
  Recording: `recordWeeklyPlanScheduled({ topicId, week: weekKey, kind,
  refId })` with `.catch(() => ({ error: scheduleRecordFailed }))`; while it
  runs the form is replaced by `scheduleSaving` (no second Save, no
  switch, no picks, the header shows `scheduleClose`); success closes and
  `router.refresh()`; an error shows `scheduleRecordError(error)` in a
  `role="alert"` line with only a Close button (the item already exists in
  Calendar). Every lesson from mission 98's F1 and F2 holds.
- `WeeklyPlanWeekPlan.tsx`: each topic takes `scheduled` items; under the
  progress lines, `summaryScheduled(items)`: one muted line each (a small
  Lucide icon as on the step, `scheduledSummaryLine(title, whenLabel)`, a
  done task struck with " · Done"), then `scheduledMore(n)` when `more > 0`.
  Preps included. The row stays one link to the step.
- `docs/structure/weekly-planning.md`: "Scheduling from a step" (mission
  101): the two kinds, `isPrepAdd`, who reads an add (`canReadAdd`), who
  records (`canRecordAdd`), the one reader `weeklyPlanAddsRead.ts`, the seed
  rule, quick picks in the session vocabulary, the guard file, and that the
  wizard never writes a `CalendarEvent` or `Task` itself (`createCalendarEvent`
  and `createTask` do, so the Google push holds).

**Verification.** The Gauntlet; `git diff src/components/EventForm.tsx
src/components/TaskForm.tsx` showing additive props only; `wc -l` on touched
files; `git status --short`.

**Evidence required.** Outputs, the two form diffs, line counts.

**Done criteria.** All pass; both calendar pages and TaskDetailSheet behave
as before (no new props passed there); boundary held.

**Result:** DONE (Stark, 2026-11-29). Gauntlet green (2572 tests, build exit
0). Notes: done tasks use `text-accent` (no ok token found); TaskForm reads
the create id with a type cast rather than touching `actions/tasks.ts`;
`WeeklyPlanSession.tsx` is 339 lines (was 314). Not run in a browser yet.

## Gate results

### Captain pass 1: BLOCKED (3 blockers, notes)

- BLOCKER: `weeklyPlanAddsRead.ts` queries `weeklyPlanTopic` itself;
  `weeklyPlanRead.ts` is the only topic reader. Fix: a narrow export there.
- BLOCKER: the companion contradicts the code (adds "only the writer
  reads", "the reader is weeklyPlanMealsRead", roster loads only for meals)
  plus STRUCTURE.md:611's label parenthetical. Fix: Fury amends text (two
  readers, the prep reader own-only on purpose, roster every session).
- BLOCKER: `weekly-planning/page.tsx` awaits links then scheduled one after
  the other; one `Promise.all`.
- NOTES (taken in F1): `ScheduleSeed` type in lib; map over
  `WEEKLY_PLAN_ADD_KINDS`; `WEEK_REFUSED` once (in the guard file);
  `eventWhenLabel` to pure `weeklyPlanSchedule.ts` with a test; a shared
  `ScheduledItemIcon`; companion heading `###`; size trend lines
  (`weeklyPlan.ts` 356, `WeeklyPlanSession.tsx` 339, companion 242).
- NOTES (later, not this PR): one `loadCalendarRoster()`; move `TaskInput`
  and `CreateTaskResult` to a lib home; a STRUCTURE.md line allowing a
  feature's `<feature>Guard.ts` in lib (needs Bryce's yes).

### Vision pass 1: BLOCKED (1 blocker, notes)

Gauntlet re-run green (2572 tests; UTC line 2562 pass, 10 skipped DST
tests; build exit 0). Boundaries clean.

- BLOCKER: a Together topic can seed a deactivated person (topic people
  keep deactivated ids; the form's roster is active only), the tick is
  invisible, and every save from that step fails with "One of those people
  isn't available anymore." Fix: `scheduleSeedPeople` takes the roster ids
  and leaves out anyone not on it; test.
- NOTES (taken in F1): Escape and the backdrop must not close the sheet
  while recording; the backdrop's label reads "Close" once the item exists.
- NOTES: done task uses `text-accent` (no ok token); a partner's prep shows
  in the summary on a Together Meals topic (as decided).

### Strange pass 1: PASS (notes)

Ran at 390x844 and 1180x820, light and dark, on dev (needs
`MARSHEE_OWNER_COPY=1` on the dev command; not in this worktree's `.env`).
Buttons, sheet, seeds (next week), Together/Separate ticks, quick picks and
caret, save then the list, task and event links, Meals tools column, a plain
event not shown as a prep, done task, summary "+ 1 more", the record-failure
warn line, deletes dropping off: all as called. No Sync to section (Bryce's
dev login has no Google targets), so the Google copy is still Fury's check.

- NOTES (taken in F1): a done task's title muted and struck like TaskCard;
  the summary strikes only the title (not "· Done") and its done icon uses
  `text-accent` like the step; Quick add above the switch and a visible
  "Cancel" word (the mock Bryce approved).
- NOTES (left): a task row opens Calendar on its day in the saved view
  (two taps to the task in Week view); the record failure has no retry; the
  sheet header isn't sticky; dark-mode native controls render light
  (pre-existing).
- Dev data left: archived topic "zz Strange b5 meals", 6 `WeeklyPlanAdd`
  rows for deleted items (skipped by the reader).

### F1: fix batch (Stark)

**Objective:** clear Vision's and Captain's blockers and the notes marked
"taken".

**Boundaries.** May touch: `src/lib/weeklyPlanSchedule.ts` and its test,
`src/lib/weeklyPlanAddsRead.ts`, `src/lib/weeklyPlanMealsRead.ts` (import
only), `src/lib/weeklyPlanRead.ts` (one new export), `src/lib/weeklyPlanGuard.ts`,
`src/app/actions/weeklyPlan.ts` and `src/app/actions/weeklyPlanAdds.ts`
(`WEEK_REFUSED` import only), `src/components/WeeklyPlanSession.tsx`,
`src/components/WeeklyPlanSchedule.tsx`, `src/components/WeeklyPlanScheduleSheet.tsx`,
`src/components/WeeklyPlanWeekPlan.tsx`, `src/components/ScheduledItemIcon.tsx`
(new), `src/app/(app)/weekly-planning/page.tsx`, `docs/structure/weekly-planning.md`,
`STRUCTURE.md` (the two text lines named below only). Must not touch:
EventForm, TaskForm, the schema, any database.

**Spec.**
1. (Vision B) `scheduleSeedPeople(step, viewerId, rosterIds: readonly string[])`
   leaves out any other person not in `rosterIds`; the viewer is always
   first. `WeeklyPlanSession` passes `eventForm.people` ids. Test: a
   deactivated other (not in the roster) is left out.
2. (Captain B1) `weeklyPlanRead.ts` gets `loadWeeklyPlanTopicSharing(ids):
   Promise<Map<string, { sharing; personIds }>>`; `weeklyPlanAddsRead.ts` uses
   it (inside its `Promise.all`) and no longer queries `weeklyPlanTopic`.
3. (Captain B3) `weekly-planning/page.tsx`: the links and the scheduled
   reads run in one `Promise.all` after the session, each keeping its condition.
4. (Captain B2) Companion text, binding, must match the code:
   the `WeeklyPlanAdd` bullet in "Meals step": `refId` is the event or task id;
   the table has two readers: `weeklyPlanMealsRead.ts` reads only the viewer's
   own prep rows (`isPrepAdd`) for the Meals step's prep list, and
   `weeklyPlanAddsRead.ts` reads every kind, filtered by `canReadAdd`, for the
   step's list and This week's plan; so on a Together topic a partner's prep
   shows in the summary but not in that person's prep list. The layout
   bullet: the session page loads the roster and sync targets for every
   session, the meals only when a step is meals. The new section becomes a
   `###` under "One source of truth", and names `ScheduledItemIcon`, the seed
   people roster rule, `WEEK_REFUSED` in the guard file. STRUCTURE.md: the
   event-label parenthetical (near line 611) says the scheduled list reuses
   it too through `eventWhenLabel` in `weeklyPlanSchedule.ts`; the size trend
   lines record `actions/weeklyPlan.ts` 356 (was 369), `WeeklyPlanSession.tsx`
   at its post-F1 count (its next addition moves a block out first), and the
   companion at its post-F1 count.
5. Notes taken: export `type ScheduleSeed` from `weeklyPlanSchedule.ts` (the
   sheet imports it); the sheet maps over `WEEKLY_PLAN_ADD_KINDS`;
   `WEEK_REFUSED` moves to `weeklyPlanGuard.ts` (both actions import it);
   `eventWhenLabel` moves to `weeklyPlanSchedule.ts` with tests (an all-day
   date-only label, a timed one), both readers import it; a small
   `ScheduledItemIcon` component (event, open task, done task) used by both
   the step list and the summary, done = `text-accent`.
6. Sheet (Vision notes): Escape and the backdrop do nothing while recording;
   the backdrop's `aria-label` is `scheduleClose` while recording or after an
   error. Order (Strange): title row, Quick add (when any), the switch, the
   form. The header shows a visible text button `scheduleCancel` ("Cancel",
   48px tall) instead of the X; while recording or on error it reads
   `scheduleClose`.
7. Done styling (Strange): on the step a done task's title is
   `font-medium text-muted line-through`; in the summary only the title is
   struck, " · <when> · Done" stays plain.

**Verification.** The Gauntlet, `wc -l` on touched files, `git status --short`.

**Evidence required.** Outputs, test counts, line counts.

**Done criteria.** All pass; boundary held.

**F1 result:** DONE (Stark, 2026-11-29). 2574 tests, build exit 0.
`actions/weeklyPlan.ts` 355, `WeeklyPlanSession.tsx` 338, companion 252.

### Captain pass 2: PASS

All three blockers cleared; taken notes done. Notes (left): the
`scheduleSeed` doc comment sits above the `ScheduleSeed` type; the summary
calls `scheduledSummaryLine("", when)` (a `scheduledWhenSuffix` helper
later); `WeeklyPlanSession.tsx` 338 and `actions/weeklyPlan.ts` 355 must
split before their next addition; companion 252.

### Vision pass 2: PASS

Gauntlet re-run green (2574 tests in Denver, UTC with 10 DST skips, and Los
Angeles; build exit 0); F1 boundary clean; the pass 1 blocker cleared with
a test. **Google path (Bryce's "skip it" substitute): PASS.** The step sheet
renders the same `EventForm` (`WeeklyPlanScheduleSheet.tsx:169-178`), which
sends `syncCalendarIds` to `createCalendarEvent` (`EventForm.tsx:173,185`),
which calls `pushEventCopies` (`actions/calendar.ts:189-190`); the session
page loads `loadSyncTargets(user.userId)` for every session
(`session/page.tsx:41-50`), the same call `/calendar/new` makes.
Notes (left): the header Close works while recording (harmless, in spec);
the doc comment placement (Captain's note). The companion's `refId`
wording was fixed by Fury.

### Strange pass 2: PASS

F1's sheet (visible Cancel, Quick add above the switch, Escape and backdrop
ignored while saving) and done styling (muted struck title with an accent
check; summary strikes the title only) checked at 390 and 1180, light and
dark. Notes (left): the header Close still closes while recording, so a
failed record's error would not be seen; Escape during the form's own
saving still closes (the item still records); header not sticky. Dev data
left: archived topic "zz Strange b5 meals" and 8 `WeeklyPlanAdd` rows for
deleted test items (the reader skips them).

## Delivery

**Status: merged and deployed** (2026-11-29).

- PR #155 merged into `main` as 2327c6b (merge commit). Branch
  `claude/weekly-planning-b5-schedule-000028`: 1c3b54e (C1), 4ac7527 (C2),
  84f2f46 (F1), plus record commits.
- Gauntlet check green on the PR (4m15s). No schema change, no migration.
- Production deploy: Vercel status "Deployment has completed" on 2327c6b.
- Gates: Vision PASS on pass 2 (including the Google push path from code,
  Bryce's substitute for the live test), Captain PASS on pass 2, Strange PASS
  on pass 1 and pass 2. All within the 3-pass budget.
- Bryce's phone test: `.avengers/status.md`, top of his checklist; it
  includes the real Google copy check.

**Left on purpose (notes, not this mission's job):**
- The sheet's header Close still closes while a record is saving, so a
  failed record's message would not be seen (the item is in Calendar).
- A task row opens Calendar on its due day in the saved view; in Week view
  that is two taps to the task (tasks have no page of their own).
- A record failure has no retry; the sheet header is not sticky.
- `scheduledSummaryLine("", when)` in the summary (a `scheduledWhenSuffix`
  helper later); `scheduleSeed`'s doc comment sits above the type.
- `WeeklyPlanSession.tsx` (338) and `actions/weeklyPlan.ts` (355) must move
  a block out before their next addition.
- Later structure work: one `loadCalendarRoster()`; a lib home for
  `TaskInput` and `CreateTaskResult`; a STRUCTURE.md line allowing a
  feature's `<feature>Guard.ts` in lib (needs Bryce's yes).
- Dev data: an archived topic "zz Strange b5 meals" and 8 `WeeklyPlanAdd`
  rows for deleted test items (the reader skips them).
