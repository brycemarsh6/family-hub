# Mission 98: Weekly Planning build 7, the Meal Plan step

**Project:** family-hub (Marshee)
**Status:** MOCK OUT, waiting on Bryce
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/weekly-planning-b7-meals` (from origin/main 4e61bf2)
**Plan:** `.avengers/plans/weekly-planning-v1.md` ("The builds", item 7; decision 11)
**Number:** 98, not 97, so build 3 (running in parallel) can take 97.

## Brief

- **Goal:** a topic kind "meals" whose step shows the real meal plan week
  (`WeekGrid` wide, `WeekCard` narrow, the real `SlotEditSheet`), quick links
  to Inventory, Expiring and Recipes, and "Plan when to prep" (pick meals,
  pick a time, a real calendar event "Prep: ..." through
  `createCalendarEvent` with real `loadSyncTargets`). The review and plan
  boxes and Recommit stay. Emily is the main user.
- **Done means:** on the dev database, the Meal Plan topic with the kind on
  shows its step with the right meal week; a meal added there appears in
  Meal Plan exactly as if added there (a week with no plan gets one); a prep
  event appears in Calendar and, with a Google calendar ticked, copies to
  Google; the added prep shows on the step after a reload. Gates pass,
  Gauntlet green, PR merged, production deploy checked,
  `git log origin/main..HEAD` empty, phone test lines for Bryce and Emily in
  `.avengers/status.md`, report to the planning chat.
- **Out of scope:** builds 3 to 6 (goals, sheets, the general [+ Event]
  [+ Task], feedback). No Assistant API exposure. No change to the Meal Plan
  page's look or behaviour.

## Mock

https://claude.ai/artifact/MYqTWMQWSZd2Jy9yeq2Cjw (version 2; source in the
side-session notes `mocks/weekly-planning-build7.html`). Sent to the
planning chat 2026-11-29 with six questions: week mapping (A recommended:
the meal week starting the Sunday before the planning Monday), prep list
skips Leftovers/Takeout/Eating out, prep defaults (Sunday 2 PM, one hour,
planner ticked), title in week order, iPad layout, and how the topic gets
the kind (a "Meal plan" switch on the topic sheet).

## Bryce's calls this mission

- 2026-11-29 (relayed by the planning chat, Bryce's words quoted there) on
  mock version 2:
  - Week order: "everything in planning should probably show Monday to
    Sunday. On a calendar, it might show Sunday to Saturday. And maybe we can
    even just change up the meal plan order to go from Monday to Sunday." He
    floated a Settings choice ("how would you like your week ordered?"),
    with Calendar staying Sunday to Saturday by default.
  - Question 2 (prep list skips Leftovers, Takeout, Eating out): "I'm
    totally okay with number 2's recommendation."
  - Prep runs more than once a week: pick some meals and a day, save, then
    "click Plan Prep Time again" for the rest; "or you could plan all 4 with
    different times". Each run is its own calendar event.
  - iPad landscape: "I like the buildup of the iPad landscape."
  - Question 6 (the "Meal plan" switch on the topic sheet): "im good with
    number 6".
  - Not answered yet: question 3 (prep defaults) and 4 (title in week
    order); re-asked in mock version 3.
- 2026-11-29 (Bryce, directly in this session): "yes, go with all three
  recommendations" on mock version 3. Settled: prep starts on the day of the
  earliest picked meal at 2:00 PM for one hour, the planner ticked under
  Who; the title lists the picked meals in week order; the Meal Plan page
  switching to Monday to Sunday plus a Settings week order choice is the
  next PR, not this one.

## Fury's calls (inside Bryce's decisions)

- A meal week crosses to the server as its Sunday "YYYY-MM-DD"; the server
  turns it into the stored instant with the existing `weekForDate`
  (`src/lib/assistant/serializeMealPlan.ts`, household zone midnight) and
  writes through `setMealPlanEntryInWeekRow` (finds the plan by distance,
  creates it when missing). This is the Assistant API's tested path, so the
  "browser decides the Sunday" rule in `mealPlanDates.ts` is kept by the
  Sunday being derived from the session's week by a pure tested helper.
- What a step scheduled is stored in `WeeklyPlanAdd` (the plan's data model
  row, built here so build 5 reuses it): topic, week, user, kind "event",
  `refId` (no foreign key; a deleted event just drops off the list).
- The prep list on the step shows the viewer's own adds for that topic and
  week, read through the calendar event (title and start), so an edited or
  deleted event shows its truth.

## Danger register

- Local dev runs against the Neon `dev` branch (host `ep-hidden-pine`). It
  holds a real snapshot of family data. Production's string lives only in
  Vercel.
- Never run `npm run db:seed`, `npm run db:reset`, `prisma migrate reset`,
  `prisma db push` or `prisma migrate dev`. Builders never touch a database.
  Fury applies the reviewed migration with `npx prisma migrate deploy` after
  checking the host.
- Migrations additive only. Never a clean or reset script for `User`.
- A prep event made in the preview with a Google calendar ticked creates a
  real Google event: test with a calendar Bryce named, then delete it.
- Never `git add -A` / `git add .`. Stage by path, `git show --stat HEAD`.
- Direct pushes to `main` are blocked: branch, PR, Gauntlet, merge.
- Secrets never in git, chat or code.

## Gauntlet

- `npx prisma validate` and `npx prisma generate`
- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`
- `grep -rn "@/app" src/lib/` empty
- `wc -l` on every touched file: 350 soft, 650 hard
- CLAUDE.md untouched or still at most 250 lines

## Assembled

- Stark: C1, C2a, C2b (C2a and C2b after Bryce's yes).
- Vision: always.
- Strange: a new screen a human sees.
- Captain: new modules, a migration, likely 800+ lines.
- Banner: not needed; Fury read the meal plan and session code inline.

## Contracts

### C1 — the table, the Monday-week meal rules, the reads and actions

**Objective:** everything the meals step needs below the screen: the
`WeeklyPlanAdd` table, a pure tested Monday to Sunday view over the stored
Sunday weeks, the prep choices and title, a server reader, two day-based
meal plan actions and the prep record action. No component, no page, no new
topic kind yet (the kind ships with its screen in C2b).

**Boundaries:** May touch:
- `prisma/schema.prisma` (one model plus back-relations on `User` and
  `WeeklyPlanTopic`)
- `prisma/migrations/20261129500000_weekly_plan_adds/migration.sql` (new)
- `src/lib/mealPresets.ts` (new)
- `src/lib/weeklyPlanMeals.ts`, `src/lib/weeklyPlanMeals.test.ts` (new)
- `src/lib/weeklyPlanMealsRead.ts` (new, `server-only`)
- `src/lib/weeklyPlanWrites.ts` (add one write)
- `src/lib/weeklyPlanAccess.ts`, `src/lib/weeklyPlanAccess.test.ts` (add one rule)
- `src/app/actions/mealPlans.ts` (add two actions)
- `src/app/actions/weeklyPlan.ts` (add one action)
- `docs/structure/weekly-planning.md` (a "Meals step" section)

Must not touch: any component or page, `weeklyPlanVocabulary.ts`,
`weeklyPlanSessionRead.ts`, `householdDate.ts`, `constants.ts`,
`mealPlanWrites.ts`, `mealPlanDates.ts`, `serializeMealPlan.ts`,
`package.json`, any database.

**Spec.**
- `WeeklyPlanAdd`: `id String @id @default(cuid())`, `topic` (cascade) +
  `topicId`, `weekStart DateTime` (the planning Monday at UTC midnight, the
  `weekStartInstant` convention), `user` (cascade) + `userId`, `kind String`
  ("event" only for now; "task" arrives with build 5), `refId String` (the
  event id, no foreign key: a deleted event drops off the list),
  `mealKeys String[] @default([])` (the prep's meals, each
  "YYYY-MM-DD:Slot"), `createdAt`. `@@index([topicId, weekStart, userId])`.
  House-style doc comment. Back-relations `weeklyPlanAdds` on both.
  Migration SQL by hand in the exact style of
  `prisma/migrations/20261129200000_weekly_plan_notes/migration.sql`; run no
  prisma command that touches a database.
- `src/lib/mealPresets.ts`: `export const MEAL_PRESETS = ["Leftovers",
  "Takeout", "Eating out"] as const;` with a comment that it is the one
  list (SlotEditSheet moves to it in C2a; leave SlotEditSheet alone here).
- `src/lib/weeklyPlanMeals.ts` (pure; imports only `householdDate.ts`,
  `constants.ts` for `MEAL_SLOTS`/`toMealSlot`, `mealPresets.ts`; no zone):
  - `mealWeekDays(monday: CalendarDate)`: the seven days Monday to Sunday,
    each `{ date: CalendarDate; dateKey: string; sunday: CalendarDate;
    storedOffset: number }` where `sunday = startOfWeek(date)` (the stored
    Meal Plan week the day lives in) and `storedOffset` its 0 to 6 offset.
    Monday to Saturday share one Sunday; the planning Sunday belongs to the
    next stored week (offset 0).
  - `stitchMealWeek(monday, plans: { sunday: CalendarDate; entries: {
    id; dayOffset; slot; title; recipeId }[] }[])`: the entries of the seven
    days, re-numbered so `dayOffset` 0 is Monday, 6 is Sunday; entries from
    other days of those stored weeks are dropped.
  - `mealKey(dateKey, slot)` = `${dateKey}:${slot}`; `parseMealKeys(raw,
    monday)`: an array of 1 to 28 unique strings, each a real day of that
    Monday-week plus a real slot, or null.
  - `prepChoices(entries (Monday-numbered), monday)`: every entry whose
    trimmed title is not a `MEAL_PRESETS` word (case-insensitive), ordered
    by day then `MEAL_SLOTS` order, each `{ mealKey; dateKey; dayOffset;
    slot; title }`.
  - `prepTitle(titles: string[])`: "Prep: " + titles joined with ", ".
  - Tests (`src/lib/weeklyPlanMeals.test.ts`): Monday 2026-11-30 gives Nov 30
    to Dec 6, Mon to Sat on stored Sunday Nov 29 offsets 1 to 6, Dec 6 on
    stored Sunday Dec 6 offset 0; a week crossing a month and a year end
    (Monday 2026-12-28); the daylight saving week (Monday 2026-11-02, after
    the Nov 1 change) and spring (Monday 2026-03-09); stitching takes Mon to
    Sat from one plan and Sunday from the next, drops the stored Sunday
    before Monday, and handles a missing plan; presets excluded in any case;
    order by day then slot; mealKey round trip and refusals (wrong week,
    unknown slot, duplicate, empty, 29 keys, non-array). Pass under both TZ.
- `weeklyPlanAccess.ts`: `canRecordPrep(topic: { personIds; archived },
  viewerId)`: on the topic and not archived (the kind check is added in
  C2b). Tests: on and active true; not on false; archived false.
- `weeklyPlanWrites.ts`: `recordWeeklyPlanAdd({ topicId, weekStart, userId,
  kind: "event", refId, mealKeys })`, no auth, no `revalidatePath`.
- `weeklyPlanMealsRead.ts` (`server-only`): `loadWeeklyPlanMeals(viewerId,
  topicId, monday: CalendarDate)` returns plain data only (no `Date`):
  - `mondayKey`;
  - `entries`: the stitched Monday-numbered entries. The two stored weeks
    are found with the existing `findWeekPlan(weekForDate(sunday).instant)`
    (`mealPlanWrites.ts`, `assistant/serializeMealPlan.ts`), never by
    equality;
  - `recipes`: `{ id; title; ingredients }[]` (what `SlotEditSheet` takes);
  - `preps`: the viewer's own `WeeklyPlanAdd` rows for that topic and week,
    oldest first, joined to `CalendarEvent` by `refId` (rows whose event is
    gone are left out), each `{ eventId; title; whenLabel; mealKeys }` with
    `whenLabel` like "Mon, Nov 30, 2:00 PM" built on the server in
    `HOUSEHOLD_TIME_ZONE` (`formatWeekdayShortDate` plus
    `formatHouseholdClock`; an all-day event shows the date only).
- `actions/mealPlans.ts`: `setMealPlanEntryOnDay({ date, slot, title,
  recipeId })` and `clearMealPlanEntryOnDay({ date, slot })`, `date` a
  strict "YYYY-MM-DD" (`parseDateParam`, else error). Same session check as
  their neighbours (`getVerifiedSession`). Set uses
  `setMealPlanEntryInWeekRow(weekForDate(date).instant, { dayOffset, slot,
  title, recipeId })`; clear finds the plan with `findWeekPlan` and calls
  `clearMealPlanEntryRow` (no plan means a no-op). Both call
  `refreshMealPlanViews()`. Return `{ error?: string }`.
- `actions/weeklyPlan.ts`: `recordWeeklyPlanPrep(raw: { topicId; week;
  eventId; mealKeys })`: the file's usual guard (`canUseWeeklyPlanning`),
  `parseSessionWeek`, the topic via the existing access reader,
  `canRecordPrep`, the event exists and `createdById` is the viewer,
  `parseMealKeys`; then `recordWeeklyPlanAdd`. No `revalidatePath` (same
  reason as note saves). Error words beside the rules.
- `docs/structure/weekly-planning.md`: a short "Meals step" section with
  these rules (Monday to Sunday view over stored Sunday weeks, no stored
  meal ever moves; writes by day through `setMealPlanEntryInWeekRow`; the
  adds table; presets list).

**Verification.** `npx prisma validate`, `npx prisma generate`,
`npx tsc --noEmit`, `npx eslint` on touched files, `npm test` (count before
and after), the direct TZ=UTC line, `grep -rn "@/app" src/lib/`, `wc -l`
on touched files, `git status --short`.

**Evidence required.** Command outputs; the full migration SQL; test
counts; line counts.

**Done criteria.** All pass; migration additive only; boundary held.

**Result:** DONE (Stark, 2026-11-29); Fury re-ran `tsc` after `npm ci`
(the worktree had no node_modules): exit 0. Committed.

### C2a — the meals block, the prep sheet, EventForm and SlotEditSheet

**Objective:** the client pieces of the Meals step, unwired: a meals block
(the real week, the quick links, prep) and the prep sheet, plus two additive
EventForm props and SlotEditSheet reading the shared presets.

**Boundaries:** May touch:
- `src/components/EventForm.tsx` (additive props only)
- `src/components/SlotEditSheet.tsx` (import `MEAL_PRESETS` from
  `@/lib/mealPresets` instead of its own list; nothing else)
- `src/components/WeeklyPlanMeals.tsx` (new)
- `src/components/WeeklyPlanPrepSheet.tsx` (new)
- `src/lib/weeklyPlanMealsVocabulary.ts`, `src/lib/weeklyPlanMealsVocabulary.test.ts` (new)
- `src/lib/weeklyPlanMeals.ts`, `src/lib/weeklyPlanMeals.test.ts` (add
  `prepDefaultDay` only)

Must not touch: `WeekCard.tsx`, `WeekGrid.tsx`, `MealPlanList.tsx`, every
calendar page, every Weekly Planning file not listed (C2b wires it), the
schema, any database.

**Spec.**
- `EventForm` gets three optional props; with none of them it behaves
  exactly as today (both calendar pages unchanged):
  `initialTitle?: string` (seeds the title for a new event),
  `initialStartHour?: number` (a new event starts at that hour on the seed
  day instead of the next whole hour; one hour long), and
  `onSaved?: (eventId: string) => void` (called with the new id from
  `createCalendarEvent` instead of `router.push("/calendar")`; edit keeps
  its push).
- `weeklyPlanMealsVocabulary.ts` (pure): every word the meals block and
  prep sheet show, as drawn in mock version 3: "Inventory", "Expiring",
  "Recipes", "Plan when to prep", "Which meals?", "Next", "Add a meal
  first.", `prepSetLine(whenLabel)` = "Prep set: " + label (the mock's
  "Prep set: Mon, 2:00 PM"; the label is the server's), "Open", and
  `mealsHeading(weekRange)` only if needed. Link targets:
  `/kitchen/inventory`, `/kitchen/expiring`, `/kitchen/cooking/recipes`.
  A small test that the words are non-empty and the link paths start with
  "/".
- `prepDefaultDay(picked: PrepChoice[]): string | null` in
  `weeklyPlanMeals.ts`: the earliest `dateKey` (Bryce's call A, pending his
  final yes). Tests.
- `WeeklyPlanMeals.tsx` (client) props: `topicId`, `weekKey` (the session
  week), and C1's `WeeklyPlanMeals` data (`mondayKey`, `entries`,
  `recipes`, `preps`), plus `eventForm: { syncTargets; people;
  currentUserId }`. It:
  - builds the week view in the browser: `weekStart` =
    `parseLocalDateString(mondayKey)` (`EventDateTimeFields`), entries as
    given (Monday-numbered), and draws `WeekGrid` when its own measured
    width (`useContainerWidth`) is at least `COLUMN_MIN_WIDTH_PX[3]`, else
    `WeekCard`, exactly as `MealPlanList` does; `onDeletePlan` is never
    passed; `today` from `useToday()` (render a placeholder while null,
    as MealPlanList does).
  - a slot tap opens `SlotEditSheet` (dayLabel `formatDayLabel`) outside
    the measured wrapper. Save and clear update local state at once
    (optimistic, like MealPlanList's `applyChange`) and call
    `setMealPlanEntryOnDay` / `clearMealPlanEntryOnDay` with the day's
    `dateKey` (from `mealWeekDays(mondayKey)`). On an error the change is
    undone and the error shows in a `role="alert"` line under the week.
  - then the three links in a three-column row (48px+ targets), the "Plan
    when to prep" button, and the viewer's preps (title bold, `whenLabel`
    under it, "Open" linking to `/calendar/{eventId}/edit`).
  - exposes its parts so C2b can place them in two orders: export
    `WeeklyPlanMealsWeek` (the week and its sheet) and
    `WeeklyPlanMealsTools` (links, prep button, preps, prep sheet), or one
    component with a `part` prop; builder's choice, stated in the report.
- `WeeklyPlanPrepSheet.tsx` (client): the sheet shape of `SlotEditSheet`
  (bottom sheet on a phone, centered card from `md`, Escape and backdrop
  close, safe-area padding). View 1 "Plan when to prep": "Which meals?" and
  one checkbox row per `prepChoices(entries, monday)` item (title, then
  short day and slot on the right, e.g. "Mon dinner" built from
  `SHORT_DAY_NAMES` and the slot in lower case), with `prepSetLine` under a
  meal already in any prep's `mealKeys` (it can still be picked); none
  ticked to start; Next disabled until one is; no choices shows "Add a meal
  first." with Next disabled. View 2: a back control "Which meals?" and
  `EventForm` with `initialTitle = prepTitle(picked titles in week order)`,
  `initialDateISO = prepDefaultDay(picked)`, `initialStartHour = 14`, and
  `onSaved(id)` calls `recordWeeklyPlanPrep({ topicId, week: weekKey,
  eventId: id, mealKeys })`; on success close the sheet and
  `router.refresh()` so the page re-reads the preps; on a record error keep
  the sheet and show the error (the event already exists in Calendar; say
  so in the error line using the action's words).
- Lucide icons only; colours by job tokens; rem text sizes; DESIGN.md.

**Verification.** `npx tsc --noEmit`, `npx eslint` on touched files,
`npm test`, the direct TZ=UTC line, `grep -rn "@/app" src/lib/`, `wc -l`
on touched files, `git diff src/components/EventForm.tsx` showing only
additive props, `git status --short`.

**Evidence required.** Outputs, the EventForm diff, line counts, which
export shape was chosen.

**Done criteria.** All pass; the two calendar pages compile unchanged;
boundary held.

### C2b — the kind, the switch, the step and the page

**Objective:** make "meals" a real topic kind: the topic sheet's "Meal
plan" switch, the template's Meal Plan topic starting with it, the step's
`meals` case placing C2a's parts, the wide layout, and the session page
loading the data.

**Boundaries:** May touch:
- `src/lib/weeklyPlanVocabulary.ts`, `src/lib/weeklyPlanVocabulary.test.ts`
- `src/lib/weeklyPlanAccess.ts`, `src/lib/weeklyPlanAccess.test.ts`
- `src/lib/weeklyPlanWrites.ts`, `src/lib/weeklyPlanRead.ts`
- `src/components/WeeklyPlanTopicSheet.tsx`, `src/components/WeeklyPlanTopics.tsx`
- `src/components/WeeklyPlanSessionStep.tsx`, `src/components/WeeklyPlanSession.tsx`
- `src/app/(app)/weekly-planning/session/page.tsx`
- `docs/structure/weekly-planning.md`

Must not touch: C2a's files except to import them, `weeklyPlanSessionRead.ts`
(the page loads meals beside it), the schema, any database.

**Spec.**
- `WEEKLY_PLAN_TOPIC_KINDS = ["notes", "meals"]`; the template entry
  "meal-plan" carries kind "meals" (extend the template tuple with an
  optional kind, default "notes"); setup writes each template topic's kind.
  Word `mealPlanLabel: "Meal plan"` in `WEEKLY_PLAN_WORDS`. Tests: only
  "meal-plan" is meals; narrower accepts "meals".
- `validateTopicInput` takes `kind` (a known kind; missing means "notes"
  so an old client still works); create and update write it; the topic
  list and sheet carry it; the sheet shows a `ToggleSwitch` row "Meal plan"
  under "Review and plan boxes" (on = "meals", off = "notes"). Tests.
- `canRecordPrep` also needs the topic's kind to be "meals" (the access
  reader returns it). Test.
- `WeeklyPlanSessionStep`: a `meals` case. Phone order: the header, last
  week's plan, the week, the tools, the review and plan boxes, Recommit.
  The header, last week, boxes and Recommit are the notes case's own
  pieces, reused (extract them; never a second copy). When the step's own
  measured width is at least `COLUMN_MIN_WIDTH_PX[3]`: header, the week,
  then two equal columns: tools left; last week, boxes, Recommit right
  (mock screen 5).
- `WeeklyPlanSession`: the column stays `max-w-2xl` for every kind but
  meals, which uses the page's full width (the top line and the bottom bar
  follow the same width).
- Session page: when a step has kind "meals", load
  `loadWeeklyPlanMeals(user.userId, topicId, week)`, the household roster
  (the `calendar/new/page.tsx` select, active users only) and
  `loadSyncTargets(user.userId)`, and pass them down. Nothing extra loads
  when no step is meals.
- `docs/structure/weekly-planning.md`: the kind, the switch, the layout
  rule.

**Verification.** As C2a, plus `npm run build`.

**Evidence required.** Outputs, line counts, test counts.

**Done criteria.** All pass; a notes step renders exactly as before;
boundary held.

## Gate results

### Vision pass 1: BLOCKED (1 blocker, 7 notes)

Gauntlet re-run green (2516 tests; build; tsc; eslint); tests also pass
under Denver, UTC and Auckland; boundary clean; migration additive.

- BLOCKER: meal changes live only in `WeeklyPlanMeals`' local state and
  the page is never re-read, so leaving the step and coming back shows the
  old meals (and the prep sheet offers a meal that was changed, making a
  real "Prep: Soup" event for what is now Tacos). Fix: `router.refresh()`
  after a successful day write, once no other write is in flight.
- NOTE: error undo restores the whole `before` (display only; same as
  MealPlanList).
- NOTE: wide and narrow layouts place the parts at different tree
  positions, so rotating an iPad across the width with the prep sheet open
  remounts it and loses the ticks.
- NOTE: EventForm's Save is enabled again while `recordWeeklyPlanPrep`
  runs, and after a record error, so a second tap makes a second event.
- NOTE: a client sending no `kind` saves "notes"; every current caller
  sends it.
- NOTE: the existing households' Meal Plan topic stays "notes" until the
  switch is turned on (decision 6); say so in the phone test.
- NOTE: dates sound across UTC server and Denver browser, DST, month and
  year ends; EventForm unchanged without the new props; prep guards all
  present.

### Captain pass 1: BLOCKED (3 blockers, notes)

- BLOCKER: `mealKeys String[]` is a Postgres scalar list ("No Prisma enums
  or provider-specific schema features"; the `Recipe` comment names this
  case). Fix: a text column, one key per line, pure store/read pair.
- BLOCKER: `whenLabel`'s timed branch copies `feedbackTimeLabel`
  (`src/lib/feedbackTime.ts`, a One source of truth entry). Fix: call it.
- BLOCKER: a third words file while the companion says there are two.
  Fix (b): Fury amends `docs/structure/weekly-planning.md` (Captain's draft).
- NOTES taken in F1: `PREP_START_HOUR` beside `prepDefaultDay`; the "Mon
  dinner" label as a vocabulary function; link labels through
  `navLabelForPath`; `MEAL_PRESETS` gets a STRUCTURE.md headline.
- NOTES left for later (recorded, not this PR): a zone-free
  `storedWeekOf(date)` in `mealPlanWeek.ts` shared by `weekForDate` and
  `mealWeekDays`; `clearMealPlanEntryInWeekRow` beside the set; one
  `loadEventFormPeople()` reader (third copy of the event-form roster); a
  total per-kind record before build 6 adds a kind; `WEEKLY_PLAN_ADD_KINDS`
  when "task" arrives; `parseLocalDateString` has two more importers to
  move; the companion is at 162 lines.

### Strange pass 1: BLOCKED (2 blockers, notes)

Screens at 390 and 1180x820, light and dark, pinned and unpinned menu.
Words, switch, prep runs, "Prep set", Today highlight, notes step and
bottom bar all match the mock and DESIGN.md.

- BLOCKER: at 1024px and up the step goes wide but the week stays the
  phone day list: `MealsStep` re-parents the week, and
  `useContainerWidth(weekRef)` keeps watching the removed div. Fix: one
  measurement, `wide` passed in.
- BLOCKER: a save that throws (network down) leaves the meal on screen as
  saved, no error (`void send().then(...)` with no catch).
- NOTES: heading reads "Nov 30 to Dec 6" (WeekCard's own) where the mock
  had "Meals for Nov 30 to Dec 6"; "Prep set" uses the longer server label;
  "Open" needs an `aria-label` (taken in F1); Open lands in Calendar after
  saving; hard reload shows a blank gap, not a skeleton (as Meal Plan
  does); event form values look muted (pre-existing); People includes
  Tablet (pre-existing).
- Dev data: everything created was removed through the app; two
  `WeeklyPlanAdd` rows remain with their events deleted (dropped with the
  table in F1's dev fix). No Google events were made (no sync targets on
  Bryce's dev login).

### Bryce's call on the dev fix

2026-11-29, asked in this session: drop only the new `WeeklyPlanAdd` table
and its migration record on the dev branch, then re-apply the corrected
migration. Answer: "Yes, fix it on dev (Recommended)".

### F1 — fix batch (Stark)

**Objective:** clear every blocker above plus the notes marked "taken".

**Boundaries:** May touch `prisma/schema.prisma` (the `mealKeys` line and
its comment), `prisma/migrations/20261129500000_weekly_plan_adds/migration.sql`,
`src/lib/weeklyPlanMeals.ts` and its test, `src/lib/weeklyPlanMealsRead.ts`,
`src/lib/weeklyPlanWrites.ts` (`recordWeeklyPlanAdd` only),
`src/lib/weeklyPlanMealsVocabulary.ts` and its test,
`src/components/WeeklyPlanMeals.tsx`, `src/components/WeeklyPlanPrepSheet.tsx`,
`src/components/WeeklyPlanSessionStep.tsx` (the meals case only). Must not
touch: `useContainerWidth.ts`, `feedbackTime.ts`, `nav.ts`, docs,
STRUCTURE.md, EventForm, any database.

**Spec.**
1. Meals survive leaving the step (Vision): after a successful day write,
   `router.refresh()` once no other day write is in flight (a pending-count
   ref), so the page re-reads; the existing prop sync takes the server's
   entries.
2. One measurement (Strange B1): `MealsStep` measures once and passes
   `wide` into `WeeklyPlanMeals` (`WeekGrid` when wide, else `WeekCard`);
   remove the inner `useContainerWidth`. Keep ONE element tree for both
   layouts (switch only classes, for example CSS grid placement and
   `order`), so going wide or narrow never remounts the week, the tools or
   an open prep sheet (Vision's rotation note).
3. Thrown saves (Strange B2): a rejected day write is treated as an error:
   undo, and the warn line "Couldn't save that meal. Check your connection
   and try again." (words in `weeklyPlanMealsVocabulary.ts`).
4. `mealKeys` as text (Captain B1): `mealKeys String @default("")` with a
   comment (one key per line; never a Postgres list, the `Recipe` rule);
   migration line `"mealKeys" TEXT NOT NULL DEFAULT ''`; pure
   `storeMealKeys(keys): string` and `readStoredMealKeys(text): string[]` in
   `weeklyPlanMeals.ts` (empty or junk reads as `[]`; only well-formed keys
   kept), used by the write and the reader; tests.
5. `whenLabel`'s timed branch calls `feedbackTimeLabel(event.startAt)`
   (Captain B2).
6. Notes: `PREP_START_HOUR = 14` moves beside `prepDefaultDay`;
   `prepChoiceDayLabel(dateKey, slot)` ("Mon dinner") in the meals
   vocabulary with a test; link labels come from `navLabelForPath(path)`
   (only the paths stay in the vocabulary); each prep's "Open" gets
   `aria-label` "Open {title}" through a vocabulary function.
7. One prep, one event (Vision note): once `EventForm` has made the event,
   the sheet stops offering Save: it shows a saving state while
   `recordWeeklyPlanPrep` runs; on a record error it shows the error with
   only a Close button (the event already exists in Calendar).

**Verification.** The Gauntlet (prisma validate and generate, tsc, eslint,
npm test, the TZ=UTC line, build, `@/app` grep, wc -l), `git status`.

**Evidence required.** Outputs, the migration SQL, line counts.

**Done criteria.** All pass; boundary held.

### Vision pass 2: BLOCKED (1 blocker)

- **BLOCKER:** `WeeklyPlanPrepSheet.handleSaved` calls `recordWeeklyPlanPrep`
  with no `.catch`. If the record call throws (connection drops after the
  event saved), the sheet shows "Saving..." forever and the person may plan
  the prep again, making a second event.
- Notes: "Saving..." should be the single ellipsis character EventForm uses;
  the X in the saving and error states still reads "Close without saving",
  which is untrue once the event exists. The STRUCTURE.md and
  `docs/structure/weekly-planning.md` edits in the F1 commit were Fury's own
  (Captain pass 1's third blocker), outside Stark's boundary by design.

### Captain pass 2: PASS

All three pass 1 blockers cleared (text `mealKeys`, `feedbackTimeLabel`,
the third words file documented).

### Strange pass 2: PASS (notes only)

Ran the app at 1180x820 (menu button, rail, sidebar) and 390x844 light and
dark. The seven-day grid shows when wide; a resize with the prep sheet open
keeps the ticks; a thrown save undoes with the amber warn line; meals survive
Next then Back; a slow record shows "Saving..." with no second Save. Notes:
the phone warn line sits under the whole week (later polish); hide the back
chevron while saving (taken in F2); the Recipes link uses the older forwarding
path (pre-existing). Dev data he made was put back through the app; one
`WeeklyPlanAdd` row for a deleted event stays on dev (no way to remove it in
the app, harmless).

### F2: fix batch (Stark)

**Objective:** clear Vision pass 2's blocker and the two notes, plus
Strange's chevron note.

**Boundaries:** May touch `src/components/WeeklyPlanPrepSheet.tsx`,
`src/lib/weeklyPlanMealsVocabulary.ts` and its test. Must not touch anything
else.

**Spec.**
1. `handleSaved`: chain `.catch(() => ({ error: WEEKLY_PLAN_MEALS_WORDS.recordFailed }))`
   before `.then`, the same shape as `WeeklyPlanMeals`' day writes. New word
   `recordFailed: "Check your connection."` (shown through `prepRecordError`).
2. `savingPrep` becomes "Saving…" (one ellipsis character, as EventForm).
3. While saving or showing the record error: the X's `aria-label` is
   `closeButton` ("Close"), and the header shows the plain heading, not the
   back chevron.

**Verification.** The Gauntlet, `git status`.

**Evidence required.** Outputs, the diff.

**Done criteria.** All pass; boundary held.

### Vision pass 3: PASS

Re-ran the whole Gauntlet (2521 tests; the UTC line 2511 pass, 10 skipped;
build exit 0). The F2 catch clears the pass 2 blocker; both notes cleared;
boundary clean. NOTE (left for later): the sheet's backdrop button still reads
"Close without saving" to a screen reader once the event exists.

## Delivery

**Status: merged and deployed** (2026-11-29).

- PR #152 merged into `main` as 787ae17 (merge commit). Branch
  `claude/weekly-planning-b7-meals`, commits 5730797 (C1), cbef547 (C2a), 714b8c2 (C2b),
  a203b83 (migration timestamp), e1524ca (F1), 97076a8 (F2), 2eb64a7 and
  678d2f6 (records).
- Gauntlet check green on the PR (4m20s). The migration
  `20261129500000_weekly_plan_adds` is additive (one new table) and runs in
  the Vercel build.
- Gates: Vision PASS on pass 3, Captain PASS on pass 2, Strange PASS on
  pass 2. All within the 3-pass budget.
- Phone tests for Bryce and Emily: `.avengers/status.md`, top of Bryce's
  checklist. The existing Meal Plan topic needs its "Meal plan" switch turned
  on first.

**Left on purpose (notes, not this mission's job):**
- The prep sheet's backdrop still reads "Close without saving" to a screen
  reader after the event exists (Vision pass 3).
- On a phone the meal save warning sits under the whole week, far from the
  slot (Strange pass 2).
- The Recipes link uses the older forwarding path `/kitchen/cooking/recipes`.
- One `WeeklyPlanAdd` row for a deleted test event stays on the dev branch.
- The Meal Plan page itself still runs Sunday to Saturday; the combined
  "Monday starts the week" build owns that (handoff below).

## Handoff: the Meal Plan page for the "Monday starts the week" build

The planning chat (2026-11-29) folds the Meal Plan page's week order into
one combined build with habits and chores; this build does not offer it as
its own card. What this build leaves and what that build needs:

- **What already exists.** `src/lib/weeklyPlanMeals.ts` is a tested,
  pure Monday to Sunday view over the stored Sunday weeks (`mealWeekDays`,
  `stitchMealWeek`). `setMealPlanEntryOnDay` / `clearMealPlanEntryOnDay` in
  `src/app/actions/mealPlans.ts` write any slot by calendar day, finding or
  creating the stored week. The Weekly Planning step already uses both;
  `WeekCard`/`WeekGrid` draw a Monday week when given a Monday `weekStart`
  and Monday-numbered entries.
- **Storage choice to make first.** `MealPlan.weekStart` is a Sunday
  instant (a phone's local midnight) and `MealPlanEntry.dayOffset` 0 is
  Sunday. Two paths: (a) keep storage and make the page a view, as the step
  does (no data change, safest); (b) re-key rows to Mondays, which moves
  every saved meal and is a data-changing migration (the danger register
  says additive only, so it would need Bryce's explicit call). Fury
  recommends (a).
- **What on the page assumes one stored row per week** (each needs a
  rethink under (a)): `MealPlanList.tsx` (current, future and past weeks by
  `sundayOf`; `Plan a week`; delete week), `CreatePlanSheet.tsx`
  (`sundayOf(new Date())`, week chips), `WeekSummaryCard.tsx`,
  `PastMealWeeks.tsx` (`Week of ...`), `AddToMealPlanSheet.tsx` (recipe
  page's add, picks a plan id), and the dashboard Today's meals tile. Under
  (a), "delete a week" would clear seven days across two stored rows, and
  "Plan a week" may no longer be needed (a day-based write creates rows).
- **Leave alone.** The Assistant API's meal plan routes and summary use
  Sunday weeks in their contract with Winnie (`serializeMealPlan.ts`,
  `assistant/summary.ts`); changing them changes Winnie's API.
- **Then simplify.** Once the page shows Monday weeks, the Weekly Planning
  step and the page share one view, and `mealWeekDays` becomes the one
  week rule for both (the Settings week-order choice, if built, feeds it).
