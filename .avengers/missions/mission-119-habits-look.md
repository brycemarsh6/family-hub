# Mission 119: Habits look (habit pictures PR 3)

**Project:** family-hub (Marshee)
**Status:** DONE (shipped and live 2026-12-05; all gates PASS; Bryce OK'd a 4th Vision pass for F3, in this chat, 2026-12-05: "Yes")
**Started:** 2026-12-04 · **Updated:** 2026-12-05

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
- 2026-12-04: Bryce's answer to the 8 mock points, relayed by the planning
  chat and quoted exactly: "Those 8 Look great" (a yes to all 8 as sent).
  The 8: (1) sizes Small 56, Medium 84, Large 112, picture fills 86% of its
  square, same in every layout; (2) Big list and Tiles: a tap anywhere on
  the row or tile checks it off, the habit page opens only from List rows
  and Manage; (3) Big list and Tiles show picture, name, big star chip, one
  short note only when it matters, streak flame if Show streaks; no
  Chore/Together tags, no who/when line; List keeps today's details; (4)
  done look: Big list and Tiles green fill + green ring + dimmed picture,
  List keeps the grey done look with the picture dimmed; (5) iPad Today:
  List is one line per habit with the picture on the left in four time
  columns, Big list and Tiles two time columns; (6) Tiles two across on a
  phone and in a Whole family column, three across on iPad Today; Big list
  keeps the skip swipe on Today, tiles have none; (7) a "Habits look" row
  in Settings, Habits & Chores opens the Habits look page; the Tablet's
  Settings gets just this row; kids with their own login don't see it;
  (8) every habit check circle drawn 24 wide in a 48 tap, dashboard tile
  and Plans & Goals included; DESIGN.md changes. Next: C3a (shared
  pieces), then C2, C3b, C3c in parallel.
- 2026-12-04: C3a DONE. Stark: tsc 0, eslint 0 errors, Denver 3082 pass,
  UTC 3072 + 10 skipped, habitLookNote order mutation caught. Fury re-ran
  tsc and the habits tests (226 pass), read `HabitLookItem.tsx` against
  points 2 to 4, and set `HoursLogButton`'s two icons to 14 (Stark left them
  at 16; the contract boxed that file to the tap size). C2, C3b, C3c
  dispatched in parallel (disjoint files). Fury writes the DESIGN.md
  Mine/Whole family paragraphs after C3b and C3c.
- 2026-12-04: C2, C3b, C3c DONE (each: tsc 0, eslint 0 errors, 3082
  pass). Fury read each diff against points 2 to 7 and committed each
  contract on its own. Notes for the gates: (a) `HabitLookSettings`
  reverts to the look saved before a tap when that tap's save fails,
  which could undo a later quick tap; (b) `SwipeActions` clips at
  `rounded-xl` while `HabitLookItem` is `rounded-3xl` (look at a Big list
  row mid-swipe); (c) the Tablet is not in the people list, so its page
  opens on the first person. Fury wrote DESIGN.md's Mine and Whole family
  paragraphs. Full Gauntlet running, then Vision, Captain, Strange.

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

### C3a - the shared pieces: picture square, smaller check, Big list row and tile

- **Status:** DONE (preflight: one hard failure, DESIGN.md over the code size cap; STRUCTURE.md exempts Markdown)
- **Objective:** build the pieces every layout shares (the picture square
  at the three sizes, the 24-in-48 check circle, the Big list row and the
  tile, the one short note, and the grid classes) without changing any
  page's layout yet.
- **Boundaries:**
  - May touch: `src/components/HabitPicture.tsx`,
    `src/components/LogButton.tsx`, `src/components/HoursHabitRow.tsx`
    (the `HoursLogButton` tap box size only), `src/components/StarChip.tsx`
    (an optional big size only), new `src/components/HabitLookItem.tsx`,
    `src/lib/gridClasses.ts` (new constants only), `src/lib/habits/habitLook.ts`
    and `src/lib/habits/habitLook.test.ts` (add `habitLookNote` and its
    tests), `DESIGN.md` (the lines named below and one new entry),
    `docs/structure/habits.md` (the "Habits look" section only).
  - Must not touch: `src/components/HabitRow.tsx`,
    `src/components/HabitFamilyColumn.tsx`,
    `src/components/HabitFamilyWideColumn.tsx`,
    `src/components/HabitTodayList.tsx`, `src/components/HabitsDayView.tsx`,
    everything under `src/app/`, `prisma/`, `src/lib/habitVocabulary.ts`,
    `src/lib/habitsRead.ts`, `src/lib/habitsToday.ts`,
    `src/lib/habitsFamily.ts`, `STRUCTURE.md`, `package.json`.
- **What to build:**
  1. **Check circle, everywhere (Bryce's point 8).** In `LogButton.tsx`:
     `CHECK_CIRCLE_CLASS` draws a 1.5rem circle (was 1.875rem); the tap box
     of `LogButton`, `CheckMarker` and the skipped marker is `h-12 w-12`
     (was `h-11 w-11`); the Check, Plus and SkipForward icons are size 14.
     Update the doc comments ("24px circle in a 48px tap"). In
     `HoursHabitRow.tsx`, `HoursLogButton`'s tap box becomes `h-12 w-12`
     too, nothing else there. Every caller picks this up by itself; do not
     edit callers.
  2. **`HabitPictureSquare`** in `HabitPicture.tsx` (same file, exported
     beside `HabitPicture`): props `picture`, `title`, `icon`, `kind`,
     `size: HabitPictureSize`, `muted?: boolean`, `fill?: boolean`. It
     draws a rounded (`rounded-2xl`) `bg-accent-soft` square whose side is
     `PICTURE_SIDE_REM[size]` rem (3.5 / 5.25 / 7; whole Tailwind class
     strings per size from a `Record`, e.g. `h-14 w-14`, `h-[5.25rem]
     w-[5.25rem]`, `h-28 w-28`; no string building). With `fill` the square
     is `w-full max-w-<side> aspect-square` instead, so a narrow tile shrinks
     it rather than overflowing. Inside: the picture `<img>` at 86% of the
     square (`h-[86%] w-[86%] object-contain`), dimmed with `opacity-60`
     when `muted`; when `pictureFor` finds no picture, the outline
     `HabitIcon` centred in the square in `text-accent` (muted:
     `text-muted`) at about half the square (size in px: 28 / 40 / 56). It
     is decorative (`aria-hidden`); the name says what it is. Reuse
     `HabitPicture`'s `<img>` attributes and its eslint comment.
  3. **`habitLookNote(row)`** in `src/lib/habits/habitLook.ts` (pure): the
     one short note for Big list and Tiles (Bryce's point 3). Input: the
     fields of `HabitRowView` it needs (`doneToday`, `skippedToday`,
     `onVacation`, `weekTag`, `carriedFrom`, `dueState`, `progress`,
     `hours`), typed with `Pick` from `@/lib/habitsRead` (type-only import,
     which keeps the file pure). Order, first that applies: skipped today
     → `SKIPPED_TODAY_LABEL`; on vacation and not done →
     `ON_VACATION_LABEL`; `weekTag`; carried and not done → "Carried over";
     an hours habit → its `hours.doneText`; open with a progress target
     above 1 and not done → "2 of 4 this week" (`${count} of ${target}
     ${label}`); else null. This is the same order as `FamilyHabitRow`'s
     `meta` today plus the hours text; read that, do not edit it. Tests in
     `habitLook.test.ts`: each branch, the order when two apply (skipped
     beats vacation; vacation beats carried), and a done row with progress
     gives null.
  4. **`HabitLookItem.tsx`** (new, `"use client"`): one habit in the Big
     list or Tiles layout (approved mock boards "PR 3: On a phone" and "PR
     3: Picture sizes in each layout"). Props: `row: HabitRowView` (a
     `FamilyRow` is one too), `layout: "bigList" | "tiles"`, `pictureSize`,
     `showStreaks`, `lateStars`, `canTap: boolean` (false on a past day or
     a row the viewer may not tick), `forName?: string` (whose it is on
     Whole family; leave out for Together rows and on Today), `onTap: (from:
     HTMLElement) => void`.
     - **What it shows:** `HabitPictureSquare` (Big list: fixed size at the
       left; Tiles: `fill`, on top, centred), the title (Big list
       `text-xl font-bold`, Tiles `text-lg font-bold`, centred, wraps, never
       truncated), the big star chip, the note from `habitLookNote` in
       `text-sm text-muted` (vacation/skipped-week rows `text-muted-strong`
       as `HabitRow` does), the streak flame (`StreakFlame` from
       `HabitRow.tsx` is exported; import it) when `showStreaks` and
       `row.streakLabel`, and for an hours habit the `ProgressBar` under the
       note. No Chore/Together tag, no who/when line, no avatars.
     - **The check:** a decorative 24px circle (reuse `CHECK_CIRCLE_CLASS`;
       done: `bg-accent text-accent-fg` with a 14px Check; open: `border-2
       border-accent bg-surface`; skipped: the dashed SkipForward look) at
       the right of a Big list row, in the top right corner of a tile.
       `aria-hidden`, because the whole item is the control.
     - **The tap (point 2):** when `canTap` and not skipped (`skippedToday`,
       or `skippedThisWeek && !doneToday`, as `HabitRow` computes it) the
       whole item is one `<button type="button">` calling
       `onTap(event.currentTarget)`, `aria-pressed={row.doneToday}`
       (omitted for an hours habit, which opens the log sheet), with the
       same accessible name `LogButton` would give: "Mark Run done" / "Undo
       Run" (+ " for Emily" with `forName`); an hours habit: the name
       `HoursLogButton` uses (read it). Otherwise the item is a plain
       `<div>` with an `sr-only` state line like `CheckMarker`'s ("Run is
       done", "Run is not done", or the skipped label). Min height 48px
       always; it is a large target by nature.
     - **Looks (point 4):** card `rounded-3xl bg-surface` with padding as
       in the mock (Big list `p-2.5 pr-1`, Tiles `px-2 pt-4 pb-3`); done or
       excused (`row.doneToday || isExcused(row)`): `bg-accent-soft` plus a
       3px `ring-accent` inset ring (`ring-3 ring-inset ring-accent`) and
       the picture `muted`. The ring is for done only; an excused, not-done
       row is `bg-surface-2` with no ring (it is set aside, not finished).
       A Tiles item is `relative flex flex-col items-center gap-2
       text-center`; Big list is `flex items-center gap-3 text-left`. Focus
       ring: the app's usual `focus-visible` outline (copy from
       `LogButton` or `SwipeActions`).
     - **Star chip (point 3, "bigger stars"):** add an optional
       `size?: "normal" | "big"` to `StarChip` (default unchanged). Big:
       `rounded-full bg-star-soft px-3 py-1 text-xl font-extrabold` with a
       24px star; same `role="img"` and label.
     - Keep it under 200 lines; if it grows, put the check drawing in a
       small local function in the same file.
  5. **Grid classes** in `gridClasses.ts`, each with a one-line comment,
     whole strings:
     - `HABITS_DAY_GRID_BIG_CLASSES = "grid grid-cols-1 items-start gap-3
       @min-[40rem]:grid-cols-2"` (Today in Big list or Tiles: two time
       columns at most, point 5).
     - `HABIT_TILES_CLASSES = "grid grid-cols-2 gap-2.5"` (two across:
       phones and Whole family columns, point 6).
     - `HABIT_TILES_TODAY_CLASSES = "grid grid-cols-2 gap-2.5
       @min-[60rem]:grid-cols-3"` (three across on iPad Today, point 6).
     - `HABIT_BIG_LIST_CLASSES = "flex flex-col gap-2.5"`.
  6. **DESIGN.md:** line 533 (`HabitRow`), line 566 (`FamilyHabitRow`) and
     line 792 (`LogButton`): "30px check circle in a 44px tap" becomes "24px
     check circle in a 48px tap (Bryce 2026-12-04, mission 119)". Add one
     entry after the `HabitRow` entry: "`HabitLookItem`: one habit in the
     Big list or Tiles look (mission 119): the whole row or tile is the
     check, with the picture square, the name, a big star chip, one short
     note and the streak; no tags or who/when line. Done is
     `--accent-soft` with an `--accent` ring and a dimmed picture. Each
     person's look (Settings, Habits look) decides List, Big list or Tiles
     for their own rows, on Today and in their Whole family column."
  7. **docs/structure/habits.md:** in the "Habits look" section, one
     paragraph naming `HabitPictureSquare`, `HabitLookItem`,
     `habitLookNote` and the four grid constants, and that the List look
     keeps `HabitRow` / `FamilyHabitRow` with the picture square.
- **Danger:** no database commands, no dev server, no seed or reset
  scripts. Stage nothing, commit nothing: Fury commits.
- **Verification:** `npx tsc --noEmit` (0 errors); `npx eslint .` (0
  errors); `node --import tsx --test src/lib/habits/habitLook.test.ts`
  (all pass); `npm test` (all pass); the `TZ=UTC` direct run from AGENTS.md
  (all pass); `grep -rn "h-\[1.875rem\]" src` (no hits);
  `wc -l src/components/HabitLookItem.tsx` (under 200).
- **Evidence required:** `git diff --stat`; each command's last lines with
  counts; the full new `HabitLookItem.tsx`; a mutation check: swap the
  first two branches of `habitLookNote` (vacation before skipped), show the
  failing test, put it back.
- **Done criteria:** Fury reads `HabitLookItem.tsx` against points 2 to 4,
  re-runs tsc and the habits tests, and checks no caller file changed.

### C2 - Settings: the Habits look page and its row

- **Status:** DONE
- **Objective:** a "Habits look" page in Settings where a person picks
  whose look to change, then Layout and Picture size, with a Preview,
  saved at once (Bryce's point 7; approved mock board "Settings: Habits
  look (per person)", minus the Celebration row, which is PR 4).
- **Boundaries:**
  - May touch: new `src/app/(app)/settings/habits-look/page.tsx`, new
    `src/app/(app)/settings/habits-look/loading.tsx`, new
    `src/components/HabitLookSettings.tsx`, new
    `src/components/HabitLookRow.tsx`, `src/components/HabitsChoresSettings.tsx`,
    `src/app/(app)/settings/page.tsx` (the order-5 Habits block only),
    `src/lib/householdPeople.ts` (one new loader only).
  - Must not touch: everything C3b and C3c own (`HabitRow.tsx`,
    `HoursHabitRow.tsx`, `HabitTodayList.tsx`, `HabitsDayView.tsx`,
    `src/app/(app)/habits/`, `HabitFamilyColumn.tsx`,
    `HabitFamilyWideColumn.tsx`), `src/lib/habits/habitLook.ts`,
    `src/app/actions/habitLook.ts`, `src/app/actions/preferences.ts`,
    `prisma/`, `DESIGN.md`, `STRUCTURE.md`, `package.json`.
- **What to build:**
  1. `householdPeople.ts`: `loadHouseholdLooks()` returning every
     household person (same `HOUSEHOLD_PERSON_WHERE` and order) as `{ id,
     displayName, avatarColor, role: Role, look: HabitLook }`, the look
     repaired with `toHabitLook(preferences, role)`. One query.
  2. The page (server, `dynamic = "force-dynamic"`): `requireVerifiedUser`;
     a kid is sent to `/settings` with `redirect` (a kid may change no
     look). People = `loadHouseholdLooks()` filtered by
     `canChangeHabitLook({ userId, role }, person)`. Layout like
     `settings/stores/page.tsx`: `data-page-width="wide"`,
     `NARROW_PAGE_CLASSES`, `BackLink href="/settings" label="Settings"`,
     `h1` `HABIT_LOOK_WORDS.title`, the help line `HABIT_LOOK_WORDS.help`
     in `text-sm text-muted`. Then `<HabitLookSettings people={...}
     startId={...} />` with `startId` the viewer when they are in the
     list, else the first person. `loading.tsx` copies the Stores one
     (title, then 3 blocks).
  3. `HabitLookSettings.tsx` (client), top to bottom as in the mock:
     - **Person** (label in the mock's small uppercase style, `text-xs
       font-semibold uppercase tracking-wide text-muted`): one chip per
       person, `AvatarBadge` (size 40) and the name, `min-h-14
       rounded-full bg-surface-2 pr-4`, the picked one with a `ring-3
       ring-inset ring-fg`; `role="radiogroup"` / `role="radio"
       aria-checked` like `TextSizeSetting`. With only one person (an
       adult changing their own) the Person block is not drawn.
     - **Layout** and **Picture size**: each a radiogroup of three equal
       options in a `rounded-2xl bg-surface-2 p-1` track, each option
       `min-h-12 rounded-xl text-base font-semibold`, the picked one
       `bg-fg text-bg` (the app's existing segmented look, e.g. the
       Calendar view row in DESIGN.md), labels from
       `HABIT_LAYOUT_LABELS` / `HABIT_PICTURE_SIZE_LABELS`.
     - **Preview**: a sample "Make Bed" (picture id `make-bed`, kind
       chore) drawn with `HabitPictureSquare` at the picked size: List
       and Big list a `flex items-center gap-3 rounded-3xl bg-surface p-3`
       row (title `text-base font-semibold` for List, `text-xl font-bold`
       for Big list); Tiles a centred column `w-48 self-center` with the
       square on top and the title `text-lg font-bold`. `aria-hidden`
       except a heading "Preview".
     - A tap saves at once: optimistic (the look shows straight away),
       `saveHabitLook(personId, layout, pictureSize)` in a transition; an
       `{ error }` or a thrown call puts the last saved look back and shows
       `HABIT_LOOK_WORDS.failed` (or the error text) in `role="alert"`
       under the controls. Keep one map of saved looks by person id in
       state. Under 200 lines.
  4. `HabitLookRow.tsx`: a `Link` to `/settings/habits-look` in the
     Habits & Chores row style (`mt-3 flex min-h-14 w-full items-center
     gap-3 rounded-xl border border-line bg-surface px-4`), a Lucide
     `LayoutGrid` icon, the title `HABIT_LOOK_WORDS.title` with
     `HABIT_LOOK_WORDS.rowHelp` under it in `text-sm text-muted`, and a
     `ChevronRight` at the end.
  5. `HabitsChoresSettings`: a new prop `showLook: boolean`; when true,
     `<HabitLookRow />` is the first row under the section heading. The
     settings page passes `showLook={user.role !== "kid"}`.
  6. `settings/page.tsx`: for the Tablet (`user.isDevice`), an order-5
     block holding a `section` with the same `h2` "Habits & Chores" and
     only `<HabitLookRow />` (point 7: the Tablet may change anyone's
     look). Nothing else on the Tablet's Settings changes.
- **Danger:** no database commands, no seed or reset; no dev server (the
  gates look at it). Stage nothing, commit nothing.
- **Verification:** `npx tsc --noEmit` (0); `npx eslint .` (0 errors);
  `npm test` (all pass); `wc -l` of each new file.
- **Evidence required:** `git diff --stat`; command tails with counts; the
  full `HabitLookSettings.tsx` and page.
- **Done criteria:** Fury reads the page against the mock and point 7.

### C3b - Today in the three looks

- **Status:** DONE
- **Objective:** Today (`/habits`, Mine) draws the signed-in person's
  rows in their own look (points 2 to 6).
- **Boundaries:**
  - May touch: `src/app/(app)/habits/page.tsx`,
    `src/components/HabitsDayView.tsx`, `src/components/HabitTodayList.tsx`,
    `src/components/HabitRow.tsx`, `src/components/HoursHabitRow.tsx`,
    new `src/components/habitSkipActions.tsx`.
  - Must not touch: `HabitLookItem.tsx`, `HabitPicture.tsx`,
    `LogButton.tsx`, `StarChip.tsx`, `src/lib/gridClasses.ts`,
    `src/lib/habits/habitLook.ts` (C3a's, finished: report a gap, don't
    patch it), C2's and C3c's files, `HabitsTile.tsx` and every dashboard
    file, `DESIGN.md` and `docs/` (Fury writes those after C3b and C3c),
    `prisma/`, `package.json`.
- **What to build:**
  1. `habits/page.tsx` passes `look={user.habitLook}` to `HabitsDayView`,
     which passes it to `HabitTodayList` (prop `look: HabitLook`). Whole
     family ignores it (C3c reads each column's own look).
  2. `habitSkipActions.tsx`: move `HabitRow`'s swipe-action building
     (Undo skip / Skip today / Skip Thursday, with icons and accessible
     labels) into `habitSkipActions(row, { readOnly, onSkip, onUnskip }):
     SwipeAction[]`, word for word. `HabitRow` uses it; behaviour is
     unchanged.
  3. `HabitRow`: the `"auto"` layout is replaced by `"list"` (only
     `HabitTodayList` used "auto"; check with grep): a one-line row at
     every width (no tall 60rem card any more, point 5), wrapped in
     `overflow-hidden rounded-2xl bg-surface`, showing the `tag` under the
     title as "auto" did. New optional prop `pictureSize?:
     HabitPictureSize`: when given, the 40px icon tile is replaced by
     `HabitPictureSquare` at that size, `muted` when finished (point 4:
     List keeps the grey done look with the picture dimmed). The default
     `"row"` without `pictureSize` (dashboard tile) must render exactly as
     before apart from the check circle C3a changed. `HoursHabitRow` gets
     the same `"list"` layout and `pictureSize`.
  4. `HabitTodayList`:
     - List: today's four time columns (`HABITS_DAY_GRID_CLASSES`), each
       row `HabitRow layout="list" pictureSize={look.pictureSize}`.
     - Big list and Tiles: `HABITS_DAY_GRID_BIG_CLASSES` (two time columns
       at most). Big list: a `HABIT_BIG_LIST_CLASSES` list of
       `HabitLookItem layout="bigList"`, each wrapped in `SwipeActions`
       with `habitSkipActions(...)` when there are actions (point 6).
       Tiles: a `HABIT_TILES_TODAY_CLASSES` grid of `HabitLookItem
       layout="tiles"`, no swipe. `canTap={!readOnly}`, `onTap` is
       `habitRowTaps(...).onToggle` (hours rows open the log sheet as
       today), no `forName`.
     - The hint "Swipe a row left to skip it for today." shows for List
       and Big list only.
     - If the file passes 350 lines, move the inside of one time column
       into a new `HabitTodayColumn.tsx` (allowed new file).
- **Danger:** as C2.
- **Verification:** `npx tsc --noEmit`; `npx eslint .`; `npm test`;
  `grep -rn '"auto"' src/components/HabitRow.tsx src/components/HoursHabitRow.tsx`
  (no hits); `wc -l` of the touched files.
- **Evidence required:** `git diff --stat`; command tails with counts; the
  new `HabitTodayList` render section in full.
- **Done criteria:** Fury reads the three branches against points 2 to 6
  and confirms `HabitsTile.tsx` is unchanged.

### C3c - Whole family in each person's look

- **Status:** DONE
- **Objective:** every person's column on Whole family (phone cards and
  iPad columns) draws their rows in that person's look, Together rows
  included (point 2 for whole-row taps, point 6 for two tiles across).
- **Boundaries:**
  - May touch: `src/components/HabitFamilyColumn.tsx`,
    `src/components/HabitFamilyWideColumn.tsx`.
  - Must not touch: everything C2 and C3b own, C3a's files,
    `HabitFamilyView.tsx`, `HabitFamilyWide.tsx`, `src/lib/`,
    `DESIGN.md`, `docs/`, `prisma/`, `package.json`.
- **What to build:**
  1. `FamilyHabitRow`: drop the `"card"` layout (only the wide column used
     it; check with grep) and add `pictureSize?: HabitPictureSize`; with
     it the 20px picture becomes `HabitPictureSquare` at that size, muted
     when finished. Move the "whose check" lookup into an exported
     `familyRowWho(row)` in the same file so both columns share it.
  2. Both columns read `column.look` (a `FamilyColumn` is a
     `FamilyPerson`, which has `look` since C1):
     - List: `FamilyHabitRow` with `pictureSize={column.look.pictureSize}`
       (phone: the existing `divide-y` list; iPad: each row in a
       `rounded-2xl bg-surface px-3` item, gap-2, on the tinted column).
     - Big list: `HABIT_BIG_LIST_CLASSES` of `HabitLookItem
       layout="bigList"`; Tiles: `HABIT_TILES_CLASSES` (two across, both
       phone card and iPad column) of `HabitLookItem layout="tiles"`. Each
       with `canTap={row.canLog}`, `forName={isTogether ? undefined :
       familyRowWho(row)}`, `onTap={(from) => onToggle(row, from)}`,
       `pictureSize={column.look.pictureSize}`. No swipe (Whole family has
       none today).
     - The time headings, counts, empty text and header stay as they are.
  3. Doc comments on both components say a column uses its person's look.
- **Danger:** as C2.
- **Verification:** `npx tsc --noEmit`; `npx eslint .`; `npm test`;
  `grep -rn 'layout="card"' src` (no hits).
- **Evidence required:** `git diff --stat`; command tails; both columns'
  row-drawing sections in full.
- **Done criteria:** Fury reads both against points 2, 3 and 6.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 (C1 to C3c) | Vision | BLOCKED | 1 | Re-ran the Gauntlet at 6165c63d (tsc 0, eslint 0 errors + 1 old warning, Denver 3082, UTC 3072 + 10 skipped, prisma valid, build 0); every commit inside its boundary; dashboard tile, PlannedTodayCard, PlanItemRow unchanged; kid, device, deactivated and junk saves all refused; C1 mutation caught. BLOCKER: Big list on Today offers "Skip today" on an hours habit, which the server always refuses ("That habit tracks hours."); fix in `habitSkipActions` (no actions for an hours row). Notes: settings revert after a failed-then-successful quick tap (Fury's note a); `saveHabitLook` checks the target by hand rather than through `householdPeople.ts`; a week-skipped hours row is a plain box in Big list/Tiles; the button's label hides the note, stars and hours bar from screen readers, and a progressbar sits inside a button; Tiles on Today cannot skip or undo a skip (Bryce's point 6, for his phone check); `habitSkipActions.tsx` is camelCase in components; untracked `.agents/`, `.codex/` (not this mission's; Codex agent mirrors, left alone, never staged) and Strange's harness. |
| 1 (C1 to C3c) | Captain | BLOCKED | 6 | Schema and DESIGN.md size flags confirmed exempt; `loadHouseholdLooks` goes through `householdPeople.ts`; page guard, loading, `"use server"` exports, `revalidatePath`, type-only client imports, `HabitPictureSquare` home and grid literals all fine. BLOCKERs: (1) `habitLook.ts` imports `../habitsRead` (habits.md "The habit engine": no top-level `habits*.ts` imports): move `habitLookNote` to a new top-level `src/lib/habitLookNote.ts` taking `HabitRowView` from `./habitsToday`; (2) `canChangeHabitLook` tests `role === "device"` inline (STRUCTURE.md "Tablet rules have one home"): add `tabletMayChangeHabitLooks` to `tabletRules.ts`, use it there and for the Tablet's Settings row; use `MANAGER_ROLES`; (3) `saveHabitLook` hand-copies the household-person filter ("One household people rule"): use `loadHouseholdPersonRole`; (4) `PICTURE_SIDE_REM` has no caller (dormant-export rule): delete it, point docs at `SQUARE_CLASSES`; (5) STRUCTURE.md lacks the "Habits look" headline and pointer, and the habits.md size trend; (6) habits.md line 130 ("`FamilyHabitRow` is the only family row") and lines 277-278 (removed tall cards) contradict the new section. Notes: `FamilyHabitRow` meta repeats `habitLookNote`'s order and "Carried over" is a literal in 3 places; "kids change no look" restated on two pages; `HabitLookSettings` receives `role` it never reads; `CheckDrawing` repeats `LogButton`'s circle looks; `habitSkipActions` not recorded in habits.md; unreachable `startingHabitLook("kid")` fallback reads as a choice; device-branch heading literal. |
| 1 (C1 to C3c) | Strange | BLOCKED | 5 | Real components on a temporary page (deleted), 390 / 820 / 1180, light and dark, Text size largest. Passes: 24-in-48 check everywhere (dashboard, LogButton, HoursLogButton, PlanItemRow), squares 56/84/112, done look, excused look, tiles shrink in 220px columns, Settings page matches the mock, accessible names. BLOCKERs: (1) narrow columns: `FamilyHabitRow` List puts picture, title, streak and star on one line, so titles run under the star at 278/220/330px, Big list Large spills a 220px column, iPad Today List Large in four columns runs a tag under the check; (2) open Big list rows and tiles on the phone card (`bg-surface` on `bg-surface`) have no edge while excused ones look like buttons; (3) a read-only item draws the live accent ring (DESIGN.md: a plain marker that is not a button); (4) Big list swipe shows corner wedges (`SwipeActions` clips `rounded-xl`, slide layer `bg-surface`); (5) `bg-star-soft` on the big star chip, which DESIGN.md reserves for the earned reward card (the approved mock shows a soft gold chip: amend DESIGN.md). Notes: stray "·" fragments on 270px List meta lines; no Undo skip from Tiles (point 6); swipe button `surface-2` on `surface-2`; tile check overlaps the picture corner (matches mock); done square blends into done fill; Plans & Goals 24px circle beside 44px step square (centres align). |
| 2 (F1) | Captain | PASS | none | All six pass 1 BLOCKERs resolved as F1 wrote them; the notes F1 took are done; F1 stayed inside its boundary. Notes: name `tabletRules.ts` in habits.md's "never imports" list too (Fury, docs commit); add a dependency line for `habitLookNote.ts` (Fury, docs commit); habits.md 393 lines, consider a `habits-look.md` companion next habits mission; STRUCTURE.md slimming overdue (pre-existing); Tablet block heading literal and camelCase `habitSkipActions.tsx` left for a later touch. |
| 2 (F1) | Vision | PASS | none | Re-ran the Gauntlet at 39dda779 (tsc 0, eslint 0 errors + 1 old warning, Denver 3083, UTC 3073 + 10 skipped, prisma valid, build 0, no collision); F1 inside its boundary, all 16 items as written; `canChangeHabitLook` answers unchanged; `saveHabitLook` refuses the same targets; `CheckCircle` looks identical; only `HabitTodayList` passes `radiusClass`. Notes: (1) mutation (a) is not guarded by any committed test (F1's status corrected; a pure "which skip actions" helper would make it testable, follow-up); (2) quick A-then-B taps where A fails and B succeeds still show the old look until reload (needs a network failure between two quick taps); (3) other `SwipeActions` callers now round the slide layer's right corners mid-swipe; (4) `break-words` does not stop a single very long word overflowing; `HabitRow` list tag now truncates; (5) an empty second line (about 2px) under a family List row with no stars or streak; (6) DESIGN.md `--star-soft` sentence reads as if the chip has a star ring (Fury, docs commit). |
| 2 (F1) | Strange | BLOCKED | 1 | Four of five pass 1 BLOCKERs fixed (phone card edges, read-only marker, swipe corners, star chip). BLOCKER: Whole family iPad columns at 220 to 278px in Big list and Tiles: titles run under the check or past the edge ("Empty the dishwasher" 16px into the check at 278, Big list Large; "dishwasher" overflows a tile at 220 and 240), because the text column is `items-start`/`items-center` so `break-words` never bites. Part 1 mechanical (`max-w-full` on the title and note); part 2 a design call: Bryce chose **A** ("Let's do A", relayed by the planning chat 2026-12-04): below a 20rem column Big list draws the tile shape, one per row. Notes: List at 220 to 256px breaks words mid-word (optional `hyphens-auto`); at the largest Text size words break in narrow columns (pre-existing; scale `FIT_COLUMN_MIN` later); `SwipeActions` default radius now rounds the slide layer for 13 other callers mid-swipe (accepted); `StreakFlame` needs `whitespace-nowrap`; dashboard, CheckMarker and LogButton unchanged. |
| 3 (F2) | Vision | BLOCKED | 1 | Re-ran at 13663c0f: tsc 0, eslint 0 errors + 1 old warning, Denver 3083, UTC 3073 + 10 skipped, prisma valid, build exit 0; boundary clean; `look` container named, Today never switches; built CSS order correct. BLOCKER: the 20rem test measures the `ul` inside the card, not the column, so a 375px phone's Whole family card (ul 313px) and every 330px swipe-strip column (ul 302px) draw tiles, against Bryce's "phones and wider columns don't change". Fix: put `@container/look` on the column itself (the `<section>` in `HabitFamilyColumn`, the outer column `div` in `HabitFamilyWideColumn`), and set the `ul` back to `HABIT_BIG_LIST_CLASSES`. Notes: save-order edge unreachable (Next 16 sends Server Actions one at a time); item 4 correct; two hand-drawn flame copies lack nowrap; 20rem follows Text size. |
| 3 (F2) | Strange | PASS | none | Option A renders as the mock at 220/240/278 in every size; tiles never pass an edge at normal Text size; Today unchanged at 390/820/1180; nowrap and empty line fixed. Notes: same phone 375 and 330 strip finding as Vision; at Largest Text size in 220/240 tiles the now no-wrap streak spills 4 to 13px (optional: wrap `StreakFlame` in `flex max-w-full flex-wrap justify-center` in tiles; better: scale `FIT_COLUMN_MIN` by Text size); narrow-tile check overlaps the picture corner at Largest (accepted shape); List mid-word breaks at 220 to 256 (`hyphens-auto` optional). |
| 4 (F3) | Vision | PASS | none | Bryce OK'd this extra pass (2026-12-05). Gauntlet re-run at c48150bf: tsc 0, eslint 0 errors + 1 old warning, Denver 3083, UTC 3073 + 10 skipped, prisma valid, build exit 0; boundary clean; `@container/look` only on the iPad column root; phones and Today cannot switch; 330 strip stays rows at default Text size; docs match. Notes: from about 104% Text size a 330 strip column switches (20rem grows with Text size; ties to scaling `FIT_COLUMN_MIN`); F3 wording fixed by Fury. |
| 4 (F3) | Strange | PASS | none | Spot check: phone card at 375 and 390 stays rows; 330 strip stays rows (12px clear of the check); 220 and 278 Big list one tile per row at normal and Largest; Tiles fine at normal; Today at 390 unchanged. NOTE: the F3 streak wrapper in tiles does nothing (one unbreakable child), so the Largest Text size spill in 220 to 278 tiles remains (4 to 16px); follow-up in status.md. |

### F1 - pass 1 fixes (Vision 1, Captain 6, Strange 5 BLOCKERs, chosen NOTEs)

- **Status:** DONE (Stark: eslint 0 errors, Denver 3083, UTC 3073 + 10 skipped, mutation (b) caught by committed tests; mutation (a), the hours skip guard, was caught only by a scratch test outside the repo (`habitSkipActions` is a component file outside the test glob, so no committed test guards it; correction after Vision pass 2); the one `"Carried over"` grep hit is the constant itself. Whole-project tsc failed only on a stale gitignored `.next/dev` type file naming Strange's deleted harness; Fury removed `.next/dev`, tsc 0. Preflight: DESIGN.md and STRUCTURE.md size flags, Markdown exempt)
- **Objective:** fix every pass 1 BLOCKER and the cheap NOTEs Fury chose,
  with no change to what Bryce approved.
- **Boundaries:**
  - May touch: `src/components/habitSkipActions.tsx`,
    `src/lib/habits/habitLook.ts`, `src/lib/habits/habitLook.test.ts`, new
    `src/lib/habitLookNote.ts`, new `src/lib/habitLookNote.test.ts`,
    `src/lib/tabletRules.ts`, `src/lib/tabletRules.test.ts`,
    `src/lib/habitVocabulary.ts` (one new label only),
    `src/lib/habitsStatsRead.ts` (the look fallback line only),
    `src/app/actions/habitLook.ts`, `src/app/(app)/settings/page.tsx`,
    `src/app/(app)/settings/habits-look/page.tsx`,
    `src/components/HabitLookSettings.tsx`, `src/components/HabitLookItem.tsx`,
    `src/components/HabitPicture.tsx`, `src/components/LogButton.tsx`,
    `src/components/HabitFamilyColumn.tsx`, `src/components/HabitRow.tsx`,
    `src/components/SwipeActions.tsx` (one optional prop only),
    `src/components/HabitTodayList.tsx`, `DESIGN.md`, `STRUCTURE.md`,
    `docs/structure/habits.md`.
  - Must not touch: `prisma/`, `package.json`, the dashboard files
    (`HabitsTile.tsx`, `PlannedTodayCard.tsx`, `PlanItemRow.tsx`), every
    other `SwipeActions` caller, `src/lib/habitsRead.ts`,
    `src/lib/habitsToday.ts`, `src/lib/householdPeople.ts`.
- **What to fix:**
  1. **(Vision B)** `habitSkipActions`: add `hours` to its `Pick`, and the
     first guard becomes `if (readOnly || row.hours) return [];` with "an
     hours row has no skip (decision 189)" in the doc comment.
  2. **(Captain B1)** Move `habitLookNote` and `HabitLookNoteRow` out of
     `habits/habitLook.ts` into new pure top-level `src/lib/habitLookNote.ts`,
     typed from `./habitsToday` (`HabitRowView`), labels from
     `./habitVocabulary`; move its tests into `src/lib/habitLookNote.test.ts`
     (inside the `src/lib/*.test.ts` glob). `HabitLookItem` imports it from
     there. `habitLook.ts` then imports nothing view-shaped.
  3. **(Captain note)** Add `CARRIED_OVER_LABEL = "Carried over"` to
     `habitVocabulary.ts` beside `SKIPPED_TODAY_LABEL`; use it in
     `habitLookNote.ts`, `HabitFamilyColumn.tsx` and `HabitRow.tsx` (every
     "Carried over" literal in `src/`; tests may keep the literal).
  4. **(Captain B2)** `tabletRules.ts`: `tabletMayChangeHabitLooks(role:
     Role): boolean` (true for `device`; doc: Bryce, plan question 3,
     2026-12-04: the Tablet may change anyone's look; easy to tighten here)
     with a test case like its neighbours. `canChangeHabitLook` becomes:
     target a device → false; `MANAGER_ROLES.includes(actor.role) ||
     tabletMayChangeHabitLooks(actor.role)` → true; else self and not a kid.
     The existing table tests must still pass unchanged. `settings/page.tsx`
     shows the Tablet's Habits look block with
     `tabletMayChangeHabitLooks(user.role)` instead of `user.isDevice`,
     like the `tabletMayChangeWallTablet` block in the same file.
  5. **(Captain B3)** `saveHabitLook`: replace the hand-written target
     lookup with `loadHouseholdPersonRole(personId)` (null → refused), then
     `canChangeHabitLook(actor, { id: personId, role })`. Same results for
     missing, deactivated and device targets.
  6. **(Captain B4)** Delete `PICTURE_SIDE_REM`; fix the comment in
     `HabitPicture.tsx` to say the three sizes (3.5, 5.25, 7 rem) live in its
     `SQUARE_CLASSES`.
  7. **(Captain note)** The Habits look page passes `HabitLookSettings` only
     `{ id, displayName, avatarColor, look }` per person (no `role`); the
     component's prop type says so. `habitsStatsRead.ts`: the unreachable
     fallback becomes `startingHabitLook("parent")` with a one-line comment
     that it cannot happen (ids come from the same query).
  8. **(Vision note a)** `HabitLookSettings`: keep a second map of
     confirmed (last saved) looks; on `ok` set the person's confirmed look
     to what was sent; on an error put back the confirmed look, not the
     tap-time snapshot.
  9. **(Strange B3, Captain note)** `LogButton.tsx` exports one decorative
     `CheckCircle({ state: "open" | "done" | "skipped" | "plain" })`
     drawing the 24px circle (`aria-hidden`): open = live accent ring, done
     = filled accent with Check 14, skipped = dashed SkipForward 14, plain
     = `border-2 border-line-strong` (CheckMarker's not-done look).
     `LogButton`, `CheckMarker` and the skipped marker use it (their DOM
     and classes otherwise unchanged); `HabitLookItem`'s local
     `CheckDrawing` is replaced by it, drawing `plain` (or done) whenever
     the item is not a button. Keep the hours Plus: an open hours item
     that is a button shows the open circle with Plus 14 (add an optional
     `plus` flag).
  10. **(Strange B2)** `HabitLookItem` surfaces: open `bg-surface ring-1
      ring-inset ring-line`; excused-not-done `bg-surface-2 ring-1
      ring-inset ring-line`; done unchanged (`bg-accent-soft ring-3
      ring-inset ring-accent`).
  11. **(Strange B1, narrow columns)**
      - `HabitPictureSquare` fixed (non-fill) squares shrink in narrow
        rows: each size is `w-<side> max-w-[38%] aspect-square shrink-0`
        with no fixed height (whole literals, e.g. `w-14 max-w-[38%]`,
        `w-[5.25rem] max-w-[38%]`, `w-28 max-w-[38%]`), so a 220px column
        caps the square near 80px. Tiles' `fill` stays as is.
      - `FamilyHabitRow` with `pictureSize`: the streak and the star chip
        move under the title (the title column is `flex min-w-0 flex-1
        flex-col`, a second line holds streak and stars, like `HabitRow`);
        the title is `break-words`. Without `pictureSize` nothing moves.
      - `HabitRow` "list": the title and its tags wrap inside `min-w-0
        flex-1`, the title `break-words`, so a tag never runs under the
        check.
      - `HabitLookItem` Big list: the text column `min-w-0 flex-1`, title
        `break-words`, so nothing spills a 205px column.
  12. **(Strange B4)** `SwipeActions` gets an optional `radiusClass`
      (default `"rounded-xl"`, a whole class string) applied to the outer
      clip and the slide layer; the slide layer gets the same radius.
      `HabitTodayList` passes `"rounded-3xl"` for Big list rows. Every other
      caller is untouched and renders as before.
  13. **(Vision note)** `HabitLookItem` button: `aria-describedby` points at
      an id (`useId`) on the note-and-stars text, so a screen reader hears
      "2 of 4 this week, 1 star"; the hours `ProgressBar` inside a button is
      wrapped `aria-hidden` (its text is already the note).
  14. **(Strange B5)** `DESIGN.md` line 381 (`--star-soft`): add the second
      job, "and the big star chip on a Habits look item (mission 119,
      Bryce's approved mock 2026-12-04)". Nothing else may use it.
  15. **(Captain B5)** `STRUCTURE.md`: after the "Habit pictures
      (mission-118)" headline, add:
      "- **Habits look (mission-119).** `habits/habitLook.ts` is the only
      home of the look vocabulary (layouts, picture sizes, words), the
      starting looks and `canChangeHabitLook`; `actions/habitLook.ts`'s
      `saveHabitLook` is the only write; `HabitLookItem.tsx` the only Big
      list and Tiles drawing. A second layout or size list, or a second
      save path, is a BLOCKER.
        (Rules: docs/structure/habits.md, \"Habits look\".)"
      and at the end of the companion size trend sentence (after "2026-12-04
      (mission-118) `habits.md` 357 (was 332).") add "2026-12-04
      (mission-119) `habits.md` N (was 357)." with N measured by `wc -l`
      after step 16.
  16. **(Captain B6 and notes)** `docs/structure/habits.md`:
      - line 130's "`FamilyHabitRow` is the only family row" becomes
        "`FamilyHabitRow` is the only List-look family row; the Big list and
        Tiles looks draw through `HabitLookItem` (see "Habits look")".
      - lines 277-278's "`HabitRow layout="auto"` and `FamilyHabitRow
        layout="card"` are the only tall cards." becomes "The tall cards
        (`HabitRow layout="auto"`, `FamilyHabitRow layout="card"`) were
        removed in mission-119; each person's Habits look decides a row's
        shape (see "Habits look")."
      - "The habit engine" import list gains `tabletRules.ts` (for
        `habitLook.ts`).
      - the "Habits look" section: `habitLookNote` now lives in
        `src/lib/habitLookNote.ts`; the sizes live in `HabitPicture.tsx`'s
        `SQUARE_CLASSES`; `habitSkipActions.tsx` is the only builder of a
        Today row's swipe actions (List and Big list; none for hours rows);
        `CheckCircle` in `LogButton.tsx` is the one 24px circle drawing;
        `FamilyHabitRow` keeps its own one-line meta because it shows the
        hours bar itself (why it does not call `habitLookNote`); and
        "kids change no look" is decided only by `canChangeHabitLook` (the
        two page checks are shortcuts of it).
- **Danger:** no database commands, no dev server, no seed or reset. Stage
  nothing, commit nothing.
- **Verification:** `npx tsc --noEmit` (0); `npx eslint .` (0 errors);
  `npm test` (all pass); the `TZ=UTC` direct run (all pass); `grep -rn
  '"Carried over"' src --include=*.tsx --include=*.ts | grep -v test`
  (no hits); `grep -rn "PICTURE_SIDE_REM\|habitsRead" src/lib/habits/habitLook.ts src/lib/habitLookNote.ts`
  (no hits); `grep -n 'role === "device"' src/lib/habits/habitLook.ts`
  (only the target test); `wc -l` of every touched component.
- **Evidence required:** `git diff --stat`; command tails with counts; two
  mutation checks: (a) drop the `row.hours` guard in `habitSkipActions`
  and show a test catching it (add a small test in a pure file if needed:
  e.g. move the "which actions" decision into `habitLookNote.ts`'s
  neighbour only if natural; otherwise say why it is untestable without
  React), (b) make `tabletMayChangeHabitLooks` return false and show the
  failing test; restore both.
- **Done criteria:** Vision, Captain and Strange pass 2.

### F2 - pass 2 fixes (Strange 1 BLOCKER, Bryce's option A, chosen NOTEs)

- **Status:** DONE (Stark: tsc 0, eslint 0 errors + 1 old warning, Denver 3083, UTC 3073 + 10 skipped, build reached the route table; built CSS holds `@container look not (min-width:20rem)` with every `/look` variant; no test added (test files out of bounds). Known edge left: if the latest save fails before an older one succeeds, the screen shows the older confirmed look until the next tap. Preflight: DESIGN.md size flag only, Markdown exempt)
- **Objective:** make Big list and Tiles fit narrow Whole family iPad
  columns the way Bryce chose (option A, "Let's do A", 2026-12-04), and fix
  the small notes below, with no change on phones, Today or wide columns.
- **Boundaries:**
  - May touch: `src/components/HabitLookItem.tsx`,
    `src/components/HabitPicture.tsx` (one optional class prop or flag on
    `HabitPictureSquare` only), `src/components/HabitFamilyColumn.tsx`,
    `src/components/HabitFamilyWideColumn.tsx`,
    `src/components/HabitRow.tsx` (`StreakFlame` class only),
    `src/components/HabitLookSettings.tsx`, `src/lib/gridClasses.ts`,
    `DESIGN.md`, `docs/structure/habits.md`.
  - Must not touch: `prisma/`, `package.json`, `src/lib/habits/`,
    `src/app/`, `HabitTodayList.tsx`, `HabitsDayView.tsx`, the dashboard
    files, `SwipeActions.tsx`, `LogButton.tsx`, every test file.
- **What to fix:**
  1. **Option A.** In Whole family only, the Big list `ul` in both
     `HabitFamilyColumn.tsx` and `HabitFamilyWideColumn.tsx` becomes a
     NAMED container (`@container/look`, a whole class string, ideally a
     new constant in `gridClasses.ts` beside `HABIT_BIG_LIST_CLASSES`).
     `HabitLookItem`'s bigList shape gains `@max-[20rem]/look:` variants so
     that below 20rem it draws the tile shape: column, centred text,
     picture on top at the person's chosen size (not squeezed by the 38%
     cap; full width allowed), name under it, the 48px check box absolute
     at the top right like a tile. Because the container is named, Today
     (no `look` container) and phones never change. Prove the variant
     compiles: grep the built CSS (or `npx @tailwindcss/cli` on the file)
     for the generated `@container look (width < 20rem)` rule.
  2. **Overflow.** The title and note spans in `HabitLookItem` get
     `max-w-full` and wrap long words (`wrap-anywhere` or
     `[overflow-wrap:anywhere]`) so no word runs past a tile or under the
     check. Tiles stay two across (Bryce approved that); a long single
     word may break inside a 220px column's tile, which is accepted.
  3. **`StreakFlame`** gets `whitespace-nowrap` (Strange note).
  4. **Empty line** (Vision note 5): `FamilyHabitRow`'s second line under
     the title renders only when there is a streak to show or at least one
     star (today `starChip` is a truthy element even when `StarChip` draws
     nothing); no 2px gap under a row with neither.
  5. **Settings race** (Vision note 2): in `HabitLookSettings`, number each
     person's saves; a reply that is not the latest for that person never
     changes what is shown, except that a success still updates
     `confirmed`; a failure of the latest save shows `confirmed`. So taps
     A then B, with A failing and B succeeding, end showing B.
  6. **Docs:** DESIGN.md's Whole family looks paragraph and habits.md's
     "Habits look" section each gain one line: below a 20rem Whole family
     column, Big list draws one tile per row (Bryce's option A); the
     `look` container is named so Today never switches.
- **Danger:** no database commands, no dev server, no seed or reset. Stage
  nothing, commit nothing.
- **Verification:** `npx tsc --noEmit` (0); `npx eslint .` (0 errors);
  `npm test` (all pass); the `TZ=UTC` direct run (all pass); `npx next
  build` then `git checkout -- AGENTS.md` (build 0; show the generated
  container rule from `.next` CSS); `wc -l` of every touched component.
- **Evidence required:** `git diff --stat`; command tails with counts; the
  grep showing the `look` container rule and the `@max-[20rem]/look`
  classes; for item 5, the reasoning step by step for the A-fails,
  B-succeeds order and the B-fails, A-succeeds order.
- **Done criteria:** Strange pass 3 (narrow columns 220, 240, 278 and 330
  in Big list Small/Medium/Large and Tiles; phone and Today unchanged) and
  Vision on F2.

### F3 - put the `look` container on the column (Vision pass 3 BLOCKER)

- **Status:** DONE (Stark: tsc 0, eslint 0 errors + 1 old warning, Denver 3083, UTC 3073 + 10 skipped, build exit 0. Stark flagged that a container query measures the content box, so the padded phone card would measure 313px at 375 and still switch; Fury removed `@container/look` from the stacked `section` (phones never switch, Bryce's words) and corrected DESIGN.md and habits.md. `@container/look` now lives only on `HabitFamilyWideColumn`'s root.)
- **Boundaries:** may touch `src/components/HabitFamilyColumn.tsx`,
  `src/components/HabitFamilyWideColumn.tsx`, `src/components/HabitLookItem.tsx`
  (the tiles streak wrapper only), `src/lib/gridClasses.ts`, `DESIGN.md`,
  `docs/structure/habits.md` (wording only, if they name the `ul`). Must not
  touch everything else.
- **Verification:** tsc 0, eslint 0 errors, `npm test`, the `TZ=UTC` run,
  `npx next build` exit 0 then `git checkout -- AGENTS.md`; grep shows
  `@container/look` only on the iPad column root (superseded plan said two roots; see Status).
- **Fix:** `@container/look` moves from the Big list `ul` to the iPad column root in `HabitFamilyWideColumn.tsx` (the first plan also put it on the phone card's `section`; dropped, see Status); the `ul` goes back to `HABIT_BIG_LIST_CLASSES`; delete or rename `HABIT_BIG_LIST_FAMILY_CLASSES` so the comment is true; in tiles wrap `StreakFlame` in `flex max-w-full flex-wrap justify-center` (Strange note). Fury checked: no unnamed `@min-`/`@max-` container classes live inside either column, so the new container changes nothing else.
- **Then:** Vision pass 4 (if allowed), Strange spot check at 375 phone and a 330 strip column (should stay rows), Gauntlet, push, PR, merge, deploy check, status.md phone check, Delivery, recordcheck, CLAUDE.md status, offer PR 2.

## Delivery

- **Shipped:** PR 208 (https://github.com/brycemarsh6/family-hub/pull/208) from branch
  `claude/habits-look-pr3`, merged under the standing rule that merges no
  longer wait for Bryce once every gate passes and the Gauntlet is green.
  Merged 2026-12-05 17:05 UTC as e47a5c49. GitHub returned a 502 during
  the merge and Vercel's webhook never arrived (no status on the merge
  commit, no build after 11 minutes). Bryce OK'd a manual deploy ("yes
  deploy it", relayed by the planning chat); Fury created the production
  deployment of `main` at e47a5c49 through Vercel (dpl_HaT4j1sECLNJTjxaBEi5dcDW771o),
  READY at 17:16 UTC and aliased to the family's domain. Its build log
  shows `Applying migration 20261205000000_habit_look` on the production
  database before `next build`, and the route table lists
  `/settings/habits-look`.
- **Gates:** Captain PASS (pass 2); Vision PASS on pass 4 (pass 3 BLOCKED on
  the container width; Bryce OK'd a 4th pass, 2026-12-05); Strange PASS on
  pass 3 plus an F3 spot check. Fix batches: F1, F2 (Bryce's option A for
  narrow columns, "Let's do A"), F3.
- **Migration:** additive, two `ADD COLUMN ... TEXT` on `UserPreferences`,
  applied to the dev branch with `prisma migrate deploy` after checking the
  host; production gets it from Vercel's build hook on merge.
- **Test data:** none created. Strange's harness pages were unauthenticated,
  rendered fixtures only, and were deleted each time.
- **Bryce's checks:** top of `.avengers/status.md`, "Habits look (habit
  pictures PR 3, mission 119)".
- **Deliberate leftovers:** "Habits look follow-ups (mission 119 gate
  NOTEs)" in `.avengers/status.md`. Note: the F3 tiles streak wrapper is a
  no-op (Strange); F3 did not fix the Largest Text size streak spill.
- **Next:** PR 2, "Pick a picture", in its own chat and worktree.
