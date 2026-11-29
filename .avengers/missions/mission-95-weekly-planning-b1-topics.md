# Mission 95: Weekly Planning build 1, topics

**Project:** family-hub (Marshee)
**Status:** DELIVERED (merge pending at time of writing; see Delivery)
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/weekly-planning-b1-topics`
**Plan:** `.avengers/plans/weekly-planning-v1.md` ("The builds", item 1)

## Brief

- **Goal:** the first slice of Weekly Planning. Topics become data: two new
  tables, a preloaded suggested list in Bryce's order and wording, a side
  menu row under Plans & Goals for adults on Bryce's copy only, a
  `/weekly-planning` page that sets up from the suggested list and asks who
  is on the one-person topics, and a `/weekly-planning/topics` page to add,
  edit, reorder, archive and restore topics.
- **Done means:** on the dev database, an adult on the owner copy sees the
  "Weekly Planning" row, taps "Set up with the suggested list", gets the 37
  topics grouped by area in the plan's order, assigns the 10 one-person
  topics, and on Topics can add, edit (title, life area, who,
  Together/Separate, review and plan boxes), reorder within an area,
  archive and restore. Kids, the Tablet and a non-owner copy see no row and
  every action refuses them. Gauntlet green, PR merged, production deploy
  checked, `git log origin/main..HEAD` empty, phone test in
  `.avengers/status.md`, build 2 handoff offered.
- **Out of scope:** the session (steps, boxes, Recommit, history, This
  week's plan), notes, goal and habit links, quick add, spouse feedback,
  meal planning step, the `weeklyPlanWeek.ts` week rules. Builds 2 to 7.
  No Assistant API exposure.

## Bryce's calls this mission

- 2026-11-29: mock approved as drawn (setup with "Set up with the suggested
  list" plus "Start with an empty list", the "Who's on these?" step, Topics
  grouped by area with grip, Together/Separate pill and "Nobody yet",
  Archived section with Restore, edit sheet: Topic, Life area, Who, Notes
  Together|Separate with the "Separate: each person's notes are private."
  hint, "Review and plan boxes" switch, Archive and Save). Mock file:
  side-session-notes `mocks/weekly-planning-build1.html`.
- 2026-11-29: archive by swipe left on a row AND an Archive button in the
  sheet.

## Fury's calls (inside Bryce's decisions)

- Topics are household-wide: every adult sees and manages every topic on
  Topics. "Who" decides who gets the topic in a session (build 2).
- "Both" topics from the template go to every active adult
  (`loadHouseholdAdults`) at setup time. One-person topics start with nobody.
- Setup is idempotent: it refuses when any topic row exists (archived
  included), and each template row carries a unique `templateKey`.
- Area order for Weekly Planning is Bryce's agenda order, not `LIFE_AREAS`
  order: spiritual, health, financial (Work & Money), growth, fun,
  relationships. It lives in `weeklyPlanVocabulary.ts`.
- "Start with an empty list" creates nothing and opens Topics; the setup
  card shows again on `/weekly-planning` until a topic exists.
- The "Who's on these?" card shows on `/weekly-planning` whenever an active
  topic has nobody on it. Chip taps save at once (optimistic). Done hides it
  for this visit.
- Restore and an area change put the topic at the end of its area.
- The nav flag is a general `adultsOnly` on `NavItem`; the layout computes
  one boolean, `canUseWeeklyPlanning(user, isOwnerCopy())`, and threads it
  to `NavList` as `showAdultsOnly`. Today Weekly Planning is the only
  flagged row, so "adults only" also means "owner copy only" until build 8
  opens it to relatives. Recorded in docs/structure/weekly-planning.md.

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

- Banner: done (brief in the session; facts used below).
- Stark: C1, C2, C3.
- Vision: always.
- Strange: new screens a human sees.
- Captain: new modules, a migration, new routes, about 1000 lines.

## Contracts

### C1 — tables, vocabulary, rules, writes, reads, actions

**Objective:** the data layer and Server Actions for Weekly Planning topics.

**Boundaries:** May touch (new unless noted):
- `prisma/schema.prisma` (edit: two models plus back-relations on `User`)
- `prisma/migrations/20261129100000_weekly_plan_topics/migration.sql` (new)
- `src/lib/weeklyPlanVocabulary.ts` (new)
- `src/lib/weeklyPlanAccess.ts`, `src/lib/weeklyPlanAccess.test.ts` (new)
- `src/lib/weeklyPlanVocabulary.test.ts` (new)
- `src/lib/weeklyPlanWrites.ts`, `src/lib/weeklyPlanRead.ts` (new)
- `src/app/actions/weeklyPlan.ts` (new)

Must not touch: everything else, including `src/lib/constants.ts`,
`src/lib/goalVocabulary.ts`, `package.json`, any database.

**Spec.**
- `WeeklyPlanTopic`: `id String @id @default(cuid())`, `title String`,
  `area String` (a `LifeArea` key), `group String?` ("Work" | "Money"),
  `hint String?`, `sharing String @default("each")` ("together" | "each",
  the `Habit.sharing` words), `kind String @default("notes")`,
  `reviewPlan Boolean @default(true)`, `sortOrder Int @default(0)`,
  `archivedAt DateTime?`, `templateKey String? @unique`,
  `createdById String?` (User, `onDelete: SetNull`, named relation),
  `createdAt`, `updatedAt`, `people WeeklyPlanTopicPerson[]`,
  `@@index([area, sortOrder])`, `@@index([archivedAt])`. Doc comments in the
  house style.
- `WeeklyPlanTopicPerson`: `id`, `topicId` (cascade), `userId` (cascade),
  `createdAt`, `@@unique([topicId, userId])`, `@@index([userId])` (the
  `TaskPerson` pattern).
- Migration SQL written by hand to match exactly what Prisma would generate
  (CREATE TABLE, CREATE INDEX, ADD CONSTRAINT FOREIGN KEY only). Do not run
  any prisma command that touches a database.
- `weeklyPlanVocabulary.ts` (pure, no db): `WEEKLY_PLAN_AREA_ORDER`
  (spiritual, health, financial, growth, fun, relationships),
  `WEEKLY_PLAN_SHARINGS` and labels `{ together: "Together", each:
  "Separate" }` plus the hint "Separate: each person's notes are private."
  and a Together hint "Together: one set of notes you both see and edit.",
  `WEEKLY_PLAN_TOPIC_KINDS = ["notes"]`, `WEEKLY_PLAN_TITLE_MAX = 60`,
  narrowers `toWeeklyPlanSharing`, and `WEEKLY_PLAN_TEMPLATE`: one entry per
  topic in the plan's table, in Bryce's order and exact wording, each
  `{ key, title, area, group?, sharing, who: "everyone" | "one" }`. Keys are
  unique kebab strings (the two "Goals & Habits" get `spiritual-goals-habits`
  and `health-goals-habits`). Separate = "each", Together = "together",
  one-person topics are "each" with who "one". 37 entries; 10 with who
  "one". Area labels come from `lifeAreaInfo()`, never typed here. All page
  wording for build 1 lives here too (the strings in "Bryce's calls" above,
  button labels, "Nobody yet", "Who's on these?", the setup line "37 topics
  in 6 areas. You can change any of them after." computed from the template,
  the intro "Each week, go topic by topic: how last week went, your plan,
  and recommit.").
- `weeklyPlanAccess.ts` (pure): `canUseWeeklyPlanning(viewer: { role,
  isDevice }, ownerCopy: boolean)` = ownerCopy and not a device and role in
  `MANAGER_ROLES`. `isTopicPerson(viewerId, personIds)`.
  `validateTopicInput(raw, adultIds)` returns `{ value } | { error }`:
  trimmed title 1..60, area via `toLifeArea`, sharing via the narrower,
  `reviewPlan` boolean, `personIds` deduped and every one in `adultIds`
  (else error). Tests: owner copy adult yes; kid, device, non-owner copy no;
  validation cases. Vocabulary test: 37 entries, keys unique, 10 "one",
  every area a `LifeArea`, template grouped in `WEEKLY_PLAN_AREA_ORDER`
  order.
- `weeklyPlanWrites.ts` (`server-only`, no auth, no `revalidatePath`):
  `setupWeeklyPlanFromTemplate({ createdById, adultIds })` refuses with an
  error if any topic exists, else creates every template row in one
  transaction (`sortOrder` = index within its area, "everyone" rows get all
  `adultIds`); `createWeeklyPlanTopic`, `updateWeeklyPlanTopic` (area change
  moves it to the end of the new area; people replaced as a set),
  `setWeeklyPlanTopicPeople`, `reorderWeeklyPlanTopics(area, ids)` (ids must
  equal the set of active topics in that area, else error),
  `archiveWeeklyPlanTopic`, `restoreWeeklyPlanTopic` (end of its area).
- `weeklyPlanRead.ts` (`server-only`): `loadWeeklyPlanTopics()` returns
  `{ hasAny, areas: { area, label, topics }[] (WEEKLY_PLAN_AREA_ORDER, empty
  areas left out), archived: topic[] }`, each topic `{ id, title, area,
  group, sharing, reviewPlan, people: { id, displayName }[] }`, plain data
  only (no `Date` crosses to the browser).
- `src/app/actions/weeklyPlan.ts` (`"use server"`, no exported types): one (new)
  action per write. Each: `getVerifiedUser()` (null: the house
  not-signed-in error), then `canUseWeeklyPlanning(user, isOwnerCopy())`
  else a refusal, adult ids from `loadHouseholdAdults()`, then the write,
  then `revalidatePath("/weekly-planning", "layout")`. Return `{ error?:
  string }` like `goals.ts`.

**Verification.** `npx prisma validate`, `npx prisma generate`,
`npx tsc --noEmit`, `npx eslint` on touched files, `npm test` (new tests
counted), the direct TZ=UTC line, `grep -rn "@/app" src/lib/` empty,
`wc -l` on touched files.

**Evidence required.** Command outputs; the full migration SQL; test
counts before and after; line counts.

**Done criteria.** All verification passes; the migration is additive only;
no file outside the boundary changed (`git status`).

### C2 — the menu row

**Objective:** a "Weekly Planning" row under Plans & Goals, shown only when
`canUseWeeklyPlanning` is true, never offered as a start page.

**Boundaries:** May touch: `src/lib/nav.ts`, `src/lib/startPage.ts`,
`src/lib/startPage.test.ts` (if present, else new),
`src/components/NavList.tsx`, `src/components/NavDrawer.tsx`,
`src/components/PinnedNav.tsx`, `src/components/HamburgerButton.tsx` (added after Stark found the phone drawer renders through it), `src/components/AppChrome.tsx`,
`src/app/(app)/layout.tsx`. Must not touch C1's or C3's files.

**Spec.** `NavItem` gains `adultsOnly?: boolean`. New item right after
Plans & Goals: `{ href: "/weekly-planning", label: "Weekly Planning",
icon: ClipboardCheck, adultsOnly: true }`. `NavList` takes
`showAdultsOnly: boolean` and skips flagged rows when false. The layout
computes `canUseWeeklyPlanning(user, isOwnerCopy())` (false with no user)
and threads it through `AppChrome` to both `NavDrawer` and `PinnedNav`.
`START_PAGE_OPTIONS` skips `adultsOnly` rows. A test proves
`/weekly-planning` is not in `START_PAGE_OPTIONS` and `toStartPage`
returns "/" for it.

**Verification.** tsc, eslint on touched files, `npm test`, `wc -l`.

**Evidence required.** Outputs and the diff summary.

**Done criteria.** Verification passes; no other files changed.

### C3 — the two pages

**Objective:** `/weekly-planning` (setup, who step, read-only topic list)
and `/weekly-planning/topics` (manage), as in the approved mock.

**Boundaries:** May touch (new): `src/app/(app)/weekly-planning/page.tsx`,
`loading.tsx`, `src/app/(app)/weekly-planning/topics/page.tsx`,
`loading.tsx`, and new components in `src/components/` named
`WeeklyPlan*.tsx`. Must not touch C1's or C2's files (read only), or any
shared component.

**Spec.** Pages: `export const dynamic = "force-dynamic"`,
`requireVerifiedUser()`, redirect to "/" unless `canUseWeeklyPlanning(user,
isOwnerCopy())`, `data-page-width="wide"` per the iPad rule in STRUCTURE.md,
`BackLink` (Plans & Goals from the main page to `/plans`, Weekly Planning
from Topics), skeleton `loading.tsx` shaped like the content. Main page: no
topics: the setup card (title, intro, primary "Set up with the suggested
list", the count line, secondary "Start with an empty list" linking to
Topics). Topics exist: "Who's on these?" card when any active topic has
nobody (rows with adult chips, chip tap saves through
`setWeeklyPlanTopicPeople`, optimistic, Done hides it), then the topics
grouped by area (read only, "Nobody yet" pill where empty) and an "Edit
topics" link to Topics. Topics page: header with "Add", one `SortableList`
per area (grip, title, who under it, Together/Separate pill or "Nobody
yet"), tap opens the edit sheet, `SwipeActions` with Archive, a hint line,
an "Archived (n)" section with Restore. Sheet: house sheet shell (bottom
sheet on phones, dialog on wide screens, as `RewardSheet` does), fields
Topic, Life area (pick the way `GoalForm` picks an area), Who (adult chips,
the existing `chipClass`), Notes (`Segmented` Together|Separate with the
matching hint), the "Review and plan boxes" `ToggleSwitch`, Archive (edit
mode only) and Save; create mode defaults Who to the viewer and Notes to
Separate. All wording from `weeklyPlanVocabulary.ts`. Optimistic updates;
an error shows inline in `--warn` and names a next step. 48px rows and
buttons, Lucide outline icons, rem text only.

**Verification.** tsc, eslint, `npm test`, `npm run build`, `wc -l`.

**Evidence required.** Outputs, a list of files with line counts.

**Done criteria.** Verification passes; files within boundary.

## Log

- 2026-11-29 Fury: plan read, Banner brief taken, mock approved by Bryce,
  branch renamed to `claude/weekly-planning-b1-topics`. Contracts written.

### C3-F1 — mock wording fixes

**Objective:** use the approved mock's exact words where C3 had stand-ins.

**Boundaries:** may touch `src/lib/weeklyPlanVocabulary.ts`, `src/lib/weeklyPlanVocabulary.test.ts`, and C3's files. Nothing else.

**Spec.** Add sheet headings "Edit topic" / "New topic" and a "Close" label; add the × close button as `RewardSheet` has it; the Topics hint is the mock's line "Tap a topic to edit. Drag to reorder inside its area. Swipe left to archive." The Who card keeps listing every unassigned topic (the mock's "and 8 more" was a drawing shortcut, Fury's call).

**Verification.** tsc, eslint on touched files, `npm test`, `npm run build` with exit code.

**Evidence required.** Outputs, `git status --short`.

**Done criteria.** Verification passes; boundary held.

- 2026-11-29 Fury: C1 committed (6c? see git log), migration applied to dev branch with `prisma migrate deploy` after host check (ep-hidden-pine). C2 blocked once on a missing boundary file (HamburgerButton.tsx, my miss), unblocked, committed. C3 done with four wording stand-ins; C3-F1 dispatched.
- 2026-11-29 Captain pass 1: BLOCKED. B1: `setWeeklyPlanPeople` re-checks adult ids inline (second definition); fix with one pure `validateTopicPeople` in weeklyPlanAccess.ts used by both, tested. B2: `isTopicPerson` exported with no caller and no dormant comment. Ruled `validateTopicInput` is a distinct rule, not a third `validatedPeople` copy. NOTEs: already-on-topic exception for a deactivated adult (take it in the fix); dormant wording for `WEEKLY_PLAN_TOPIC_KINDS`; companion sentence on where error words live; add `weekly-planning.md 63 (new)` to the file-size record; proposed STRUCTURE amendment on feature eligibility checks (needs Bryce).
- 2026-11-29 Vision pass 1: PASS at 10908e7, full Gauntlet re-run green, migration matches an offline schema diff. NOTEs taken into the fix batch: catch P2002 on a double setup and return SETUP_ALREADY_DONE; check `id` is a string in the actions. Left: Work and Money share one drag list (group not shown in build 1, build 2 decides); sheet Save waits for the server (Strange to rule).
- 2026-11-29 Strange pass 1: BLOCKED. B1 Together/Separate pill `text-muted` on `bg-surface-2` is 4.33:1 light (use `text-muted-strong`). B2 swipe Archive is red but undoable (tone neutral). B3 no empty state on Topics. B4 an action that can't reach the server crashes the page (no catch). NOTEs: Topics/Add header should be one row as in the mock; Restore aria-label lacks the title; Who card one column on iPad; setup pending label; dnd ids read by screen readers (shared SortableList, follow-up); ClipboardCheck next to ClipboardList. Strange wrote to dev through the UI: setup ran, a test topic "ZZZ Strange gate test" sits archived on dev. Kid and Tablet not checked (no session): Bryce's phone test.
- 2026-11-29 Bryce: empty state "No topics yet" / "Tap Add to make your first one."; offline line "Couldn't reach Marshee. Check your connection and try again."

### F2 — gate fix batch

**Objective:** clear Captain's and Strange's blockers and Vision's cheap notes in one pass.

**Boundaries:** may touch `src/lib/weeklyPlanAccess.ts`, `src/lib/weeklyPlanAccess.test.ts`, `src/lib/weeklyPlanVocabulary.ts`, `src/lib/weeklyPlanVocabulary.test.ts`, `src/lib/weeklyPlanWrites.ts`, `src/app/actions/weeklyPlan.ts`, `src/app/(app)/weekly-planning/topics/page.tsx`, `src/app/(app)/weekly-planning/page.tsx`, `src/components/WeeklyPlan*.tsx`. Must not touch any shared component, nav files, schema, docs.

**Spec.**
1. One pure `validateTopicPeople(raw, adultIds, alreadyOnTopicIds = [])` in weeklyPlanAccess.ts (array of strings, dedupe in order, each id an adult OR already on the topic); `validateTopicInput` and `setWeeklyPlanPeople` both use it; the already-on ids are read fresh on the server for edits (never from the browser). Tests.
2. `isTopicPerson`: comment it as dormant until build 2 (who sees a topic's notes) or delete it. `WEEKLY_PLAN_TOPIC_KINDS`: dormant comment naming builds 6 and 7.
3. `setupWeeklyPlanFromTemplate` catches Prisma P2002 and returns the setup-already-done refusal. Actions check `typeof id === "string"` (and area via `toLifeArea`) before writing.
4. Pills: `text-muted` to `text-muted-strong` for Together/Separate in Overview and Topics.
5. Swipe Archive `tone: "neutral"`.
6. Topics with no active topics: `EmptyState` with title "No topics yet" and hint "Tap Add to make your first one." (words in the vocabulary; pick the emoji prop the house uses or the nearest), and hide the topics hint; Archived section still shows.
7. Every awaited action call in the WeeklyPlan components wrapped in try/catch; on catch show "Couldn't reach Marshee. Check your connection and try again." (vocabulary) in the existing warn alert; optimistic ones revert.
8. "Topics" h1 and Add on one row as in the mock.
9. Restore button `aria-label` "Restore {title}" built from a vocabulary function.

**Verification.** tsc, `npx eslint .`, `npm test` (count up), the TZ=UTC line, `npm run build` with exit code, `grep -rn "@/app" src/lib/`, `wc -l`.

**Evidence required.** Outputs, `git status --short`.

**Done criteria.** All pass; boundary held.
- 2026-11-29 Captain pass 2: BLOCKED on one item, `loadWeeklyPlanTopicPersonIds` was a reader in the writer module. Fury moved it unchanged to `weeklyPlanRead.ts` (F3 part 1); tsc and eslint clean.
- 2026-11-29 Vision pass 2: PASS at 65297e2 (2460 tests; +5 settled).
- 2026-11-29 Strange pass 2: four pass-1 blockers closed; one new BLOCKER: the offline line from chip taps and archive/reorder can render off screen. Fix: `UndoBar tone="warn"`.

### F3 — last gate fixes

**Objective:** close Captain pass 2 and Strange pass 2.

**Boundaries:** may touch `src/lib/weeklyPlanRead.ts`, `src/lib/weeklyPlanWrites.ts`, `src/app/actions/weeklyPlan.ts` (part 1, done by Fury), `src/components/WeeklyPlanTopics.tsx`, `src/components/WeeklyPlanWhoStep.tsx` (part 2).

**Spec.** Part 1: move `loadWeeklyPlanTopicPersonIds` to the reader. Part 2: in Topics and the Who step, show failures in `UndoBar` with `tone="warn"` (fresh `key` per failure, `onClose` clears it) instead of the inline `<p role="alert">`; the sheet and setup keep their inline alerts.

**Verification.** tsc, `npx eslint .`, `npm test`, `npm run build` with exit code.

**Evidence required.** Outputs, `git status --short`.

**Done criteria.** All pass; boundary held.
- 2026-11-29 Captain pass 3: PASS. Vision pass 3: PASS (2460 tests, full Gauntlet). Strange pass 3: PASS (warn bar visible at 390 and 1180, light and dark, restarts on a second failure).

## Delivery

- Gates: Vision PASS (pass 3), Strange PASS (pass 3), Captain PASS (pass 3). Each used all three passes; every blocker was closed, none argued away.
- Migration `20261129100000_weekly_plan_topics` is on the Neon dev branch; production gets it from the Vercel build hook on merge.
- Dev branch data left by the gates: the 37 suggested topics (setup ran), a few people assigned, and an archived test topic "ZZZ Strange gate test". Harmless on dev; the next Neon branch reset clears it.
- Phone test for Bryce added to `.avengers/status.md` (kid and Tablet logins were not checked by a gate: no session).

## Deliberate leftovers (for build 2 or later)

- Work and Money share one drag list; `group` is stored but not shown. Build 2 decides if Work and Money get their own headings.
- The edit sheet's Save waits for the server (inline error, keeps the text) rather than updating first.
- `WeeklyPlanTopics` and `WeeklyPlanWhoStep` hand-roll warn bar state; move both to `useUndoBar()` (Captain NOTE).
- Setup button shows no "Setting up..." words while pending; Who card is one column on iPad; Together hint says "you both" even for one person; ClipboardCheck sits next to ClipboardList in the icon rail (Strange NOTEs, Bryce's calls if he cares).
- dnd-kit's default screen reader messages read ids (shared `SortableList`, not this mission).
- For Bryce: Captain's proposed STRUCTURE.md amendment, that a feature's own eligibility check (`participantsAllowed`, `validateTopicPeople`) is a separate rule from `validatedPeople` when it is pure, tested and takes its set from `householdPeople.ts`.
