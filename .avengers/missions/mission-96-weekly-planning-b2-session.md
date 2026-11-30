# Mission 96: Weekly Planning build 2, the session

**Project:** family-hub (Marshee)
**Status:** DELIVERED (merge pending at time of writing; see Delivery)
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

- 2026-11-29 (relayed by the planning chat, Bryce's words): "Yes, I approve
  the updated mock. I'm okay keeping the small With Emily on the shared
  topics. And yeah, I'm okay with Sunday opening on next week. And yeah,
  work and money showing as small headings. I'm okay with that". The
  approved mock is version 2 of https://claude.ai/artifact/VvcA6ncoEb45E96azg93gu
  (first draft: side-session notes `mocks/weekly-planning-build2.html`).
  Settled: six tappable area sections above the step (fill as topics are
  recommitted, green with a tick when all are, current one highlighted;
  tapping opens that area's first topic not yet recommitted); Next goes in
  order and skips topics already recommitted; a "With Emily" tag on a
  Together topic, nothing on your own; no privacy sentences; one main page
  layout; Sunday opens on Next week; Work and Money as small headings in the
  plan and History; wording as drawn.
- 2026-11-29 (relayed by the planning chat): iPad landscape main page,
  Bryce picked "Same width as the step (Recommended)": the week switch, the
  card and the History/Edit topics buttons sit at the step column's width,
  left-aligned (added to F1). The repeated "Goals & Habits" name: Bryce answered "Yes" to "add the
  area in brackets only when two topic names match, like 'Goals & Habits
  (Health)'": in "Continue at" and the Finish list, only when the name
  repeats among the viewer's topics.
- 2026-11-29 (Bryce, through the planning chat): "Let's take out the things
  like separate, your notes are private ... screams AI." The privacy
  sentences are gone.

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
- The approved History shows "20 of 22 recommitted", so `WeeklyPlanSession`
  gets a nullable `topicCount` (how many topics were yours that week),
  written by the step and Finish saves. A week with no count shows
  "N recommitted".
- The mock's "(Your tick only. Emily ticks her own.)" is written without a
  pronoun: "(Your tick only. Emily ticks separately.)", built from the
  names, so it works for any person.
- The mock's save error names Finish; the words name whichever button was
  tapped ("tap Next again"), and a save from leaving a box says "try again".
- A viewer on no topics gets "No topics are yours yet." with the Edit topics
  button (not drawn; tell Bryce).
- History is past weeks only (`parseHistoryWeek` stops before this Monday).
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

### C2a — data tweaks and every session word

**Objective:** the data changes the approved mock and Vision's notes need,
and every word the four screens show, before the screens are built.

**Boundaries:** May touch:
- `prisma/schema.prisma` (edit: one field on `WeeklyPlanSession`)
- `prisma/migrations/20261129300000_weekly_plan_session_count/migration.sql` (new)
- `src/lib/weeklyPlanWeek.ts`, `src/lib/weeklyPlanWeek.test.ts`
- `src/lib/weeklyPlanSessionRead.ts`, `src/lib/weeklyPlanWrites.ts`,
  `src/app/actions/weeklyPlan.ts`, `src/lib/weeklyPlanAccess.ts`,
  `src/lib/weeklyPlanAccess.test.ts`
- `src/lib/weeklyPlanVocabulary.ts`, `src/lib/weeklyPlanVocabulary.test.ts`
- `docs/structure/weekly-planning.md`

Must not touch: any page or component, any database.

**Spec.**
1. `WeeklyPlanSession.topicCount Int?` (doc comment: how many topics were
   the person's that week, written by step and Finish saves; null on old
   rows). Hand-written migration: one `ALTER TABLE ... ADD COLUMN`.
2. `saveWeeklyPlanNote(raw: { topicId, week, review?, plan? })`: only the
   boxes sent are written (at least one; each a string within the limit).
   `validateNoteText` becomes the partial check (missing means "not sent").
   `upsertWeeklyPlanNote` writes only the given fields (a new row gets ""
   for the other). Tests.
3. `lastWeek` in the session reader trims before deciding a plan is empty.
4. `parseHistoryWeek`: strictly before this week's Monday. Test updated.
5. `saveWeeklyPlanStep` refuses an archived topic.
6. `saveWeeklyPlanStep` and `finishWeeklyPlanWeek` write `topicCount` (the
   viewer's step count now, from the same reader the session uses).
   `loadWeeklyPlanHistory` returns `topicCount: number | null`.
7. Words, all in `weeklyPlanVocabulary.ts` (functions where a number or a
   name goes in). Exact text, from the approved mock:
   - Week switch: "This week", "Next week"; week title from
     `formatWeekTitle` ("Nov 30 to Dec 6").
   - Card: "Plan your week"; "{n} topics are yours this week." (one topic:
     "1 topic is yours this week."); "Start"; "{n} of {m} recommitted";
     "Continue at {title}"; finished: "This week's plan" or "Next week's
     plan" (by the switch), "Planned {Sun, Nov 29}. {n} of {m}
     recommitted." (`formatWeekdayShortDate`), "Go through it again"; none:
     "No topics are yours yet.". Buttons "History", "Edit topics" (exists).
   - Step: "{n} of {m} recommitted"; "{Area}: topic {i} of {k}. Tap any area
     to jump there."; area section labels (short): Spiritual, Health, Work,
     Growth, Fun, Relationships (financial shows "Work"; the step's heading
     and the plan's area heading stay "Work & Money"); "Jump to an area"
     (group label); "With {names}" (others on a Together topic, joined with
     "and"); "Last week's plan"; "No plan last week."; "Recommitted",
     "Not recommitted"; "Review: how last week went" with hint "What went
     well, what didn't"; "Plan to do better" with hint "My plan this week"
     (Separate) or "Our plan this week" (Together); "Recommit"; "I'm in for
     this week."; on a Together topic add "(Your tick only. {names}
     ticks separately.)" (plural "tick separately"); "Back", "Next",
     "Finish".
   - Save error: "Couldn't save your notes. Your words are still here.
     Check your connection and tap {Next|Back|Finish} again." and, for a
     save from leaving a box, "... Check your connection and try again.";
     a Recommit failure: "Couldn't save your tick. Check your connection
     and try again."
   - Finish: "Week planned"; "You recommitted to {n} of {m} topics.";
     "Not recommitted yet"; "Open"; "Every topic recommitted."; "See the
     week's plan".
   - Plan list: "No plan written."; area headings, then "Work" and "Money"
     sub-headings for financial topics by `group` (topics with no group
     under financial sit first, with no sub-heading).
   - History: "History"; "{n} of {m} recommitted" or, with no count, "{n}
     recommitted"; "Not finished. " prefix when the week has no finish;
     "Review: {text}", "Plan: {text}"; empty state "No past weeks yet."
     with "Weeks show here once you've planned one." (not drawn; tell Bryce).
   - Test: the short labels cover all six `WEEKLY_PLAN_AREA_ORDER` areas;
     plural and singular cases.
8. Structure doc: `topicCount`, partial saves (so two people in different
   boxes never overwrite each other), History past weeks only.

**Verification.** prisma validate and generate, tsc, `npx eslint .`,
`npm test`, the TZ=UTC line, the src/lib import check, `wc -l`, `git
status --short`. No database command.

**Evidence required.** Outputs; the migration SQL; test counts; line
counts.

**Done criteria.** All pass; boundary held.

### C2b — the session screen (steps and Finish)

**Objective:** `/weekly-planning/session` as approved: area sections, one
step per topic, Back/Next/Finish that never wait, saves on blur and on
moving, Finish screen.

**Boundaries:** May touch (new): `src/app/(app)/weekly-planning/session/page.tsx`,
`src/app/(app)/weekly-planning/session/loading.tsx`, and new components
named `src/components/WeeklyPlanSession*.tsx`. Read only: everything else.

**Spec.**
- Page: `force-dynamic`, `requireVerifiedUser()`, redirect "/" unless
  `canUseWeeklyPlanning`; `today = householdToday(new Date())!`; `week =
  parseSessionWeek(searchParams.week, today) ?? weekForChoice(today,
  defaultWeekChoice(today))`; optional `?topic=<id>` opens that step (else
  `resumeIndex`); `?again=1` opens step 1 (Go through it again). No topics:
  redirect to `/weekly-planning?week=`. `BackLink` "Weekly Planning" to
  `/weekly-planning?week=<key>`. `data-page-width="wide"` per STRUCTURE's
  iPad rule (the step column stays a readable width). Skeleton loading.
- One client component holds all steps in state (from
  `loadWeeklyPlanSession`). Moving is instant: Back = previous step; Next =
  the next step after this one not yet recommitted (none left: the Finish
  button shows in place of Next); tapping an area section opens that area's
  first topic not yet recommitted (all recommitted: its first topic).
  Every move fires, without awaiting, the save of any box changed since its
  last save, and `saveWeeklyPlanStep`.
- Header row: BackLink, then "{n} of {m} recommitted" on the right. Area
  sections: one per area that has the viewer's topics, in order, a 48px+
  tap target each, thicker fill bar, `--ok` with a tick and the label in
  `--ok` when complete, the current area highlighted (`accbg` style token);
  role group with the "Jump to an area" label; each button's accessible
  name says the area and "n of k recommitted". Line under it: "{Area}: topic
  i of k. Tap any area to jump there."
- The step renderer is a `switch (step.kind)` with a `never` default; case
  "notes" renders: area heading (small caps), title, the "With {names}" tag
  on a Together topic with others, Last week's plan box (plan text and the
  Recommitted / Not recommitted pill, or "No plan last week."), the two
  boxes only when `reviewPlan` (auto-growing textareas, rem text, the
  hints as placeholders), and the Recommit tick row (48px+, `--ok` fill when
  ticked, the hint line). Tick: optimistic, `setWeeklyPlanRecommitAction`,
  revert and warn on failure.
- Saves: a box saves on blur if its text changed since its last good save,
  sending only that box. A failed save keeps the text, marks the box
  unsaved, and the error shows in the sticky bottom bar above Back/Next
  (the warn token, `role="alert"`), worded for the button tapped or "try
  again" for a blur. It clears on the next good save. Each awaited action
  in try/catch (offline throws). No `useEffect` resync from props while
  typing.
- Finish: waits for pending saves (here, waiting is right), then
  `finishWeeklyPlanWeek`; on success the Finish view (same component): "Week
  planned", week title, a bar, "You recommitted to n of m topics.", "Not
  recommitted yet" list with "Open" (opens that step) or "Every topic
  recommitted.", primary "See the week's plan" linking to
  `/weekly-planning?week=<key>`. On failure stay and show the error.
- Sticky bottom bar clears the iOS home bar (safe area), works with the
  on-screen keyboard (a focused box scrolls into view above it).
- All words from `weeklyPlanVocabulary.ts`. 48px targets, Lucide outline
  icons only, rem text, colors by job (DESIGN.md).

**Verification.** tsc, `npx eslint .`, `npm test`, `npm run build` with
exit code, `wc -l`, `git status --short`.

**Evidence required.** Outputs; file list with line counts.

**Done criteria.** All pass; boundary held.

### C2c — main page card, plan list, History

**Objective:** the main page's week switch, card and This week's plan list,
and the two History pages, as approved.

**Boundaries:** May touch: `src/app/(app)/weekly-planning/page.tsx`,
`src/app/(app)/weekly-planning/loading.tsx`, `src/components/WeeklyPlanOverview.tsx`
(edit: drop its own "Edit topics" link, now on the page), new
`src/app/(app)/weekly-planning/history/page.tsx`, `history/loading.tsx`,
`history/[week]/page.tsx`, `history/[week]/loading.tsx`, and new components
`src/components/WeeklyPlanWeek*.tsx` and `src/components/WeeklyPlanHistory*.tsx`.
Must not touch C2b's files, shared components, `src/lib/`.

**Spec.**
- Main page (setup and the Who card stay as build 1 has them): `?week=`
  via `parseSessionWeek`, default by `defaultWeekChoice`. The switch is two
  links styled as the house segmented control ("This week" / "Next week",
  the current one marked `aria-current`), the week title under it. Card:
  not started (no session row and no notes or ticks): "Plan your week", the
  count line, Start (to `/weekly-planning/session?week=`). Started, not
  finished: a bar, "n of m recommitted", "Continue at {title}" (the resume
  step). Finished: "This week's plan" / "Next week's plan", "Planned {day}.
  n of m recommitted.", secondary "Go through it again" (to the session
  with `again=1`). No topics: "No topics are yours yet.". Then "History" and
  "Edit topics" buttons side by side. Then, when started: the plan list
  (areas in order with Work and Money sub-headings, each row a tick or
  circle, title, the plan text or "No plan written.", the row a link to the
  session at `?topic=`); when not started: the build 1 overview.
- History: `BackLink` "Weekly Planning"; rows from `loadWeeklyPlanHistory`
  (week title, the count line with "Not finished. " when unfinished, a
  chevron, 48px rows) linking to `/weekly-planning/history/<key>`; empty
  state from the vocabulary. Week page: `parseHistoryWeek` (bad or future
  week: `notFound()`), `BackLink` "History", the week title, areas with Work
  and Money sub-headings, each topic with tick or circle, "Review: ...",
  "Plan: ..." lines (only the ones with text), read only.
- Both: `force-dynamic`, the guard and redirect, `data-page-width="wide"`,
  skeleton loading. All words from the vocabulary. Plain text rendering
  (notes are user text: no HTML).

**Verification.** tsc, `npx eslint .`, `npm test`, `npm run build` with
exit code, `wc -l`, `git status --short`.

**Evidence required.** Outputs; file list with line counts.

**Done criteria.** All pass; boundary held.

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
- 2026-11-29 Fury: C2a done, committed, its migration applied to dev
  (host checked). C2b and C2c ran side by side on disjoint files. Neither
  builder could open the mock Artifact; they built from the mission text
  and the first mock file. No `--ok` token exists: ticks and complete areas
  use `accent` + `accent-fg` + a Lucide Check, the current area
  `accent-soft` (Fury's correction mid-run). C2c used `PageTabs` (DESIGN.md's
  one tab control) for the week switch. Not shown: a topic's own `hint`.
  Full Gauntlet re-run by Fury: tsc, eslint, npm test 2492, TZ=UTC 2482 + 10
  skipped, src/lib import check empty, build exit 0. STRUCTURE.md file-size
  record updated for weekly-planning.md.
- 2026-11-29 Vision pass 2: BLOCKED, one BLOCKER. Text is lost (a) when
  leaving by BackLink or the drawer with the keyboard up (no blur on
  unmount) and (b) a failed box on an earlier step is never retried by a
  later Next, so the error's own instruction fails. Fix: flush every
  changed box on every move, on unmount, and on `visibilitychange` hidden
  and `pagehide`. NOTEs: clear the old note error when Finish succeeds;
  words typed while Finish waits; a session open past Sunday midnight can
  no longer save (tell Bryce); History count can read "21 of 20" after
  topics change mid-week (cosmetic); opening the session marks the week
  started (as designed, tell Bryce). Gauntlet and migrations confirmed;
  boundaries clean. Waiting on Captain and Strange to batch fixes.
- 2026-11-29 Captain pass 1: BLOCKED, four BLOCKERs, all words layer:
  (1) the session's BackLink types "Weekly Planning"; (2)
  `WEEKLY_PLAN_AREA_SHORT_LABELS` retypes five area names that
  `lifeAreaInfo().short` already has (only financial "Work" differs); (3)
  `WeeklyPlanWeekGroups.tsx` types the group values "Work"/"Money" and
  holds the untested grouping rule; (4) "Next"/"Back"/"Finish" typed in the
  component and passed into the save error. Amendment text confirmed as
  proposed. NOTEs Fury takes into the fix batch: split the session words
  into `weeklyPlanSessionVocabulary.ts`; use `WeeklyPlanWeekChoice` instead
  of hand-typed "this" | "next"; move the "started" decision into the
  reader. Left: the kind reachability record (builds 6 and 7), `mondayOf`
  placement, two retry helpers.
- 2026-11-29 Strange pass 1: BLOCKED, two BLOCKERs: (1) the same failed
  save then Next not retried (Vision's (b)); (2) three hand-made fraction
  bars where DESIGN.md says `ProgressBar` is the only way. NOTEs taken into
  F1: header inside the step column at 1180; Finish scrolls to the top; a
  ticked Recommit row looks like the primary button (use accent-soft row,
  accent box); "With Emily" as the mock's pill; "Open {title}" names; sr-only
  recommitted words in the plan list; no "No plan written." on a topic with
  its boxes off; an empty past week gets a line. Left for Bryce: the main
  page stretching full width at 1180 (layout); "Goals & Habits" twice
  (wording); the switch scrolling away under the Who card. Left on dev
  (Bryce's account): week 2026-11-30 finished session, notes starting "ZZZ
  Strange" on Spiritual Goals & Habits, Marriage improvement (Together) and
  Networking, four ticks; week 2026-11-23 a session row only.

### F1 — gate fix batch (Vision pass 2, Captain pass 1, Strange pass 1)

**Objective:** close every blocker from the three gates and the notes
listed below, in one pass.

**Boundaries:** May touch: `src/lib/weeklyPlanVocabulary.ts`,
`src/lib/weeklyPlanVocabulary.test.ts`, new
`src/lib/weeklyPlanSessionVocabulary.ts`, new
`src/lib/weeklyPlanSessionVocabulary.test.ts`,
`src/lib/weeklyPlanSessionRead.ts`, `docs/structure/weekly-planning.md`,
`src/components/ProgressBar.tsx` (one optional prop only), every
`src/components/WeeklyPlan*.tsx`, every file under
`src/app/(app)/weekly-planning/`. Must not touch: schema, migrations,
actions, writes, access, week module, other shared components, any
database.

**Spec.**
1. Saves never drop text (Vision BLOCKER, Strange BLOCKER 1). In
   `WeeklyPlanSession.tsx` one `flushAll(button)` sends every box whose
   text differs from its last good save, on every step (unsaved ones
   included). Call it on every move (in place of saving only the current
   step), on unmount (effect cleanup, fire and forget), and on
   `visibilitychange` to hidden and on `pagehide` (one effect, listeners
   removed in cleanup). Clear the note error when Finish starts. Finish
   flushes again after its wait, so words typed while it waited are sent.
   When the view turns to Finish, scroll to the top.
2. Words in one place (Captain BLOCKERs 1 to 4 and NOTEs). Move the
   session words and functions (everything C2a added) to
   `src/lib/weeklyPlanSessionVocabulary.ts` with its own test file, moving
   the C2a tests with them. Then: the session BackLink uses
   `WEEKLY_PLAN_WORDS.pageTitle`; `weeklyPlanAreaShortLabel(area)` returns
   `lifeAreaInfo(area).short` except a one-entry override for financial
   ("Work"), the record is dropped, the test checks every area is non-empty
   and financial is "Work"; `WEEKLY_PLAN_TOPIC_GROUPS = ["Work", "Money"]
   as const` and its type in `weeklyPlanVocabulary.ts`, used by the template
   type; the grouping function (ungrouped financial first, then Work, then
   Money, empty runs dropped, other areas one run) moves into the session
   vocabulary, pure and tested, and `WeeklyPlanWeekGroups.tsx` keeps only
   the mark and sub-heading; `weeklyPlanNoteSaveError(button: "next" |
   "back" | "finish" | null)` builds from the three button words (same
   strings, tests updated); every hand-typed `"this" | "next"` uses
   `WeeklyPlanWeekChoice` from `weeklyPlanWeek.ts`; the "started" decision
   moves from the page into `loadWeeklyPlanSession` as a returned boolean
   (a session row, any tick, or a note with text), and the page uses it.
   The structure doc's Words section names both vocabulary files and the
   topic groups.
3. `ProgressBar` for every fraction (Strange BLOCKER 2): add an optional
   `size?: "thin" | "thick"` (thin is today's `h-2`; thick `h-3`, for the
   area sections Bryce asked to be thicker). The week card and the Finish
   view use `ProgressBar` with the "n of m recommitted" label; each area
   button wraps a thick `ProgressBar` in `aria-hidden` (the button's name
   already says the count). No hand-made bars left (grep
   `style={{ width` in WeeklyPlan components: none).
4. Strange's notes: the session header row (BackLink and the count) sits
   inside the step column; a ticked Recommit row is `accent-soft` with the
   filled accent box (not a solid accent row); "With {names}" is a small
   pill (accent-soft background, accent text) as the mock drew; Finish's
   Open buttons are named "Open {title}" (a vocabulary function); the plan
   list row carries sr-only "Recommitted" / "Not recommitted"; a topic with
   its boxes off shows no "No plan written." line; a past week with no notes
   shows "Nothing was written this week." (new word, session vocabulary).

**Verification.** tsc, `npx eslint .`, `npm test` (count), the TZ=UTC
line, `npm run build` with exit code, the src/lib import check, `wc -l` on
touched files (vocabulary files well under 350), the grep in point 3,
`git status --short`.

**Evidence required.** Outputs; line counts; for point 1, the code of
`flushAll` and where it is called.

**Done criteria.** All pass; boundary held.
- 2026-11-29 Fury: F1 done (plus Bryce's iPad width, sent mid-run). Re-ran
  tsc, eslint, npm test (2498), build exit 0. STRUCTURE.md size record:
  weekly-planning.md 125. Committed; re-gating all three.
- 2026-11-29 Captain pass 2: PASS. All four blockers and Fury's three
  NOTEs closed; ProgressBar's default unchanged for its 11 other callers;
  size record correct. NOTEs: ProgressBar header still says "thin"; a
  proposed DESIGN.md line for `size="thick"` (needs Bryce); session
  component at 282 (move save logic to a hook if it grows); the main page's
  "Plans & Goals" BackLink label is typed (from mission 95).
- 2026-11-29 Vision pass 3: PASS. BLOCKER closed on both routes; no
  double sends, no unmount race with Finish, no leaks, moved words
  identical, ProgressBar default unchanged. NOTEs: Finish bar is thin
  (was h-3 hand-made); the card's bar label and visible line repeat for a
  screen reader; `pagehide` sends may be cancelled on a real tab close
  (the hidden flush fires first on iPhone).
- 2026-11-29 Strange pass 2: PASS. Both blockers closed (failed save then
  Next saves and clears; leaving by BackLink without a blur still saved,
  confirmed after reload); every F1 note done; ProgressBar elsewhere
  unchanged. NOTEs: the Who card is `max-w-xl` above the `max-w-2xl` block
  (taken in F2); the session column is centred while the main page block is
  left-aligned (Bryce's call covered the main page only); the empty thick
  track is faint on the highlighted area in light mode; the Topic sheet
  still says "Separate: each person's notes are private." (build 1; ask
  Bryce). Left on dev: week 2026-11-23 notes "ZZZ Strange p2 offline
  review" and "ZZZ Strange p2 leave plan", one tick; week 2026-11-30
  finished again.

### F2 — Bryce's repeated-name rule and two tidies

**Objective:** add the area in brackets when a topic name repeats, and two
one-line tidies.

**Boundaries:** May touch: `src/lib/weeklyPlanSessionVocabulary.ts`,
`src/lib/weeklyPlanSessionVocabulary.test.ts`,
`src/components/WeeklyPlanWeekCard.tsx`,
`src/components/WeeklyPlanSessionFinish.tsx`,
`src/components/WeeklyPlanSession.tsx`,
`src/components/WeeklyPlanWhoStep.tsx`, `src/components/ProgressBar.tsx`
(comment only), `src/app/(app)/weekly-planning/page.tsx`. Nothing else.

**Spec.**
1. A pure `weeklyPlanTopicNames(topics: { id; title; area }[]): Record<id,
   string>` in the session vocabulary: the title, or "{title}
   ({area short label})" when another of the given topics has the same
   title (compare trimmed, case-insensitive). Tested: unique names
   unchanged; the two "Goals & Habits" become "Goals & Habits (Spiritual)"
   and "Goals & Habits (Health)"; financial uses "Work".
2. Use it, over the viewer's own steps, in "Continue at {name}" on the
   card and in the Finish list rows and their "Open {name}" labels. The
   step title and the plan list stay plain (the area is already shown).
3. `WeeklyPlanWhoStep.tsx`: `max-w-xl` to `max-w-2xl`, so the main page's
   top block is one width (Bryce's "same width").
4. `ProgressBar.tsx` header comment: "A thin" to "A" with the sizes named.

**Verification.** tsc, `npx eslint .`, `npm test`, `npm run build` with
exit code, `git status --short`.

**Evidence required.** Outputs; the function and where it is used.

**Done criteria.** All pass; boundary held.
- 2026-11-29 Fury: F2 done (Bryce's repeated-name rule, Who card width,
  ProgressBar comment). 60 lines; Fury read the diff and re-ran the full
  Gauntlet (2499 tests, TZ=UTC 2489 + 10 skipped, build exit 0). Not
  re-gated: every gate had passed, and F2 is one tested pure function and
  two class or comment edits, recorded here so it is not mistaken for a
  gated change.

## Delivery

- Gates: Vision PASS (pass 3; pass 1 was the data layer alone), Captain
  PASS (pass 2), Strange PASS (pass 2). Every blocker closed, none argued
  away.
- Migrations `20261129200000_weekly_plan_notes` and
  `20261129300000_weekly_plan_session_count` are on the Neon dev branch;
  production gets them from the Vercel build hook on merge.
- STRUCTURE.md: the eligibility-check amendment (Bryce approved) and the
  file-size record.
- Phone test for Bryce added to `.avengers/status.md` (Emily's login, the
  real keyboard and a real tab close were not checked by a gate).
- Dev data left by the gates (Bryce's account): weeks 2026-11-23 and
  2026-11-30, notes starting "ZZZ Strange", a few ticks, finished session
  rows. Harmless on dev; the next Neon branch reset clears it.

## Deliberate leftovers

- For Bryce: the Topic sheet still says "Separate: each person's notes are
  private." (build 1); the session column is centred while the main page
  block is left-aligned; a proposed DESIGN.md line for `ProgressBar
  size="thick"`.
- Someone added later to a Together topic reads its older Together notes;
  a session open past Sunday midnight cannot save until reopened; opening
  the session marks the week started; History can read "21 of 20" after
  topics change mid-week; the card's bar label and visible count repeat
  for a screen reader; `pagehide` saves may be cancelled on a real tab
  close.
- Structure: `WeeklyPlanSession.tsx` at 284 lines (move the save logic to a
  hook if build 3 grows it); the kind reachability record arrives with
  builds 6 and 7; `mondayOf` moves beside `startOfWeek` if a second feature
  needs Monday weeks; two retry helpers (a third goes to `prismaErrors.ts`);
  the main page's "Plans & Goals" BackLink label is typed (mission 95).
- A topic's own `hint` is not shown on the step.
