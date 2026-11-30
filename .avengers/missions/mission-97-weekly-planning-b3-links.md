# Mission 97: Weekly Planning build 3, link goals and plans

**Project:** family-hub (Marshee)
**Status:** BUILDING (data layer; screens wait on Bryce's yes to the mock)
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

- (waiting) Mock: https://claude.ai/artifact/KotbF6LMrD96gHwzWLAn4Y (file:
  side-session notes `mocks/weekly-planning-build3.html`), sent to the
  planning chat 2026-11-29 with seven questions.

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
