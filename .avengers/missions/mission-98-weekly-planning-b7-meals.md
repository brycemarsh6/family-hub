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
- `prisma/migrations/20261129400000_weekly_plan_adds/migration.sql` (new)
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

## Gate results

(none yet)

## Delivery

(not yet)
