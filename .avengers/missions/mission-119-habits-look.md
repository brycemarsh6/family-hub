# Mission 119: Habits look (habit pictures PR 3)

**Project:** family-hub (Marshee)
**Status:** INTERROGATING
**Started:** 2026-12-04 · **Updated:** 2026-12-04

## Brief

- **Goal:** each person gets a "Habits look": a Layout (List, Big list,
  Tiles) and a Picture size (Small, Medium, Large). Their habits use it
  everywhere on Today and Whole family, phone and iPad, so Ledger (4, can't
  read) sees big pictures he can recognise. Built before PR 2 (the picker):
  Bryce swapped the order in the planning chat (the hand-over dates it
  2026-12-05; this session's clock says 2026-12-04) because big pictures
  help Ledger now and the picker can wait.
- **Plan:** `.avengers/plans/habit-pictures-v1.md` (PR 3, "Habits look").
  Mock: https://claude.ai/artifact/3LQkAUtCdJRmHa8Hr5vGxz, boards "Whole
  family (iPad landscape)" and "Settings: Habits look (per person)". Wording
  there is approved.
- **Done means:**
  - `UserPreferences` has `habitLayout` and `habitPictureSize` (additive
    migration, nullable text, repaired by `to*` functions like `toTextSize`).
  - Settings, Habits & Chores has a "Habits look" section: pick a person,
    then Layout and Picture size. Parents, admins and the Tablet may change
    anyone's look; an adult may change their own; the rule is one small
    function with tests.
  - Starting looks with nothing saved: kids Big list + Large, adults List +
    Small.
  - Today and Whole family draw each person's rows in that person's look,
    phone and iPad. Check circles are drawn about half today's size with a
    48px tap.
  - The Gauntlet passes; Vision, Strange and Captain pass; PR merged; the
    production deploy is checked; Bryce's phone check is in
    `.avengers/status.md`.
- **Out of scope:** celebration sizes (PR 4; the Celebrations switch stays
  as is), the picture picker (PR 2), dashboard widgets, chore chart, Report,
  stats and Calendar sizes (PR 5), the Assistant API (no endpoint changes).

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev runs on the Neon `dev` branch, which holds a real snapshot of
  family data (password hashes included). Treat it as private. If a
  `DATABASE_URL` host is not the dev endpoint, stop.
- Never `npm run db:seed` or `npm run db:reset`. No clean/reset script for
  the `User` table, ever.
- The migration is additive only; its SQL is reviewed before it is applied.
  Gates do not save anything on the dev branch (Strange looks, never edits).
- No direct push to `main`. Branch, PR, Gauntlet green, merge.
- Never `git add -A` or `git add .`; stage by explicit path, then
  `git show --stat HEAD`.
- A `next build` rewrites AGENTS.md: `git checkout -- AGENTS.md` after it.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npx prisma validate`
- `npm run build` (then `git checkout -- AGENTS.md`)

## Assembled

- Banner: the Habits render tree and preference plumbing are spread over
  many files; a brief first.
- Stark + Vision (always).
- Strange: everything here is visible.
- Captain: a migration, new files and a large diff.

## Handoff log

- 2026-12-04: mission opened from the planning chat. Banner dispatched. Next:
  a mock of what the approved mock does not settle (phone, Tiles details,
  what each size means), for Bryce's OK before any build.
- 2026-12-04: three boards added to the mock ("PR 3: On a phone", "PR 3:
  Picture sizes in each layout", "PR 3: Your own Today on an iPad"); eight
  questions sent to the planning chat for Bryce. C1 dispatched (settled by
  the plan, no mock needed).
- 2026-12-04: C1 DONE. Stark: tsc 0, eslint 0 errors, Denver 3077 pass,
  UTC 3067 + 10 skipped, kid-self mutation caught. Migration hand-written
  (`migrate diff --from-migrations` printed only help): two `ADD COLUMN
  ... TEXT`. Fury read it, re-ran tsc and the three touched test files (53
  pass), committed on `claude/habits-look-pr3`, checked the host is the dev
  branch and applied it there with `prisma migrate deploy`. Next: Bryce's
  answers, then C2 (Settings) and C3 (layouts).
- 2026-12-04: the planning chat relayed Bryce's five redrawn pale pictures
  (temple, pay-tithing, go-to-church, kind-words, learn-something; made by
  his Grok bot, 256px WebP, same names). Fury checked each is a 256x256
  WebP, looked at them, and copied them over `public/habit-pictures/`.
  This closes mission 118's "five pale pictures" art follow-up (cleared in
  `.avengers/status.md`). No library or keyword change.

## Fury's notes from Banner's brief (2026-12-04)

- Today (`/habits`, Mine) is always the signed-in login's own habits; the
  Tablet never sees Today (it always opens Whole family). `HabitTodayList`
  draws Mine with `HabitRow layout="auto"` in `HABITS_DAY_GRID_CLASSES`
  (1, 2 at 40rem, 4 at 60rem).
- Whole family: phone cards are `HabitFamilyColumn` (`FamilyHabitRow`
  "row"); wide columns are `HabitFamilyWideColumn` (`FamilyHabitRow`
  "card"). A Together row is drawn in each of its people's columns, so it
  takes that column's look. `loadFamilyPage` (`habitsStatsRead.ts`) already
  reads every person's `UserPreferences`; a person's look rides on
  `FamilyPerson`.
- The dashboard tile (`HabitsTile`, `HabitRow` "row"), `PlannedTodayCard`
  and `PlanItemRow` must keep their layout; only the check circle size is
  shared through `LogButton`.
- Roles: admin, parent, kid, device. There is no "adult" role; adults are
  the manager roles. Every existing preference save keys by the session
  user; this one is the first to write another person's row.

## Contracts

### C1 - the look's data, rules and save

- **Status:** DONE (preflight: one hard failure, the schema size cap, which STRUCTURE.md exempts for `prisma/schema.prisma`)
- **Objective:** store each person's Habits look, repair it to a starting
  look by role, decide who may change it, and save it, with no screen
  change yet.
- **Boundaries:**
  - May touch: `prisma/schema.prisma` (the `UserPreferences` model only),
    new `prisma/migrations/20261205000000_habit_look/migration.sql`,
    new `src/lib/habits/habitLook.ts`, new `src/lib/habits/habitLook.test.ts`,
    `src/lib/dal.ts`, `src/lib/habitsFamily.ts` (the `FamilyPerson`
    type and its doc comment only), `src/lib/habitsStatsRead.ts`
    (`loadFamilyPage` only), `src/lib/habitsFamily.test.ts` and
    `src/lib/choreChart.test.ts` (fixtures only, if the new field needs
    them), new `src/app/actions/habitLook.ts`,
    `docs/structure/habits.md` (a new short "Habits look" section).
  - Must not touch: every file under `src/components/` and `src/app/(app)/`,
    `src/app/actions/preferences.ts`, `src/lib/habitVocabulary.ts` (past its
    soft cap), `src/lib/habitsRead.ts`, `src/lib/habitsToday.ts`,
    `DESIGN.md`, `STRUCTURE.md`, `package.json`.
- **What to build:**
  1. Schema: in `UserPreferences`, after `celebrations`, `habitLayout
     String?` and `habitPictureSize String?`, each with a `///` comment in
     the style of `textSize` ("Habits look" (mission 119): one of
     HABIT_LAYOUTS / HABIT_PICTURE_SIZES in src/lib/habits/habitLook.ts, as
     text. Null = the person's starting look; `toHabitLook` repairs
     anything odd).
  2. Migration SQL written offline with `npx prisma migrate diff
     --from-migrations prisma/migrations --to-schema-datamodel
     prisma/schema.prisma --script` (or the form mission 118 used; no
     database), saved as the new folder's `migration.sql`. Expected: two
     `ALTER TABLE "UserPreferences" ADD COLUMN ... TEXT;` lines, nothing
     else.
  3. `src/lib/habits/habitLook.ts`, pure (no React, no Prisma client, no
     `db`), header comment in the style of `src/lib/navMode.ts`:
     - `HABIT_LAYOUTS = ["list", "bigList", "tiles"] as const`,
       `HabitLayout`; `HABIT_LAYOUT_LABELS` = List / Big list / Tiles.
     - `HABIT_PICTURE_SIZES = ["small", "medium", "large"] as const`,
       `HabitPictureSize`; `HABIT_PICTURE_SIZE_LABELS` = Small / Medium /
       Large.
     - `PICTURE_SIDE_REM: Record<HabitPictureSize, number>` = 3.5, 5.25, 7
       (56, 84, 112 px at the normal text size: the picture's square; rem so
       Text size grows it).
     - `type HabitLook = { layout: HabitLayout; pictureSize:
       HabitPictureSize }`.
     - `startingHabitLook(role: Role): HabitLook`: `kid` gets bigList +
       large; every other role list + small (Bryce, plan question 4).
     - `toHabitLook(stored: { habitLayout?: string | null;
       habitPictureSize?: string | null } | null | undefined, role: Role):
       HabitLook`: each half repaired on its own to the role's starting
       value when missing or unknown. Never throws.
     - `canChangeHabitLook(actor: { userId: string; role: Role }, target:
       { id: string; role: Role }): boolean`: true when the actor is admin,
       parent or device (the Tablet), or when the actor is the target and
       not a kid; false otherwise, and always false when the target is a
       device. A doc comment says it is the one place to tighten later
       (Bryce, plan question 3: "easy to tighten later").
     - `HABIT_LOOK_WORDS`: `title` "Habits look", `help` "Each person picks
       their own look. It shows on their own page and in their column on
       Whole family.", `person` "Person", `layout` "Layout", `pictureSize`
       "Picture size", `preview` "Preview", `rowHelp` "Layout and picture
       size for each person", `refused` "You can't change this person's
       look.", `failed` "Couldn't save. Try again." (approved wording is
       from the mock's Settings board; the last three are new and plain).
  4. `src/lib/habits/habitLook.test.ts`: starting looks for each of the
     four roles; `toHabitLook` with null, undefined, both valid, one
     valid and one junk, junk both, for a kid and an adult;
     `canChangeHabitLook` as a full table: admin, parent and device on
     anyone (kid, parent, admin, self); a kid on self (false) and on
     another (false); any actor on a device target (false). The file is
     already inside the `src/lib/habits/*.test.ts` glob.
  5. `src/lib/dal.ts`: `VerifiedUser` gains `habitLook: HabitLook`, read
     from the same preferences select (add the two columns) and repaired
     with `toHabitLook(user.preferences, toRole(user.role))`.
  6. `FamilyPerson` gains `look: HabitLook` (doc: "this person's Habits
     look, used for their column"). `loadFamilyPage`: the existing
     `db.user.findMany` for avatar colours also selects `role` and
     `preferences: { select: { habitLayout: true, habitPictureSize: true }
     }`; the people map sets `look`. No new query. Fix any test fixture that
     builds a `FamilyPerson` (give it `startingHabitLook("parent")` or the
     literal) and nothing else in those tests.
  7. `src/app/actions/habitLook.ts` (`"use server"`), header comment saying
     this is the first preference save that may write another person's
     row and why: `saveHabitLook(personId: unknown, layout: unknown,
     pictureSize: unknown): Promise<{ error: string } | { ok: true }>`.
     Steps: `getVerifiedUser()` (none: `{ error }`); `personId` must be a
     non-empty string; `layout` and `pictureSize` must be exact members
     (strict, never repaired: a bad value is an error, nothing saved); load
     the target `{ id, role, deactivatedAt }`; missing, deactivated or a
     device: `{ error: refused }`; `canChangeHabitLook` false: `{ error:
     refused }`; then `db.userPreferences.upsert` on the target's `userId`
     writing both columns; `revalidatePath("/habits")` and
     `revalidatePath("/settings/habits-look")`. Copy the style of
     `saveShowStreaks` in `preferences.ts` (read it; do not edit it).
  8. `docs/structure/habits.md`: a short "Habits look" section: where the
     vocabulary and rules live (`habitLook.ts`), that the look belongs to
     the person whose habits are shown (never the device holding the
     screen), the starting looks, and that `canChangeHabitLook` is the one
     permission rule and `saveHabitLook` the one write.
- **Danger:** no database commands at all (`prisma migrate dev`, `migrate
  deploy`, `migrate reset`, `db push`, seed, any `db:*` script). `npx
  prisma generate` (no database) is allowed. Stage nothing, commit nothing:
  Fury commits.
- **Verification:** `npx prisma validate` (0); `npx prisma generate` (0);
  `npx tsc --noEmit` (0 errors); `npx eslint .` (0 errors);
  `node --import tsx --test src/lib/habits/habitLook.test.ts` (all pass);
  `npm test` (all pass, count up by the new tests); the `TZ=UTC` direct
  run from AGENTS.md (all pass).
- **Evidence required:** the migration SQL in full; the `git diff --stat`;
  each command's last lines with its pass/fail counts; a mutation check:
  change `canChangeHabitLook` to let a kid change their own look, show the
  test that fails, put it back.
- **Done criteria:** Fury reads the SQL (exactly two additive `ADD COLUMN
  ... TEXT`), sees the test table, and re-runs `tsc` and the habits tests.
- **Report:** DONE. Note for Vision: a person missing from the colour
  lookup falls back to a kid's starting look (unreachable: the lookup is
  built from the same ids).
