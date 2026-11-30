# Mission 97: Weekly Planning build 3, link goals and plans

**Project:** family-hub (Marshee)
**Status:** BUILDING (data layer done; screens next)
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/quirky-bassi-bb5a3c` (from `origin/main` 4e61bf2)
**Plan:** `.avengers/plans/weekly-planning-v1.md` ("The builds", item 3)

## Brief

- **Goal:** each step shows "Add goal" and "Add plan" cards. A picker links
  the viewer's existing goals (Plans & Goals) and habits (Habits & Chores)
  to the topic. Linked goals show their title, target date or "Ongoing" and
  their number; a goal shows the habits under it; a linked habit shows its
  weekly target and last week's result from the habits engine. This week's
  plan shows live progress. Read only: nothing creates or edits a goal or
  habit (build 4).
- **Done means:** on the dev database, an adult links a goal and a habit on
  a Separate topic and a Together topic; the other adult sees the Together
  links (when the goal or habit is visible to them) and never the Separate
  ones; an hours habit's "last week" equals Habits & Chores' number for that
  week; unlinking leaves the goal and habit untouched; deleting a goal or
  habit drops its link. Gauntlet green, PR merged, production deploy
  checked, `git log origin/main..HEAD` empty, phone test line in
  `.avengers/status.md`, report to the planning chat.
- **Also in this build (Bryce approved, build 2 leftovers):** remove
  "Separate: each person's notes are private." from the topic sheet (his
  words: "Yes the the separate thing"); a DESIGN.md line for `ProgressBar
  size="thick"`.
- **Out of scope:** new goals or habits, changing targets, logging (build
  4); quick add (5); feedback (6); meal planning (7, running in parallel in
  another session). No Assistant API exposure, so no audit or undo.

## Bryce's calls this mission

- 2026-11-29 (relayed by the planning chat, his words quoted there in
  full): mock https://claude.ai/artifact/KotbF6LMrD96gHwzWLAn4Y (file:
  side-session notes `mocks/weekly-planning-build3.html`) approved with:
  - Monthly habits show this month ("number 2 is fine"). Picker as
    suggested (4). Together links shared, private ones left out of the
    picker there (5). Tapping does nothing yet (6, "good to know"); later he
    wants to tap a goal and edit it inside Weekly Planning (build 4).
    Wording as drawn ("keep the words check as is"). Separate hint removed
    ("I'm fine with that").
  - "Add goal" and "Add plan" stay on the step when some are linked (as
    drawn). He wants the picker to also offer making a new goal or plan
    "right there in the moment": that is build 4 (new goal, new plan in
    sheets). Not in this build; recorded for build 4's mock.
  - Goals and plans: "goals are not never added as a habit or a chore ...
    plans turn into habits, goals don't." The mock matches: Goals lists
    goals, Plans lists habits, a goal's habits show inside its card.
  - Week: "all habits and meal plans, the tracking of them needs to run
    from Monday through Sunday ... Sunday finishes off the week ... The only
    thing that's just going to display Sunday as the first day is going to
    be the calendar." Changing the habits week is its own PR (stored
    Sunday-keyed rows: chore week overrides, biweekly anchors). Build 3 reads
    "the habit's own Habits & Chores week", so it shows Monday to Sunday by
    itself once that PR lands, with no change here. Until then it shows
    Sunday to Saturday with its dates. Fury asked Bryce, through the
    planning chat, to confirm that order.

## Fury's calls (inside Bryce's decisions; the mock asks about the visible ones)

- **Last week = the habit's own Habits & Chores week** (Sunday to
  Saturday): the day passed to the engine is `previousWeek(week)` (the
  Monday a week before the planning week), whose Habits week is the Sunday
  to Saturday that ended just before the planning week's Monday. Shown with
  its dates. This is the `goalsRecap.ts` precedent (`buildPlanItemView` with
  a day in the past week). No Monday-to-Sunday habit count is written.
- Monthly habits show this month so far (the real today), labelled "this
  month".
- `linkKey` uses the note key rule (`noteKeyFor`): "together" on a Together
  topic, else the viewer's id. No foreign key on `linkKey`.
- Who reads a link: the same rule as a note (`canReadNote` shape), AND the
  goal passes `canSee` / the habit passes `canSeeHabit` for that viewer. Who
  writes a link: the `canWriteNote` shape.
- Picker eligibility: goals the viewer can see that are not completed;
  habits the viewer is a participant on and can see, not archived (habits
  and chores both). On a Together topic private goals (`visibility
  "private"`) and private habits (`isPrivate`) are left out.
- A goal's habits come from its `PlanItem` rows (`kind "habit"` with a
  `habitId`), shown inside the goal card, not again as plans.
- Hours habits are read for one person: for a goal's habit, `planHabitFor`
  (the Plans & Goals rule); for a directly linked habit, the viewer if a
  participant, else nobody (shows the target only).
- Unlinking deletes the `WeeklyPlanLink` row only. A goal or habit delete
  cascades the link row away.

## Danger register

- Local dev runs against the Neon `dev` branch (host `ep-hidden-pine`). It
  holds a real snapshot of family data. Production's string lives only in
  Vercel.
- Never run `npm run db:seed`, `npm run db:reset`, `prisma migrate reset`,
  `prisma db push` or `prisma migrate dev` (can offer a reset). Builders
  never touch a database. Fury applies the reviewed migration with `npx
  prisma migrate deploy` after checking the host.
- Migrations additive only. Never a clean or reset script for `User`.
- Never `git add -A` / `git add .`. Stage by path, `git show --stat HEAD`.
- Direct pushes to `main` are blocked: branch, PR, Gauntlet, merge.
- Secrets never in git, chat or code.
- Build 7 runs in parallel: `prisma/schema.prisma`, the step renderer's
  `switch` and `weeklyPlanVocabulary.ts` get small edits; sync with `main`
  right before merging.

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

- Stark: C1, C2, then C3 (screens) after Bryce's yes.
- Vision: always.
- Strange: new cards, a picker and summary lines a human sees.
- Captain: a new table, a new reader module, likely 800+ lines.
- Banner: one brief on the goals and habits engine (in this session's log).

## Contracts

### C1 — table, link rules, words

**Objective:** the `WeeklyPlanLink` table and migration, the pure link
rules and the pure link words, all tested.

**Boundaries:** May touch:
- `prisma/schema.prisma` (exempt from the size cap per STRUCTURE.md; edit: one model, back-relations `weeklyPlanLinks`
  on `Goal` and `Habit`, `links` on `WeeklyPlanTopic`, and
  `weeklyPlanLinksCreated` on `User` if you add `createdById`; nothing else)
- `prisma/migrations/20261129400000_weekly_plan_links/migration.sql` (new)
- `src/lib/weeklyPlanAccess.ts`, `src/lib/weeklyPlanAccess.test.ts` (edit)
- `src/lib/weeklyPlanLinkVocabulary.ts` (new)
- `src/lib/weeklyPlanLinkVocabulary.test.ts` (new)

Must not touch: everything else, including `src/lib/goals.ts`, `src/lib/habits/`,
`habitsHours.ts`, `weeklyPlanVocabulary.ts`, `weeklyPlanSessionVocabulary.ts`,
`package.json`, any database. Run no prisma command that touches a database
(`prisma validate`, `prisma generate` and an offline `prisma migrate diff
--from-schema-datamodel ... --to-schema-datamodel ... --script` are fine).

**Spec.**
- `WeeklyPlanLink`: `id String @id @default(cuid())`; `topic` relation
  (cascade) + `topicId`; `linkKey String` ("together" or a user id, no
  foreign key); `goal Goal? @relation(... onDelete: Cascade)` + `goalId
  String?`; `habit Habit? @relation(... onDelete: Cascade)` + `habitId
  String?`; `sortOrder Int @default(0)`; `createdAt DateTime @default(now())`.
  `@@unique([topicId, linkKey, goalId])`, `@@unique([topicId, linkKey,
  habitId])`, `@@index([goalId])`, `@@index([habitId])`. Exactly one of
  `goalId` / `habitId` is set (the write enforces it; say so in the doc
  comment, house style like `WeeklyPlanNote`).
- Migration SQL by hand, identical to what Prisma generates; check it with
  the offline `prisma migrate diff` from main's schema to yours and paste
  the diff output. Style of `20261129200000_weekly_plan_notes`.
- `weeklyPlanAccess.ts` additions (pure):
  - `linkKeyFor(sharing, viewerId)`: the same rule as `noteKeyFor` (call
    it; do not copy it).
  - `canReadLink(topic: { sharing; personIds }, linkKey, viewerId)` and
    `canWriteLink(topic: { sharing; personIds; archived }, linkKey,
    viewerId)`: same rules as `canReadNote` / `canWriteNote` (call them or
    share one helper; one definition).
  - `canPickGoal(goal: { ownerId; visibility; completedAt: Date | null },
    viewer: { userId; isDevice }, sharing)`: `canSee` from `goals.ts` (import
    it), not completed, and not private on a Together topic.
  - `canPickHabit(habit: { isPrivate; participantIds; archived: boolean },
    actor: HabitActor, sharing)`: `canSeeHabit` from `src/lib/habits/access.ts`,
    the viewer is a participant, not archived, not private on a Together
    topic.
  - `canShowLinkedGoal(goal, viewer)` = `canSee`; `canShowLinkedHabit(habit,
    actor)` = `canSeeHabit` (thin, named, so the reader asks one file).
  - `validateLinkTarget(raw): { goalId } | { habitId } | { error }`: an
    object with exactly one of the two as a non-empty string.
  - Tests: Emily never reads Bryce's Separate link (and the reverse); a
    Together link is read by both people on the topic and by nobody off it;
    writing needs on-topic, not archived, matching key; a private goal is
    pickable on a Separate topic for its owner, never on a Together topic,
    never for the other person; a completed goal is never pickable; an
    archived habit or one the viewer is not on is never pickable; a private
    habit never on a Together topic; the device never picks; validation
    cases (both ids, neither, non-string, empty).
- `src/lib/weeklyPlanLinkVocabulary.ts` (new, pure, no db, no React): every word build 3
  shows, from the mock (exact strings): `goalsHeading: "Goals"`,
  `plansHeading: "Plans"`, `addGoal: "+ Add goal"` (if the "+" is an icon
  in the app, keep the word "Add goal" and note it), `addPlan`,
  `pickGoalTitle: "Add a goal"`, `pickPlanTitle: "Add a plan"`, `done:
  "Done"`, `otherAreas: "Other areas"`, `noGoals: "No goals yet. Add them in
  Plans & Goals."`, `noHabits: "No habits yet. Add them in Habits &
  Chores."`, `remove: "Remove"`, plus functions: `goalDateLabel(targetDate:
  CalendarDate | null)` "By Dec 31" / `ONGOING_LABEL` (import it from
  goalVocabulary); `goalNumberLine(current, target, unit)` "1 of 3 sales"
  using `formatMeasure` from `goalsProgress.ts` (check how it renders a
  count unit like "sales" and say what you used); `habitTargetText(...)`
  "10 hours a week" via `hoursAWeek`, "3 times a week", "Every day"
  (reuse `PERIOD_LABELS` / any existing target wording before writing a
  new one; grep first and report what exists); `lastWeekLine(rangeStart,
  rangeEnd, resultText)` "Last week (Nov 22 to 28): 6½ of 10 hours"
  (hours text from `hoursDoneText`-style pieces without the trailing "last
  week"; checks text "3 of 3"); `thisMonthLine(count, target)` "2 of 4 this
  month"; `summaryLine(title, resultText)` "Follow up calls: 2 of 10 hours
  this week"; `underGoalLine(goalTitle)` `Under "3 sales this month"`;
  `pickerAreaLine(areaLabel, detail)` "Health · 4 times a week". Use
  `formatShortCalendarDate` and the existing week-range formatter if one
  exists (grep `householdDate.ts` for "to"). No pronouns. Tests for each
  function, including a range crossing a month ("Nov 29 to Dec 5").

**Verification.** `npx prisma validate`, `npx prisma generate`, `npx tsc
--noEmit`, `npx eslint .`, `npm test` (count before and after), the direct
TZ=UTC line, `wc -l` on touched files, `git status --short`.

**Evidence required.** Outputs with counts; the migrate diff output next to
your SQL; the list of existing wording functions you reused.

**Done criteria.** All pass; boundary held; no second copy of `canSee`,
`canSeeHabit`, the key rule or any target wording.

### C2 — results, reader, writes, actions

**Objective:** the pure result math (tested against the habits engine), the
server reader for links and picker choices, the link writes and the three
actions. No UI.

**Boundaries:** May touch:
- `src/lib/weeklyPlanLinkResults.ts` (new)
- `src/lib/weeklyPlanLinkResults.test.ts` (new)
- `src/lib/weeklyPlanLinkRead.ts` (new)
- `src/lib/weeklyPlanWrites.ts` (edit: add two writes)
- `src/app/actions/weeklyPlan.ts` (edit: add three actions)
- `src/lib/weeklyPlanLinkVocabulary.ts`, `src/lib/weeklyPlanLinkVocabulary.test.ts`,
  `src/lib/weeklyPlanAccess.ts`, `src/lib/weeklyPlanAccess.test.ts` (edit,
  only if C2 needs a word or rule C1 missed; say which)

Must not touch: `src/lib/goals.ts`, `src/lib/goalsProgress.ts`,
`src/lib/goalsRead.ts`, `src/lib/habits/`, `src/lib/habitsHours.ts`,
`src/lib/habitsRead.ts`, `prisma/`, components, pages, any database.

**Spec.**
- `weeklyPlanLinkResults.ts` (pure, no db). The only place a linked habit's
  numbers are worked out, and it only calls the engine:
  `buildPlanItemView` (`goalsProgress.ts`), `planHoursView` / words in
  `habitsHours.ts`, `periodWindow` (`habits/schedule.ts`). No counting of
  logs or minutes of its own.
  - `planResult(item: PlanItemRow, habit: PlanHabit | null, week:
    CalendarDate, today: CalendarDate)` returns `{ targetText, lastWeek:
    { line, fraction, met } | null, thisMonth: {...} | null, thisWeek: {
    line, fraction, met } | null }`:
    - the day given to the engine for last week is `previousWeek(week)`;
      its range for the words is `periodWindow(spec, thatDay)` (Sunday to
      Saturday).
    - a habit whose window at that day is "this month" (monthly) gets
      `lastWeek: null` and `thisMonth` computed at `today`.
    - `thisWeek` is computed at `today` (the summary's live progress),
      null for monthly ones (they show `thisMonth`).
    - hours habits read `view.hours` (minutes); with `forUserId` null only
      `targetText` is filled.
    - a habit item with no readable habit: `targetText` from the item's own
      columns, no results.
  - `habitPlanItem(habit: { id; title })`: a `PlanItemRow` of kind "habit"
    for a directly linked habit (no goal), so the same `buildPlanItemView`
    path is used. Document why.
  - Tests (src/lib/weeklyPlanLinkResults.test.ts): for planning week Mon
    2026-11-30 the last-week range is Sun Nov 22 to Sat Nov 28; a checks
    habit's last-week count equals `windowProgress` at that day; an hours
    habit's last-week minutes equal `weekTotals(entries, Nov 28, 1)` (or the
    function Habits & Chores' Report uses; name it); entries on Sun Nov 29
    count in this week, not last week; a monthly habit gets `thisMonth`;
    the daylight saving week (planning week Mon 2026-11-02, last week Sun
    Oct 25 to Sat Oct 31, and the Nov 1 change inside the live week) gives
    the right range; a daily habit's target is 7 (or the shortened first
    week); hours with nobody to read shows only the target.
- `weeklyPlanLinkRead.ts` (`server-only`, no auth):
  - `loadWeeklyPlanLinks(viewer: { userId; role; isDevice }, topicIds:
    string[], week, today): Promise<Record<string, WeeklyPlanTopicLinks>>`.
    Topics come from `loadWeeklyPlanSessionTopics()` (never a second topic
    query). Link rows: `topicId in ids`, `linkKey in [viewer, "together"]`,
    then `canReadLink` per row. Goals: one query with plan items; shown only
    when `canShowLinkedGoal`. Habits: one `loadHabitsForPlan(ids, from)`
    call for direct links and goal habit items together, `from` the
    earliest of `startOfWeek(previousWeek(week))`, `startOfMonth(today)`,
    `startOfWeek(today)`. A habit (direct or under a goal) is shown only
    when `canShowLinkedHabit`; goal habits go through `planHabitFor`; a
    direct hours habit is read for the viewer when a participant, else
    nobody. Archived habits under a goal are left out; an archived directly
    linked habit still shows (its history).
  - `WeeklyPlanTopicLinks = { goals: { linkId; goalId; title; dateLabel;
    number: { line; fraction } | null; plans: PlanLinkView[] }[]; plans:
    PlanLinkView[] }`, `PlanLinkView = { linkId: string | null; habitId;
    title } & planResult(...)`. Plain data only (strings, numbers,
    booleans; no `Date`). Order: `sortOrder`, then `createdAt`. A goal's
    habits in their plan item order. Steps and reminders under a goal are
    not shown.
  - `loadWeeklyPlanPickables(viewer): Promise<{ together: Pickables; each:
    Pickables }>` where `Pickables = { goals: { id; title; area; detail
    }[]; habits: { id; title; area: LifeArea | null; detail }[] }`, each list
    filtered by `canPickGoal` / `canPickHabit` for that sharing. `detail`
    from the vocabulary (`goalDateLabel`; `habitTargetText` plus
    `underGoalLine` when the habit sits under a goal the viewer can see).
    Habit area is `Habit.lifeArea` via `toLifeArea` (null when unset).
  - A pure helper in `weeklyPlanLinkVocabulary.ts` (if not already there):
    `pickerSections(topicArea, items)`: the topic's area first, then "Other
    areas" (in `WEEKLY_PLAN_AREA_ORDER`, unknown area last), tested.
- `weeklyPlanWrites.ts`: `addWeeklyPlanLink({ topicId, linkKey, goalId } |
  { topicId, linkKey, habitId })`: `sortOrder` = max + 1 for that topic and
  key; a unique conflict is success (`isUniqueViolationError` from
  `src/lib/prismaErrors.ts`). `removeWeeklyPlanLink(linkId)`: deletes only
  that row (`deleteMany` by id; zero rows is success). Nothing else is
  written: never a goal, plan item or habit.
- `src/app/actions/weeklyPlan.ts`, each with the existing `guard()`:
  - `linkWeeklyPlanItem(raw: { topicId; week; goalId?; habitId? })`:
    `parseSessionWeek`, `validateLinkTarget`, topic via
    `loadWeeklyPlanTopicAccess`, `linkKeyFor`, `canWriteLink`, then the
    target re-checked on the server with `canPickGoal` / `canPickHabit` (a
    small loader in `weeklyPlanLinkRead.ts`), then the write. Returns `{
    error? ; links?: WeeklyPlanTopicLinks }` (that topic's fresh links, so
    the step redraws without a page refresh).
  - `unlinkWeeklyPlanItem(raw: { linkId; week })`: loads the link's
    `topicId` and `linkKey` (reader), the topic access, `canWriteLink(topic,
    link.linkKey, viewer)`, then remove. Returns the topic's fresh links.
  - No `revalidatePath` (same reason as notes; say so in the file comment).
  - Error words beside the rule or write that raises them, house style.
  - Types are not exported from the `"use server"` file.

**Verification.** `npx tsc --noEmit`, `npx eslint .`, `npm test` (count
before and after), the direct TZ=UTC line, `npm run build`, `grep -rn
"@/app" src/lib/`, `wc -l` on touched files, `git status --short`.

**Evidence required.** Outputs with counts; the name of the Habits & Chores
function each result test compares against; the query count of
`loadWeeklyPlanLinks`.

**Done criteria.** All pass; boundary held; no counting outside the engine;
every action guarded and re-checks the target on the server.

**C2 notes from C1 (Fury):** `lastWeekLine(weekStart, currentYear,
resultText)` takes the Habits week's Sunday (it reuses `formatWeekTitle`).
A directly linked habit's `timesPerPeriod` / `period` for
`habitTargetText` come from `buildPlanItemView`'s output (it spreads the
unexported `planShape`), so no new copy of that shape rule. "Add goal" /
"Add plan" are words; the screen adds a Lucide `Plus`.

## Log

- 2026-11-29 Fury: read the plan, missions 95 and 96, the structure doc and
  build 2's code; Banner brief on the goals and habits engine. Mock
  published (https://claude.ai/artifact/KotbF6LMrD96gHwzWLAn4Y) and sent to
  the planning chat with seven questions.
- 2026-11-29 Fury: C1 done (Stark). Re-ran tsc and `npm test` (2516 pass).
  The migration is the offline `prisma migrate diff` output (Prisma 7.9
  flags `--from-schema` / `--to-schema`); its only `ALTER TABLE` lines add
  the new table's foreign keys. Committed. `.env` copied from the main
  checkout (host `ep-hidden-pine`, the dev branch) and the migration applied
  with `prisma migrate deploy`. C2 dispatched.
- 2026-11-29 Fury: C2 done (Stark). The contract said "three actions" but
  listed two; two is right (the page reads pickables through the reader).
  Stark's own calls, for Vision: no last week for a habit made after that
  week; no "0 of 0" in an off week; a goal habit item without a Habit row
  is skipped; a goal's habit shows the plan item's title. Re-ran tsc and
  `npm test` (2528 pass). Committed.
- 2026-11-29 Vision pass 1 (data layer): BLOCKED, two blockers, gauntlet
  green (2528). (1) A directly linked Side by side (`each`) habit counted
  every participant's checks; Habits & Chores counts only the viewer's
  (`habitsToday.ts` `logsForUser`). (2) After a topic's sharing changes,
  links under the old key still show and Remove refuses them; the note
  reader keeps only the current key. NOTEs: chore week overrides and
  vacations are not applied (the same as Plans & Goals); an archived direct
  habit still gets a live this-week line; `sortOrder` max+1 not atomic
  (harmless); `pickerAreaLine` parameter name misleading. F1 written.

### F1 — Vision pass 1 fixes

**Objective:** close Vision's two blockers in the link reader, with tests.

**Boundaries:** May touch:
- `src/lib/weeklyPlanLinkRead.ts` (edit)
- `src/lib/weeklyPlanLinkResults.ts`, `src/lib/weeklyPlanLinkResults.test.ts` (edit)
- `src/lib/weeklyPlanAccess.ts`, `src/lib/weeklyPlanAccess.test.ts` (edit)
- `src/lib/weeklyPlanLinkVocabulary.ts`, `src/lib/weeklyPlanLinkVocabulary.test.ts` (edit: the parameter rename only)

Must not touch: everything else, including `src/lib/habits/`,
`src/lib/goalsProgress.ts`, `src/lib/habitsRead.ts`, any database.

**Spec.**
1. Directly linked habits read the viewer's own checks, the Habits & Chores
   rule: a checks habit passes `logsForUser(habit.logs, viewerId)` (import
   it from where `habitsToday.ts` gets it; no new filter) to the engine
   when the viewer is a participant; not a participant gives the target
   only (as hours already do). Put the choice in a pure, tested helper (for
   example `directLinkHabit(habit, viewerId)` in `weeklyPlanLinkResults.ts`)
   so it is covered by tests. A Together habit still reads the same (its
   log fans out to every participant; test it). Goal habit items stay on
   the Plans & Goals rule (`planHabitFor`), unchanged.
   Test: Side by side "Read", 3 a week, Emily checked Sun Mon Tue last
   week, Bryce nothing: Bryce's line is 0 of 3, Emily's 3 of 3.
2. Only the current key shows: a link row is shown when `canReadLink`
   passes AND its key is the topic's current key for the viewer
   (`linkKeyFor(topic.sharing, viewerId)`). Add a pure
   `isCurrentLinkKey(topic, linkKey, viewerId)` in `weeklyPlanAccess.ts`
   built on `linkKeyFor`, use it in the reader, test it (Separate to
   Together and back; Together to Separate). Old rows stay in the database.
3. Rename `pickerAreaLine`'s first parameter to something true for both
   uses (for example `lead`), and its doc comment.

**Verification.** `npx tsc --noEmit`, `npx eslint .`, `npm test` (count
before and after), the TZ=UTC direct line, `wc -l` on touched files, `git
status --short`.

**Evidence required.** Outputs with counts; the import path of
`logsForUser`; the new test names.

**Done criteria.** Both scenarios covered by a test that fails on the old
code (say how you checked that) and passes now.
- 2026-11-29 Fury: F1 done (Stark). Side by side habits read the viewer's
  own checks (`logsForUser`, `directLinkResult`); a non-participant sees the
  target only; only the current key shows (`isCurrentLinkKey`). Both new
  tests shown failing on the old behaviour. Re-ran tsc and `npm test`
  (2533 pass). Committed. Vision pass 2 waits for C3 (one pass over all).

### C3a — the step's goals and plans, and the picker

**Objective:** on each step, the Goals and Plans sections from the approved
mock (panels 1, 2, 5), the "Add a goal" / "Add a plan" picker (panels 3, 4),
wired to the C2 reader and actions. Mock file: side-session notes
`/Users/brycemarsh/Library/Application Support/Claude/side-session-notes/local_aff05007-e835-40e3-b008-c2a5ca110983/mocks/weekly-planning-build3.html`
(the Artifact is the same; builders open the file).

**Boundaries:** May touch:
- `src/components/WeeklyPlanStepLinks.tsx` (new)
- `src/components/WeeklyPlanLinkPicker.tsx` (new)
- `src/lib/useWeeklyPlanLinks.ts` (new, only if a hook is cleaner than state in the session; STRUCTURE.md's rule: a client hook in `src/lib/` that needs a Server Action receives it as a parameter)
- `src/components/WeeklyPlanSession.tsx` (edit: small, take and pass the links; it is at 284 lines, keep it under 350)
- `src/components/WeeklyPlanSessionStep.tsx` (edit: small; build 7 edits this `switch` in parallel, so add one prop and one line in the "notes" case, nothing else)
- `src/app/(app)/weekly-planning/session/page.tsx` (edit: load links and pickables)
- `src/app/(app)/weekly-planning/session/loading.tsx` (edit, only if the skeleton should show the cards)
- `src/lib/weeklyPlanLinkVocabulary.ts`, `src/lib/weeklyPlanLinkVocabulary.test.ts` (edit, only for a word C1 missed: say which)

Must not touch: the main page and its components, `WeeklyPlanTopicSheet.tsx`,
`weeklyPlanVocabulary.ts`, `DESIGN.md`, docs, `src/lib/weeklyPlanLinkRead.ts`
(report if it lacks something), any database.

**Spec.**
- Order on the step: area label, title, With tag (as today), then Goals,
  then Plans, then Last week's plan and the boxes (mock panel 2).
- Goals section: heading `goalsHeading`; each linked goal a card: title,
  date chip (`dateLabel`), when it tracks a number a `ProgressBar` and the
  number line; then its plans inside the card (title, target text on the
  right, a `ProgressBar` and the last-week line, or the this-month line for
  a monthly habit; just the target when there is no result). Then the
  dashed "Add goal" card with a Lucide `Plus`, always shown (Bryce: adding
  another must stay easy when some are linked).
- Plans section: the same for directly linked habits, then "Add plan".
- A met result shows the success treatment the session already uses for
  done (accent + Lucide `Check`, see `WeeklyPlanSessionStep.tsx`); no new
  colours.
- Remove: swipe left on a linked goal card or plan card (`SwipeActions`,
  destructive, one tap, no confirm: DESIGN.md). A goal's own plans inside
  its card have no swipe (they belong to the goal). Optimistic: the card
  goes at once; on error it comes back and the error shows in the step's
  existing bottom error area or beside the section (follow DESIGN.md).
- Picker: a bottom sheet in the house sheet pattern (read `RadioSheet.tsx`,
  `TagSelectSheet.tsx`, DESIGN.md's sheet rules): title `pickGoalTitle` /
  `pickPlanTitle`, `done` closes. Sections from `pickerSections(topic
  area, items)`: the topic's area heading (`weeklyPlanAreaLabel` or the
  label the step shows), then `otherAreas`. Each row: title, detail line
  (`pickerAreaLine` with the area label for Other areas rows, as drawn), a
  `Check` when linked on this topic. Tap toggles (link or unlink),
  optimistic, rows 48px+. The list is `pickables[step.sharing === "together"
  ? "together" : "each"]`. Empty list: `noGoals` / `noHabits`.
- State: links per topic live in the session (or the hook) so moving
  between steps keeps them; every action result's `links` replaces that
  topic's links. Moving between steps never waits.
- Page: `loadWeeklyPlanLinks(user, stepTopicIds, week, today)` and
  `loadWeeklyPlanPickables(user)` alongside the session read (in parallel
  where possible).
- Every word from `weeklyPlanLinkVocabulary.ts`; sizes in rem (CLAUDE.md
  text size rule), touch targets 48px+, Lucide icons only, colours by job.

**Verification.** `npx tsc --noEmit`, `npx eslint .`, `npm test`, `npm run
build` (exit code), `wc -l` on touched files, `git status --short`. No
browser run needed from you (Fury and Strange check the running app).

**Evidence required.** Outputs; file list with line counts; how state flows
from an action result back to the card.

**Done criteria.** All pass; boundary held; the step matches mock panels
1, 2, 5 and the picker panels 3, 4 in order and wording.

### C3b — live progress on This week's plan, the two leftovers, the record

**Objective:** This week's plan shows each linked plan's live progress
(mock panel 6); the topic sheet loses the Separate hint; DESIGN.md gets the
`ProgressBar size="thick"` line; the structure doc records build 3.

**Boundaries:** May touch:
- `src/app/(app)/weekly-planning/page.tsx` (edit: load links when started)
- `src/components/WeeklyPlanWeekPlan.tsx` (edit)
- `src/lib/weeklyPlanVocabulary.ts`, `src/lib/weeklyPlanVocabulary.test.ts`
  (edit: only the Separate hint; build 7 edits this file in parallel, so
  the smallest change)
- `src/components/WeeklyPlanTopicSheet.tsx` (edit: only the hint line)
- `DESIGN.md` (edit: one line beside `ProgressBar`)
- `docs/structure/weekly-planning.md` (edit: a "Links" section)

Must not touch: the session page and components (C3a's), the link reader,
any database.

**Spec.**
- Main page: when the week is started, `loadWeeklyPlanLinks(user, step
  ids, week, today)` and pass each topic's lines to `WeeklyPlanWeekPlan`.
  Under a topic's plan text, one small muted line per linked plan (a
  goal's plans and direct plans, in the step's order): `summaryLine(title,
  thisWeek or thisMonth text)`; a plan with neither shows nothing. No bars
  here (mock 6 shows text only).
- Topic sheet: the Separate hint is gone (Bryce). Keep the Together hint
  unless removing only one breaks the layout; say what you did. Update the
  vocabulary test.
- DESIGN.md: one line in the components list beside `ProgressBar`:
  `size="thick"` (h-3) is for the session's area sections (a sectioned
  progress row), everything else uses the default thin bar. Keep the
  house wording style; read the surrounding lines first.
- `docs/structure/weekly-planning.md`, new "### Links (mission 97)"
  section, in the doc's style: the table and `linkKey` rule; read and
  write rules (`canReadLink` / `canWriteLink` / `isCurrentLinkKey`,
  `canShowLinkedGoal` / `canShowLinkedHabit`, `canPickGoal` /
  `canPickHabit`, private items never pickable on Together); the only
  reader `weeklyPlanLinkRead.ts`, the only result math
  `weeklyPlanLinkResults.ts` (engine calls only, Side by side habits read
  the viewer's own checks, last week = the habit's Habits & Chores week via
  `previousWeek(week)`, which becomes Monday to Sunday by itself if Habits
  moves); unlink deletes only the link row; words in
  `weeklyPlanLinkVocabulary.ts`; no `revalidatePath` on link actions.

**Verification.** `npx tsc --noEmit`, `npx eslint .`, `npm test` (counts),
`npm run build`, `wc -l` on touched files, `git status --short`.

**Evidence required.** Outputs; the DESIGN.md line as written; the hint
change.

**Done criteria.** All pass; boundary held.
- 2026-11-29 Fury: C3b done (Separate hint set to "" and the sheet skips an
  empty hint; the Together hint stays; the DESIGN.md line; the structure
  doc's Links section; summary lines built in the page). C3a done (step
  cards, picker, `useWeeklyPlanLinks` hook with per-topic queues; one word
  added, `saveError`). Both committed. Local `.env` gained
  `MARSHEE_OWNER_COPY=1` (gitignored) so the dev server shows Weekly
  Planning. Fury's browser check at 375px as Bryce (dev): the empty cards,
  the picker (Spiritual first, then Other areas), linking "zz m31 goal"
  shows its habit with "Last week (Nov 22 to 28): 0 of 7". That link is
  left on dev. Gates dispatched: Vision pass 2, Captain pass 1, Strange
  pass 1, side by side.

- 2026-11-29 Fury: gate results. **Vision pass 2: BLOCK** (one blocker:
  the comment at `useWeeklyPlanLinks.ts:10` contains the text "@/app", so
  the Gauntlet's `grep -rn "@/app" src/lib/` is not empty; notes: the hook
  should always redraw from the server copy when a topic's queue empties,
  `key={line}` in WeeklyPlanWeekPlan can repeat, a link error hides behind
  a note error). **Captain pass 1: BLOCK** (the same comment; the step
  cards type the word "progress" and "Remove" themselves; `canPickGoal` /
  `canPickHabit` test the device inline, a second copy of
  `canUseWeeklyPlanning`'s rule; notes: pickables should take `today`, use
  goalWrites' `GOAL_GONE`, move `progressLines` into a tested helper,
  `actions/weeklyPlan.ts` at 369 lines after the sync). **Strange pass 1:
  BLOCK** (This week and Next week both show the same live lines; "190 of
  180 lb" for a falling goal; Remove is optimistic with the trash icon and
  danger tone). Synced with main first (merge `d336d54`, build 7 meals):
  tsc, eslint, 2555 tests, build all pass. The meals step does not draw
  links (build 7's MealsStep layout has no links slot; recorded, not this
  build's job).

### F2 — gate fixes (Vision 2, Captain 1, Strange 1)

**Objective.** Clear every blocker from the three gates, plus the notes
listed, on the merged code.

**Boundaries.** May touch: `src/lib/useWeeklyPlanLinks.ts`,
`src/lib/weeklyPlanLinkVocabulary.ts` (+ test),
`src/lib/weeklyPlanLinkResults.ts` (+ test), `src/lib/weeklyPlanAccess.ts`
(+ test), `src/lib/weeklyPlanLinkRead.ts`, `src/lib/weeklyPlanWrites.ts`,
`src/lib/weeklyPlanWeek.ts` (+ test),
`src/app/(app)/weekly-planning/page.tsx`,
`src/app/(app)/weekly-planning/session/page.tsx`,
`src/components/WeeklyPlanStepLinks.tsx`,
`src/components/WeeklyPlanWeekPlan.tsx`,
`src/components/WeeklyPlanSession.tsx`. Must not touch: schema,
migrations, DESIGN.md, STRUCTURE.md, `docs/`, CLAUDE.md, `.avengers/`
(Fury writes the docs).

**Work.**
1. `useWeeklyPlanLinks.ts:10`: reword the comment so it no longer
   contains the import path text ("never imports from the app folder").
2. Hook: when a topic's queue empties, always redraw that topic from
   `server.current[topicId]` (drop the `result?.links || result?.error`
   condition).
3. Words: add `linkProgressLabel(title)` → `"<title> progress"` and
   `linkRemoveLabel(title)` → `"Remove <title>"` to
   `weeklyPlanLinkVocabulary.ts` with tests; `WeeklyPlanStepLinks.tsx`
   uses them, typing no words itself.
4. Remove: icon `CircleMinus` (StoreListEditor precedent), tone neutral
   (drop `tone: "danger"`). Still optimistic.
5. `canPickGoal` / `canPickHabit`: remove the inline device checks (the
   device never reaches them: `canUseWeeklyPlanning` refuses it at the
   guard and the page). Replace their device test assertions with one test
   that `canUseWeeklyPlanning` refuses the device. Update the two doc
   comments.
6. `goalNumberLine`: take `start` too. When start ≤ target keep
   `"X of Y unit"`; when start > target (a falling goal) answer the
   GoalCard shape `` `${formatMeasure(target, unit)} · now ${formatMeasure(current, unit)}` ``.
   Test with start 200, target 180, current 190 and a rising case. The
   reader passes `startValue`.
7. `loadWeeklyPlanPickables(viewer, today)`: `today` comes in as a
   parameter; the session page passes it.
8. `weeklyPlanWrites.ts`: import `GOAL_GONE` from `./goalWrites` instead
   of declaring a second copy (keep the export name working for callers,
   for example by re-exporting).
9. Live progress on the right week only: a pure, tested helper in
   `weeklyPlanWeek.ts`, `liveHabitsWeek(today)` = the Monday of the
   planning week the live Habits week (Sunday to Saturday) belongs to,
   `mondayOf(addCalendarDays(startOfWeek(today), 1))`, with tests for a
   Sunday, a Monday and a Saturday. The main page shows progress lines
   only when `week` equals it; any other week passes `progress: []` and
   skips the link read.
10. Move `progressLines` out of the page into a pure, tested
    `liveProgressLines(links)` in `weeklyPlanLinkResults.ts`.
11. `WeeklyPlanWeekPlan.tsx`: key the progress lines by index, not by the
    line text.
12. `WeeklyPlanSession.tsx`: show every current error (note, tick, link),
    each on its own line, so a link error is never hidden.

**Verification.** `npx tsc --noEmit`, `npx eslint .`, `npm test` (count
goes up), the direct `TZ=UTC node --import tsx --test ...` line from the
Gauntlet, `npm run build`, `grep -rn "@/app" src/lib/` (empty), `wc -l` on
touched files, `git status --short`.

**Evidence required.** Each command's tail output; the new tests' names;
the diff stat; one line per work item saying where it landed.

**Done criteria.** All twelve items in place, every command passes, the
grep is empty, only boundary files touched, committed by path with
`git show --stat HEAD`.

- 2026-11-29 Fury: F2 done (Stark): all twelve items, 2560 tests (+5),
  UTC line 2550 pass / 10 skipped, build clean, `@/app` grep empty. Fury's
  doc amendments committed separately (device line, `liveHabitsWeek`,
  falling goal shape, the mission 97 Remove exception in DESIGN.md, the
  weekly-planning.md size record 213). Re-gates dispatched: Vision pass 3,
  Captain pass 2, Strange pass 2.

- 2026-11-29 Fury: re-gates. **Vision pass 3: PASS** (merge checked line by
  line against both parents; notes: duplicate `key={message}` in the
  session error bar; `liveHabitsWeek` uses `householdDate.startOfWeek`, so
  the Monday switch build must check it). **Strange pass 2: PASS** (live
  lines only on the Nov 30 tab, falling goal "180 lb · now 190 lb" matches
  its card, neutral CircleMinus Remove, Meals step renders, two error
  lines; notes: on a Sunday the Next week tab says "this week", fixed by
  the Monday switch; a stale preview needed a restart after the merge;
  dev data left: only Fury's "zz m31 goal" link). **Captain pass 2:
  BLOCK** (one blocker: `weeklyPlanLinkResults.ts` takes a type from
  `weeklyPlanLinkRead.ts`, which imports it at runtime: a cycle, and
  STRUCTURE.md counts type-only edges; notes: same `key={message}`;
  record `actions/weeklyPlan.ts` 369 in the soft-cap trend list).

### F3 — Captain pass 2 fix

**Objective.** Break the import cycle and key the error lines safely.

**Boundaries.** May touch: `src/lib/weeklyPlanLinkResults.ts` (+ test),
`src/components/WeeklyPlanSession.tsx`. Must not touch anything else.

**Work.** (1) In `weeklyPlanLinkResults.ts` drop the import from
`./weeklyPlanLinkRead`; give `liveProgressLines` a structural parameter
type built from the file's own types (Captain's option a). (2) In
`WeeklyPlanSession.tsx` remove duplicate error messages before rendering
(`[...new Set(errors)]`) and key by index.

**Verification.** `grep -n "weeklyPlanLinkRead" src/lib/weeklyPlanLinkResults.ts`
empty; `npx tsc --noEmit`, `npx eslint .`, `npm test` (2560),
`npm run build`, `grep -rn "@/app" src/lib/` empty.

**Done criteria.** All pass, two files touched, committed by path.

- 2026-11-29 Fury: F3 done (Stark: the cycle is broken with a structural
  type in `liveProgressLines`; error lines deduplicated and keyed by
  index). **Captain pass 3: PASS.** Final Gauntlet by Fury: prisma valid,
  tsc, eslint, 2560 tests, UTC 2550 pass / 10 skipped, build, `@/app` grep
  empty, CLAUDE.md 250. All three gates PASS.

## Delivery

- Gates: Vision PASS (pass 3), Strange PASS (pass 2), Captain PASS (pass 3).
- Migration `20261129400000_weekly_plan_links` (additive, one table) is
  applied on dev; production gets it from the Vercel build on merge.
- Tell Bryce: a falling goal's number reads like its Plans & Goals card
  ("180 lb · now 190 lb"), not "190 of 180 lb"; Remove on a link is the
  neutral CircleMinus, not the red trash his mock drew (DESIGN.md named
  exception, mission 97).
- Left on dev: Fury's "zz m31 goal" link on Spiritual "Goals & Habits".
- Phone test: `.avengers/status.md`.
- Deliberately not done: the Meals step draws no links; making a goal or
  plan from the picker and editing a goal are build 4.

## Follow-ups

- **Monday week switch: decided, queued next** (Bryce, relayed by the
  planning chat 2026-11-29: "I want everything in Marshy other than the
  calendar display to run as Monday being the start of the week ... for
  meal planning as well for habits and chores"; his "Saturday is the last
  day" is being confirmed as Sunday). Its own build, started by the
  planning chat right after this one merges, before builds 4 and 5. This
  build's "last week" follows the Habits week, so it turns Monday to Sunday
  with no change here.
- Build 4: "make a new goal or plan right there" from the picker (Bryce),
  and tap a goal to edit it inside Weekly Planning.
- Monday week switch build: check `liveHabitsWeek` (built on
  `householdDate.startOfWeek`) and its test, and the Next week tab's "this
  week" wording on Sundays (Vision and Strange notes).
- `actions/weeklyPlan.ts` is 369 lines: its next action moves the link
  actions into their own file first.
