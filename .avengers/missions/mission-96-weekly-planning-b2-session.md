# Mission 96: Weekly Planning build 2, the session

**Project:** family-hub (Marshee)
**Status:** BUILDING (C1a; UI waits on Bryce's mock answer)
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/weekly-planning-b2-session`
**Plan:** `.avengers/plans/weekly-planning-v1.md` ("The builds", item 2)

## Brief

- **Goal:** the step-by-step weekly session. Two new tables (notes by topic,
  week and owner; one session row per person and week), the Monday to
  Sunday week rules, the note privacy rules, and four screens: the step,
  Finish, This week's plan (on the main page) and History.
- **Done means:** on the dev database, an adult on the owner copy opens
  Weekly Planning, sees a This week / Next week switch (Sunday opens on Next
  week), starts the session, goes one step per topic they are on in area
  order, writes a review and plan (saved on blur and on Back/Next/Finish),
  ticks Recommit (saved at once), leaves and resumes at the same step on
  another device, finishes, and sees This week's plan and History. A
  Separate note is never readable by the other adult; a Together note is
  read and written only by people on the topic. A failed save keeps the
  text and shows the error in the bottom bar. Gauntlet green, PR merged,
  production deploy checked, `git log origin/main..HEAD` empty, phone test
  line in `.avengers/status.md`, report to the planning chat.
- **Out of scope:** linking goals and habits, results, quick add (event and
  task), spouse feedback, meal planning step (builds 3 to 7). No Assistant
  API exposure, so no audit or undo.

## Bryce's calls this mission

- 2026-11-29 (relayed by the planning chat): Recommit is per person, even
  on a Together topic ("Each ticks their own"). Notes stay shared on
  Together topics. History by week only for now. Mock questions 2, 4 and 5
  and the mock itself still waiting.
- 2026-11-29 (relayed from the build 1 session, his words "yes, add the
  structure rule with build 2"): Captain's mission 95 STRUCTURE.md
  amendment on feature eligibility checks, added to the `validatedPeople`
  entry by Fury. Captain checks it in this mission's gate.

- (waiting) Mock `mocks/weekly-planning-build2.html` in the side-session
  notes folder, sent 2026-11-29 through the planning chat with five
  questions.

## Fury's calls (inside Bryce's decisions)

- `weekStart` is stored as the Monday at UTC midnight (the all-day
  convention, `utcMidnightInstant`), never zone midnight.
- `noteKey` is "together" for a Together topic, else the writer's user id.
  It has no foreign key (the `VisionStatement.boardKey` pattern). A topic
  switched between Together and Separate keeps its old rows; the step shows
  the key that matches the topic's current setting.
- A person always reads their own Separate notes (history survives being
  taken off a topic). Writing needs: on the topic, topic not archived, the
  key that matches the topic now, and the week is this week or next week
  (history is read only).
- Note text is capped at 2000 characters per box (the feedback limit).
- Note, Recommit and step saves do not call `revalidatePath` (the pages are
  `force-dynamic`, the browser holds the state, and a refresh mid-typing
  would fight the boxes). Finish does.

## Danger register

- Local dev runs against the Neon `dev` branch (host `ep-hidden-pine`). It
  holds a real snapshot of family data. Production's string lives only in
  Vercel.
- Never run `npm run db:seed`, `npm run db:reset`, `prisma migrate reset`,
  `prisma db push` or `prisma migrate dev` (which can offer a reset).
  Builders never touch a database. Fury applies the reviewed migration with
  `npx prisma migrate deploy` after checking the host.
- Migrations additive only. Never a clean or reset script for `User`.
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

- Stark: C1a, C1b, C2 (C2 after Bryce's yes).
- Vision: always.
- Strange: new screens a human sees.
- Captain: new modules, a migration, new routes, likely 1000+ lines.
- Banner: not needed; Fury read build 1's code inline (about 1700 lines).

## Contracts

### C1a — tables, week rules, note rules

**Objective:** the two tables, the pure week module and the pure note
privacy rules, all tested.

**Boundaries:** May touch:
- `prisma/schema.prisma` (exempt from the size cap per STRUCTURE.md; edit: two models, back-relations on `User` and
  `WeeklyPlanTopic`)
- `prisma/migrations/20261129200000_weekly_plan_notes/migration.sql` (new)
- `src/lib/weeklyPlanWeek.ts` (new)
- `src/lib/weeklyPlanWeek.test.ts` (new)
- `src/lib/weeklyPlanAccess.ts`, `src/lib/weeklyPlanAccess.test.ts` (edit)
- `src/lib/weeklyPlanVocabulary.ts`, `src/lib/weeklyPlanVocabulary.test.ts`
  (edit: only the kind narrower and the note limit below)

Must not touch: everything else, including `householdDate.ts`,
`constants.ts`, `package.json`, any database.

**Spec.**
- `WeeklyPlanNote`: `id String @id @default(cuid())`, `topic` relation
  (cascade) + `topicId`, `weekStart DateTime` (a Monday at UTC midnight),
  `noteKey String` ("together" or a user id, no foreign key), `review String
  @default("")`, `plan String @default("")`,
  `createdAt`, `updatedAt @updatedAt`, `@@unique([topicId, weekStart,
  noteKey])`, `@@index([noteKey, weekStart])`. Doc comment in the house style
  (say rows are never pruned: history).
- `WeeklyPlanRecommit` (Bryce: each person ticks their own, even on a
  Together topic): `id`, `topic` (cascade) + `topicId`, `weekStart`, `user`
  (cascade) + `userId`, `createdAt`, `@@unique([topicId, weekStart,
  userId])`, `@@index([userId, weekStart])`. A row means that person
  recommitted to that topic that week; unticking deletes it. Back-relations
  `weeklyPlanRecommits` on `User`, `recommits` on `WeeklyPlanTopic`.
  Access: `canRecommit(topic: { personIds; archived }, viewerId)`; a person
  only reads their own ticks.
- `WeeklyPlanSession`: `id`, `user` relation (cascade) + `userId`,
  `weekStart DateTime`, `lastTopicId String?` (no foreign key: a topic is
  only ever archived; the reader ignores an id it doesn't know),
  `finishedAt DateTime?`, `createdAt`, `updatedAt`, `@@unique([userId,
  weekStart])`. Back-relation `weeklyPlanSessions` on `User`, `notes` on
  `WeeklyPlanTopic`.
- Migration SQL by hand, matching exactly what Prisma would generate
  (CREATE TABLE, CREATE UNIQUE INDEX / CREATE INDEX, ADD CONSTRAINT FOREIGN
  KEY only). Copy the exact style of
  `prisma/migrations/20261129100000_weekly_plan_topics/migration.sql`. Run no
  prisma command that touches a database.
- `src/lib/weeklyPlanWeek.ts` (pure, built on `householdDate.ts`, imports
  `HOUSEHOLD_TIME_ZONE` from constants, never a typed zone):
  - No "today" helper here: callers pass `today` from the existing
    `householdToday(new Date())!` in `src/lib/assistant/today.ts` (pages and
    actions already use it). Tests call it too.
  - `mondayOf(date): CalendarDate` (a Monday is its own; a Sunday goes back
    six days).
  - `WEEKLY_PLAN_WEEK_CHOICES = ["this", "next"] as const`, type
    `WeeklyPlanWeekChoice`; `weekForChoice(today, choice)`: this = Monday of
    today, next = that plus 7.
  - `defaultWeekChoice(today)`: "next" on a Sunday, else "this".
  - `choiceForWeek(today, week)`: "this" | "next" | null.
  - `parseSessionWeek(raw: unknown, today): CalendarDate | null`: a strict
    `YYYY-MM-DD` string (`parseDateParam`) that is a Monday and is this week
    or next week; anything else null (arrays, wrong day, other weeks).
  - `parseHistoryWeek(raw: unknown, today): CalendarDate | null`: a strict
    Monday on or before this week's Monday.
  - `previousWeek(week)`: minus 7.
  - `weekStartInstant(week): Date` (= `utcMidnightInstant`) and
    `weekFromStored(stored: Date): CalendarDate` (= `calendarDateFromUtcMidnight`).
  - `weekKey(week): string` (= `formatCalendarDate`), the only shape a week
    crosses to the browser in.
  - Tests (in src/lib/weeklyPlanWeek.test.ts, new): every weekday of one week maps to the
    right Monday; Sunday's default is next week and Monday to Saturday's is
    this week; the US daylight saving end week (Sunday 2026-11-01 and the
    days around it) and the spring week (2026-03-08); the existing `householdToday`
    at 05:30Z on a Monday is still Sunday in Denver (positive control at 07:30Z
    is Monday); `parseSessionWeek` accepts this and next Monday and refuses
    last week, a Tuesday, `2026-02-30`, an array, a number; `parseHistoryWeek`
    accepts a past Monday and refuses next week; stored round trip. Tests pass
    under both TZ=UTC and TZ=America/Denver.
- `src/lib/weeklyPlanAccess.ts` (pure, add):
  - `WEEKLY_PLAN_TOGETHER_KEY = "together"`.
  - `noteKeyFor(sharing, viewerId)`: "together" for together, else viewerId.
  - `canReadNote(topic: { sharing; personIds }, noteKey, viewerId)`: own key
    (noteKey === viewerId) always true; "together" only when the viewer is on
    the topic (`isTopicPerson`, no longer dormant); any other key false.
  - `canWriteNote(topic: { sharing; personIds; archived: boolean }, noteKey,
    viewerId)`: viewer on the topic, not archived, and noteKey ===
    `noteKeyFor(topic.sharing, viewerId)`.
  - `validateNoteText(raw: unknown): { review; plan } | { error }`: both
    strings (missing means ""), each at most `WEEKLY_PLAN_NOTE_MAX`, kept as
    typed (no trim). Error words beside the rule.
  - `sessionTopicIds(viewerId, topics: { id; personIds }[])`: the ids the
    viewer is on, in the order given.
  - Tests: Emily never reads Bryce's Separate note (and the reverse); both
    read and write a Together note when both are on it; someone not on a
    Together topic can neither read nor write it; a person taken off a
    Separate topic still reads their own old note but cannot write; archived
    topic refuses writes; a Separate viewer cannot write the "together" key
    and a Together viewer cannot write their own id key; text limit at
    2000 and 2001; non-strings refused.
- `weeklyPlanVocabulary.ts`: `WEEKLY_PLAN_NOTE_MAX = 2000`;
  `toWeeklyPlanTopicKind(raw): WeeklyPlanTopicKind | null` (null for an
  unknown kind) and export the `WeeklyPlanTopicKind` type; update the
  `WEEKLY_PLAN_TOPIC_KINDS` comment (no longer dormant: the step renderer
  switches on it). A test for the narrower.

**Verification.** `npx prisma validate`, `npx prisma generate`,
`npx tsc --noEmit`, `npx eslint` on touched files, `npm test` (count before
and after), the direct TZ=UTC line, the src/lib import check (grep for `@/app` under src/lib, expect nothing),
`wc -l` on touched files, `git status --short`.

**Evidence required.** Command outputs; the full migration SQL; test
counts; line counts.

**Done criteria.** All pass; migration additive only; boundary held.

### C1b — session reader, writes, actions

**Objective:** read a person's session, This week's plan and History, and
save notes, Recommit, the step and Finish, through guarded actions.

**Boundaries:** May touch:
- `src/lib/weeklyPlanSessionRead.ts` (new, `server-only`)
- `src/lib/weeklyPlanRead.ts` (edit: one topic-access reader below)
- `src/lib/weeklyPlanWrites.ts` (edit: four writes below)
- `src/app/actions/weeklyPlan.ts` (edit: four actions below)
- `docs/structure/weekly-planning.md` (edit: the note and session rules)

Must not touch: C1a's files (read only), schema, any component or page,
`STRUCTURE.md`, any database.

**Spec.**
- `weeklyPlanRead.ts`: `loadWeeklyPlanTopicAccess(id)` returns `{ sharing,
  personIds, archived } | null` (null for a missing id). The only reader of
  the topic tables stays this file.
- `weeklyPlanSessionRead.ts` (the only reader of `WeeklyPlanNote` and
  `WeeklyPlanSession`; plain data only, no `Date` crosses; every note row
  it returns passes `canReadNote`, and the key it shows for a topic is
  `noteKeyFor(topic.sharing, viewerId)`):
  - `loadWeeklyPlanSession(viewerId, week)`: the steps are the active topics
    the viewer is on (`sessionTopicIds` over `loadWeeklyPlanTopics()` areas
    in order; a topic whose kind `toWeeklyPlanTopicKind` doesn't know is left
    out). Each step: `{ topicId, title, area, areaLabel, group, hint, kind,
    sharing, reviewPlan, others: { id, displayName }[]` (people on it except
    the viewer), `note: { review, plan }` (empty strings with no row),
    `recommitted` (the viewer's own tick), `lastWeek: { plan, recommitted } | null` (the note's plan for
    `previousWeek(week)` with that key and the viewer's own tick that week;
    null when both are empty) `}`. Plus `weekKey`, `resumeIndex` (index of
    `lastTopicId` among the steps, 0 when null or not found), `finishedDay`
    (the household date of `finishedAt` as `weekKey` shape, or null),
    `started` (a session row exists), `recommittedCount`.
  - `loadWeeklyPlanHistory(viewerId, today)`: weeks strictly before
    `mondayOf(today)` that hold at least one readable note with text or one of the
    viewer's own ticks, newest first: `{ weekKey, recommittedCount, finished }`
    (`finished` from that week's session row). History shows "N
    recommitted" with no "of M": past totals are not stored.
  - `loadWeeklyPlanHistoryWeek(viewerId, week)`: that week's readable notes
    with text and the viewer's own ticks, archived topics included, grouped by area in
    `WEEKLY_PLAN_AREA_ORDER`, then by topic `sortOrder`: `{ weekKey, areas:
    { area, label, topics: { topicId, title, group, review, plan,
    recommitted }[] }[] }`.
- `weeklyPlanWrites.ts` (no auth, no `revalidatePath`, as the header says;
  update the header):
  - `upsertWeeklyPlanNote({ topicId, weekStart, noteKey, review, plan })`:
    sets the two texts only.
  - `setWeeklyPlanRecommit({ topicId, weekStart, userId, recommitted })`:
    creates the `WeeklyPlanRecommit` row (a duplicate is fine: already
    ticked) or deletes it.
  - Both: a create race (P2002 via `isUniqueViolationError`) retries the
    upsert once. A missing topic (`isMissingRowError` or foreign key) answers
    `TOPIC_GONE`.
  - `setWeeklyPlanSessionStep({ userId, weekStart, topicId })` and
    `finishWeeklyPlanSession({ userId, weekStart })` (sets `finishedAt` now,
    each time), both upserts on `[userId, weekStart]` with the same retry.
- `src/app/actions/weeklyPlan.ts`, four actions, each after `guard()`:
  `today = householdToday(new Date())!` (from `src/lib/assistant/today.ts`),
  `week = parseSessionWeek(raw.week, today)` else a refusal word ("That week
  can't be changed here." beside the action), then:
  - `saveWeeklyPlanNote(raw: { topicId, week, review, plan })`: `topicId`
    a string; `validateNoteText`; `loadWeeklyPlanTopicAccess`; key =
    `noteKeyFor`; `canWriteNote` else refuse; write. No `revalidatePath`.
  - `setWeeklyPlanRecommitAction(raw: { topicId, week, recommitted: boolean })`:
    `canRecommit` instead of `canWriteNote`; no `revalidatePath`.
  - `saveWeeklyPlanStep(raw: { week, topicId })`: the viewer must be on the
    topic (`isTopicPerson`) else refuse; no `revalidatePath`.
  - `finishWeeklyPlanWeek(raw: { week })`: write, then
    `refreshWeeklyPlanViews()`.
  All return `{ error?: string }`. No types exported.
- `docs/structure/weekly-planning.md`: a "Notes and the session" section:
  who reads and writes a note (the four rules), Recommit is per person on
  every topic (`WeeklyPlanRecommit`, own ticks only), the key rule, week storage
  (Monday UTC midnight, `weeklyPlanWeek.ts` the only week rule, days cross
  as `YYYY-MM-DD`), the two readers' files, history is read only and rows
  are never deleted, and why note saves skip `revalidatePath`.

**Verification.** tsc, `npx eslint .`, `npm test`, the TZ=UTC line,
`npm run build` with exit code, the src/lib import check, `wc -l`,
`git status --short`.

**Evidence required.** Outputs; line counts; the actions' guard order
quoted.

**Done criteria.** All pass; boundary held; every read path filters through
`canReadNote` and every write through `canWriteNote`.

## Log

- 2026-11-29 Fury: plan, mission 95, structure doc and build 1 code read.
  Branch from fresh `origin/main` (0763478). Mock written and sent to Bryce
  through the planning chat. C1a dispatched while waiting.
- 2026-11-29 Fury: C1a done (Stark, amended mid-run for per-person
  Recommit). Migration checked against an offline `prisma migrate diff`
  from main's schema: identical. Committed, host checked (ep-hidden-pine),
  applied to the dev branch with `prisma migrate deploy`. `npm ci` run in
  the worktree (node_modules was missing).
- 2026-11-29 Fury: C1b done. Accepted one boundary stretch: a second topic
  reader `loadWeeklyPlanSessionTopics()` in `weeklyPlanRead.ts`, so that
  file stays the only reader of the topic tables. Re-ran tsc, eslint and
  `npm test` (2485 pass). Committed. Planning chat published the mock as an
  Artifact for Bryce; UI (C2) waits on his yes.
- 2026-11-29 Vision pass 1 (data layer only): PASS, full Gauntlet re-run
  green (2485). NOTEs to take into C2: (a) a Together save sends both boxes,
  so two people typing in different boxes can overwrite each other's
  field: C2 sends only the box that changed (the action accepts `review`
  or `plan` or both); (b) `lastWeek` should trim before deciding a plan is
  empty (session reader line 117); (c) decide whether `/history/<this
  Monday>` is allowed (Fury: no, History is past weeks only, use
  `mondayOf(today)` as the upper bound); (d) `saveWeeklyPlanStep` accepts an
  archived topic (harmless, tighten in C2); (e) someone newly added to a
  Together topic reads its older Together notes (as specified; tell Bryce).
  STRUCTURE.md edit noted as Fury's, Bryce approved.
