# Mission 122: Celebration sizes (habit pictures PR 4)

**Project:** family-hub (Marshee)
**Status:** DELIVERING
**Started:** 2026-12-05 · **Updated:** 2026-12-05
**Branch:** `claude/celebration-sizes-pr4` (from `main` at 195fca7c)

## Brief

- **Goal:** each person gets a "Celebration when done" choice, Big / Small /
  Off, on the Habits look page. Small is today's star flight. Big adds
  confetti, a big star, "+N" and the star bank bump on each check. Off is
  today's `celebrations = false`, so the old switch and the new choice stay
  one setting. The celebration follows the person whose habit was checked,
  including on Whole family on the tablet and on a parent's phone. Reduce
  Motion always wins.
- **Plan:** `.avengers/plans/habit-pictures-v1.md` (PR 4; Decisions 3 and 6;
  "The celebration"; plan question 4: kids Big, adults Small).
- **Mock:** https://claude.ai/artifact/3LQkAUtCdJRmHa8Hr5vGxz, boards "PR 4:
  Celebration sizes" and "PR 4: Where the choice lives in Settings", plus the
  approved "Settings: Habits look (per person)" and the Big celebration in
  "Whole family (iPad landscape)".
- **Done means:**
  - `UserPreferences.celebrationSize` (nullable text, additive migration),
    repaired to the person's starting size; Off stays `celebrations = false`.
  - The Habits look page has the Celebration row; the same "who may change
    it" rule as the look (`canChangeHabitLook`); the old switch is gone.
  - Checking a habit plays the checked person's size; Reduce Motion wins.
  - Gauntlet passes; Vision, Strange (and Captain if the diff is large) pass;
    PR merged; production deploy READY; Bryce's phone check in
    `.avengers/status.md`.
- **Out of scope:** dashboard widget pictures, chore chart, Report, stats
  (PR 5); the picture matcher and picker files (mission 121 is in them).

## Questions sent to Bryce (2026-12-05, via the planning chat)

My recommendation in brackets; answers recorded below when they come.

1. Big all at once in 2 seconds, or big star first then the flight (about 3 s)? [All at once]
2. Big over that person's column on iPad Whole family; middle of the screen on a phone or own Today. [Yes]
3. "Great job, Ledger!" under the +N. [Yes]
4. A 0-star habit: Big shows confetti and "Great job" only. [Yes]
5. Small stays today's flight; help line "The stars fly to the star bank." [Yes]
6. Reduce Motion: Big shows a still card for 2 s; Small just changes the number. [Yes]
7. Old switch removed; off stays Off, others start kids Big, adults Small; kids can't change their own. [Yes]
8. Tablet keeps its own switch as a master Off. [Yes]
9. Together chore: own size per column; on a phone the biggest plays and names everyone. [Yes]
10. End-of-day "all done" confetti stays for Big and Small, gone on Off. [Yes]

**Answers:** Bryce, relayed by the planning chat 2026-12-05, quoted exactly: "all yes". All ten as written above.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev runs on the Neon `dev` branch, a real snapshot of family data.
  If a `DATABASE_URL` host is not the dev endpoint, stop.
- Never `npm run db:seed` / `db:reset`; no clean/reset script for `User`.
- Migration additive only; SQL reviewed before it is applied. Gates never
  save anything on the dev branch.
- No direct push to `main`. Branch, PR, Gauntlet green, merge.
- Never `git add -A` / `git add .`; stage by path, then `git show --stat HEAD`.
- A `next build` rewrites AGENTS.md: `git checkout -- AGENTS.md` after it.
- Stay out of mission 121's matcher and picker files.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npx prisma validate`
- `npm run build` (then `git checkout -- AGENTS.md`)

## Assembled

- Banner: the star flight and preference plumbing span many files.
- Stark + Vision (always).
- Strange: the celebration is all visible.
- Captain: a migration and changes across layout, settings and motion code.

## Handoff log

- 2026-12-05: mission opened. Two boards and an orange question sticky added
  to the mock; 10 questions sent to the planning chat. Banner dispatched.
  No build until Bryce answers.
- 2026-12-05: Banner's brief back. Fury's notes for the contracts:
  - Payments are keyed by the paid person's userId (`starDiff.ts:50`), so
    `fly` can look up each paid person's size. Hours rows and 0-star checks
    never fly today (`HabitsTile.tsx:38`, `HabitFamilyView.tsx:98-101`;
    payments `{}`), so question 4 (0-star Big) needs a new "checked" signal,
    not just payments.
  - Today `celebrations` is the VIEWER's only (`dal.ts:87`,
    `layout.tsx:123`). Plan: one household reader in `householdPeople.ts`
    beside `loadHouseholdLooks` returning userId -> big|small|off, called once
    in the layout, passed to `StarFlightLayer`; a device viewer with its own
    `celebrations = false` turns everyone off (question 8).
  - Kids see the Celebrations switch today (`settings/page.tsx:239-240`, no
    kid gate); question 7 covers removing it.
  - Whole family columns carry `data-family-person={id}` on both layouts
    (`HabitFamilyColumn.tsx:181`, `HabitFamilyWideColumn.tsx:55-58`); the
    Big overlay finds the visible one like `bankPoint` does.
  - Bank bump can key off `useStarLanding(userId)` in `StarBank.tsx`.
  - Docs to reword: DESIGN.md 443-465, rewards.md 271-300 (the "only client
    entry" rule), habits.md 385-424, STRUCTURE.md 791-795 and 876-881
    (`HabitConfetti`'s direct `matchMedia` read is listed debt: fix on touch).
  - `rewardVocabulary.ts` is 374 lines (over the 350 soft cap): new words go
    in `habitLook.ts`'s words, not there.

- 2026-12-05: C1 DONE and committed. `npm ci` in this worktree (it had no
  `node_modules`). Fury checked the `DATABASE_URL` host is the dev branch
  (`ep-hidden-pine-a6ajzk11-pooler`), copied the main checkout's `.env`
  (gitignored) and applied the one-line migration there with `prisma migrate
  deploy`. C2 and C3 dispatched in parallel (disjoint files).
- 2026-12-05: C2 and C3 DONE and committed; Fury's docs commit. Vision and
  Captain pass 1: both BLOCKED (see Gate log). F1 written: Stark fixes the
  code, Fury fixed the docs. Strange runs after F1.

## Contracts

Order: C1, then C2 and C3 in parallel (disjoint files), then Fury's docs
commit (DESIGN.md, STRUCTURE.md, rewards.md, habits.md).

### C1 - the celebration's data, rules and save

- **Status:** DONE (Stark: prisma valid, eslint 0, Denver 3096 pass, UTC 3086 + 10 skipped, mutation caught by "toHabitLook: the celebration is repaired from the old switch and the saved size". His tsc showed 8 missing-module errors: this worktree had no `node_modules` and borrowed the main checkout's stale one. Fury ran `npm ci` and `prisma generate` here, tsc 0. Fury read the diff and committed.)
- **Objective:** store each person's celebration size beside their Habits
  look, repair it by role, and save it through the one look save, with no
  screen change yet.
- **Boundaries:**
  - May touch: `prisma/schema.prisma` (the `UserPreferences` model only),
    new `prisma/migrations/20261206000000_celebration_size/migration.sql`,
    `src/lib/habits/habitLook.ts`, `src/lib/habits/habitLook.test.ts`,
    `src/lib/householdPeople.ts` (`loadHouseholdLooks`'s select only),
    `src/lib/dal.ts` (the preferences select only),
    `src/lib/habitsStatsRead.ts` (the preferences select at line 169 only),
    `src/app/actions/habitLook.ts`, `src/components/HabitLookSettings.tsx`
    (the one `saveHabitLook(...)` call only: pass `next.celebration`),
    test fixtures that build a `HabitLook` or `FamilyPerson` (add the field,
    nothing else).
  - Must not touch: every other file in `src/components/` and
    `src/app/(app)/`, `src/app/actions/preferences.ts`,
    `src/lib/rewardVocabulary.ts`, `src/lib/habitVocabulary.ts`, the picture
    matcher and picker files (`habitPictures.ts`, `pictureFor.ts`,
    `HabitPicture*.tsx`), `DESIGN.md`, `STRUCTURE.md`, docs, `package.json`.
- **What to build:**
  1. Schema: in `UserPreferences`, after `habitPictureSize`,
     `celebrationSize String?` with a `///` comment: "Celebration when done"
     (mission 122): "big" or "small" as text; Off is `celebrations = false`
     (one setting, not two). Null = the person's starting size;
     `toHabitLook` repairs anything odd. Reword the `celebrations` comment:
     off means this person's checks play no celebration (Off); on a device
     login it is the tablet's master Off.
  2. Migration SQL by hand, exactly one line:
     `ALTER TABLE "UserPreferences" ADD COLUMN "celebrationSize" TEXT;`
  3. `habitLook.ts`:
     - `CELEBRATION_SIZES = ["big", "small", "off"] as const`,
       `CelebrationSize`, `CELEBRATION_SIZE_LABELS` = Big / Small / Off.
     - `HabitLook` gains `celebration: CelebrationSize`.
       `startingHabitLook`: kid `celebration: "big"`, others `"small"`.
     - `toHabitLook(stored, role)`: `stored` also takes
       `celebrations?: boolean | null` and `celebrationSize?: string | null`.
       `celebrations === false` gives "off"; otherwise "big" or "small" when
       `celebrationSize` is exactly one of those; otherwise the role's
       starting size. (So anyone who had the old switch off reads Off;
       question 7.)
     - `celebrationColumns(size: CelebrationSize): { celebrations: boolean;
       celebrationSize?: "big" | "small" }`: off gives `{ celebrations: false
       }` (leaves the old size alone so turning it back on restores it);
       big/small give `{ celebrations: true, celebrationSize: size }`.
     - `biggestCelebration(sizes: readonly CelebrationSize[]):
       CelebrationSize`: big over small over off; an empty list is "off"
       (question 9: on one spot the biggest plays).
     - `greatJobLine(names: readonly string[]): string`: "Great job,
       Ledger!", "Great job, Ledger and Emily!", "Great job, Ledger, Emily
       and Bryce!"; an empty list gives "Great job!".
     - `HABIT_LOOK_WORDS` gains `celebration: "Celebration when done"` and
       `rowHelp` becomes "Layout, picture size and celebration for each
       person". New `CELEBRATION_HELP: Record<CelebrationSize, string>`:
       big "Confetti, a big star and the stars earned, then the stars fly to
       the star bank.", small "The stars fly to the star bank.", off "Just the
       green check." (Bryce approved, mock board "PR 4: Where the choice lives
       in Settings", 2026-12-05.)
  4. Tests in `habitLook.test.ts`: starting sizes for all four roles; the
     `toHabitLook` celebration repair table (celebrations false with any
     size is off; true + big; true + small; true + "off"/junk/null falls to
     the role's start; whole `stored` null); `celebrationColumns` for all
     three; `biggestCelebration` (each order, empty); `greatJobLine` for 0,
     1, 2, 3 names. Existing tests keep passing (update their expected looks
     for the new field only).
  5. Selects: `dal.ts` preferences select adds `celebrationSize: true`
     (`celebrations` is already there); `loadHouseholdLooks` and
     `habitsStatsRead.ts:169` select `celebrations: true,
     celebrationSize: true` too, so every `look` tells the truth.
  6. `saveHabitLook(personId, layout, pictureSize, celebration)`: the fourth
     value strict like the others (an exact member of `CELEBRATION_SIZES`,
     else the same "That isn't a valid choice." error, nothing saved); the
     upsert writes `habitLayout`, `habitPictureSize` and
     `...celebrationColumns(choice)` in both `create` and `update`; after
     the two existing `revalidatePath` calls add `revalidatePath("/",
     "layout")` (the layout reads everyone's size, C3). Update the header
     comment.
- **Danger:** no database commands at all (`migrate dev`, `migrate deploy`,
  `migrate reset`, `db push`, seed, any `db:*` script). `npx prisma
  generate` and `npx prisma validate` are fine. Stage nothing, commit
  nothing.
- **Verification:** `npx prisma generate`; `npx prisma validate`; `npx tsc
  --noEmit` (0); `npx eslint .` (0 errors); `npm test` (all pass); the
  `TZ=UTC` direct run (all pass); mutation: change `toHabitLook` so
  `celebrations === false` is ignored, show a test fails, put it back.
- **Evidence:** each command's tail; the migration file; the diff stat; the
  mutation's failing test name.
- **Done:** all of the above, and `git diff --stat` shows only may-touch
  files.

### C2 - Settings: the Celebration row, the old switch goes

- **Status:** DONE (Stark: tsc 0, eslint 0 errors + 1 old warning, Denver 3096 pass; no `saveCelebrations`/`deviceRefused` left; `useCelebrations` only in C3's files. Fury read the diff and committed.)
- **Objective:** the Habits look page gets "Celebration when done"; the old
  per-login Celebrations switch and its save go; the Tablet's switch is
  reworded as the tablet's master Off (questions 5, 7, 8).
- **Boundaries:**
  - May touch: `src/components/HabitLookSettings.tsx`,
    `src/app/(app)/settings/habits-look/page.tsx`,
    `src/components/HabitsChoresSettings.tsx`,
    `src/app/(app)/settings/page.tsx` (the `HabitsChoresSettings` props
    only), `src/app/actions/preferences.ts` (delete `saveCelebrations`
    only), `src/lib/rewardVocabulary.ts` (`CELEBRATIONS_WORDS` only),
    `src/components/TabletCelebrationsSetting.tsx` (doc comment only).
  - Must not touch: everything C3 touches (`StarFlightLayer.tsx`,
    `StarBank.tsx`, `HabitConfetti.tsx`, `layout.tsx`, `starFlights.ts`,
    `starMotion.ts`, `HabitsTile.tsx`, `HabitFamilyView.tsx`,
    `HabitTodayList.tsx`, `globals.css`), `src/lib/habits/habitLook.ts`
    (C1's; read it), `prisma/`, docs, the picture matcher and picker files.
- **What to build:**
  1. `HabitLookSettings`: after Picture size, a third segmented control
     labelled `HABIT_LOOK_WORDS.celebration` with `CELEBRATION_SIZES` /
     `CELEBRATION_SIZE_LABELS` (Big, Small, Off in that order), built exactly
     like the other two, and under it a `text-sm text-muted` line
     `CELEBRATION_HELP[look.celebration]`. A tap saves the whole look through
     `saveHabitLook(id, layout, pictureSize, celebration)` with the same
     optimistic and confirmed-look handling the other two use. The Preview
     is unchanged.
  2. The habits-look page passes `look` as today (it now carries
     `celebration`); fix the prop type only if needed.
  3. `HabitsChoresSettings`: delete the Celebrations row, its error line,
     `toggleCelebrations`, its state and the `celebrations` prop and the
     `saveCelebrations` import; `settings/page.tsx` stops passing it.
  4. `preferences.ts`: delete `saveCelebrations` (no caller is left; grep
     proves it). `saveTabletCelebrations` is untouched.
  5. `CELEBRATIONS_WORDS`: `title` "Celebrations on this tablet", `sub`
     "Off quiets everyone's celebrations on the tablet" (Bryce approved,
     mock, 2026-12-05); delete `deviceRefused` if grep shows no caller after
     step 4. Update `TabletCelebrationsSetting`'s doc comment: the tablet's
     master Off, each person's own choice plays when it is on.
- **Danger:** no database commands, no dev server. Stage nothing, commit
  nothing.
- **Verification:** `npx tsc --noEmit` (0); `npx eslint .` (0 errors);
  `npm test`; `grep -rn "saveCelebrations\|useCelebrations" src` (only C3's
  files may still name `useCelebrations`); `git diff --stat`.
- **Evidence:** command tails, grep output, diff stat.
- **Done:** the above, inside the boundary.

### C3 - the celebration plays per person

- **Status:** DONE (Stark: tsc 0, eslint 0 errors + 1 old warning, Denver 3111, UTC 3101 + 10 skipped, mutation caught by "celebrationPlan: a 0-star check still plays Big but flies nothing"; not viewed on screen. Fury read it and committed. Fury's addition: the centred overlay's size is `biggestCelebration(...)` of the people on it, so C1's helper has its caller)
- **Objective:** every check plays the checked person's size (Big, Small,
  Off) wherever it is tapped; Big as Bryce approved; Reduce Motion wins; the
  tablet's own Off silences the tablet.
- **Boundaries:**
  - May touch: `src/components/StarFlightLayer.tsx`, new
    `src/components/BigCelebration.tsx`, `src/components/StarBank.tsx`,
    `src/components/HabitConfetti.tsx`, `src/lib/starFlights.ts`,
    `src/lib/starFlights.test.ts`, `src/lib/rewards/starMotion.ts`,
    `src/lib/rewards/starMotion.test.ts`, `src/components/HabitsTile.tsx`
    (`habitRowTaps` only), `src/components/HabitFamilyView.tsx` (`toggle`
    only), `src/components/HabitTodayList.tsx` (the `HabitConfetti` line
    only), `src/app/(app)/layout.tsx` (the `StarFlightLayer` props and the
    read that feeds them), `src/app/globals.css` (new keyframes and their
    reduced-motion handling only).
  - Must not touch: C2's files, `src/lib/habits/habitLook.ts` (C1's; use its
    exports), `src/lib/householdPeople.ts` (use `loadHouseholdLooks` as is),
    `src/lib/rewards/starDiff.ts`, `prisma/`, docs, the picture matcher and
    picker files, `HabitPicture*.tsx`.
- **What to build:**
  1. **Who gets what (pure, tested).** In `starFlights.ts`:
     - `checkedPeople(rows, change): string[]`: the userIds whose
       participant `done` flips false to true under `change` (a habit id
       counted once, like `starDiff`); an uncheck gives `[]`.
     - `celebrationPlan({ payments, checked, sizes, enabled }): { fly:
       string[]; big: string[] }` where `sizes` is `Record<string,
       CelebrationSize>` (a missing person counts as "small", today's
       behaviour) and `enabled` is false only for the tablet's master Off
       (both lists empty then). `fly` = people paid a positive amount whose
       size is not off. `big` = people in `checked` or paid positive whose
       size is big (so a 0-star check still plays Big, question 4).
     - Tests in `starFlights.test.ts` for both, including a Together check
       paying two people with different sizes, a 0-star check, an uncheck,
       and `enabled: false`.
  2. **The flight API.** `StarFlight` gains an optional third argument
     `checked?: readonly string[]`. `habitRowTaps` and `HabitFamilyView`'s
     `toggle` pass `checkedPeople(...)` over the same rows and change they
     give `starPayments`. Hours rows still never fly. `PlannedTodayCard`
     goes through `habitRowTaps` already, so it needs no change.
  3. **The layer's inputs.** `StarFlightLayer` props become `{ enabled,
     sizes, names, children }`. The layout reads `loadHouseholdLooks()`
     once when there is a user (no new query function) and passes `sizes`
     (id to `look.celebration`) and `names` (id to `displayName`);
     `enabled` is `!(user?.isDevice && user.celebrations === false)` (the
     tablet's master Off, question 8; a person's own Off is in `sizes`). No
     user: `enabled` true, empty maps. Export `useCelebrationSize(userId)`:
     "off" when not enabled, else `sizes[userId] ?? "small"`.
     `useCelebrations` is deleted if no caller remains.
  4. **`fly(from, payments, checked)`.** Cancels exactly as today. Then
     `celebrationPlan`. The ring flies only for `plan.fly` people (as today,
     including the one shared ring when no bank is on screen), never under
     Reduce Motion. Then Big for `plan.big` people, through
     `BigCelebration`:
     - **Where (question 2):** a Big person with a visible Whole family iPad
       column (`[data-family-person="<id>"][data-layout="wide"]`, found the
       way `bankPoint` finds a visible bank) gets their own overlay over that
       column's rectangle, named alone, "+N" their own payment. Every other
       Big person (phone, Today, dashboard) goes into ONE overlay centred on
       the screen, about `min(90vw, 24rem)` square, naming them all with
       `greatJobLine` and showing the largest of their payments (question
       9).
     - **What (questions 1, 3, 4):** all at once: confetti from the
       overlay's centre (`canvas-confetti`, imported only when needed, as
       `HabitConfetti` does, origin at the overlay centre in viewport
       fractions, about 80 pieces, spread about 70, `shapes: ["square",
       "circle", "star"]`, `zIndex: CONFETTI_Z_INDEX`,
       `disableForReducedMotion: true`), a big filled `Star` (lucide, about
       9rem, `text-star`) spinning in, "+N" under it (about `text-6xl
       font-extrabold text-star`) and `greatJobLine(...)` (about `text-2xl
       font-bold text-fg`, `role="status"`). With no stars paid (0-star
       check) the big star and "+N" are left out: confetti and the words
       only. The ring flies at the same time as today. The overlay is
       `pointer-events-none`, sits above the flight layer's stars' z-index
       only if needed for the words to stay readable (state the z you chose),
       has a soft radial glow of `--star` fading to transparent, and is gone
       `BIG_CELEBRATION_MS` (new constant in `starMotion.ts`, 2000) after the
       tap, fading over its last fifth. The star-in, rise and fade are CSS
       keyframes in `globals.css` (rem sizes, so Text size grows them),
       modelled on the approved mock: star scale 0 and -120deg to 1.15 and
       12deg to 1 over 1s; "+N" and the words rise 24px and fade in, 0.25s and
       0.4s late.
     - A new Big for a person replaces their showing overlay (restarts); an
       uncheck (negative payment) for a person removes their overlay.
     - **The bank bump (decision 6):** when a Big person's stars land, their
       `StarBank` scales 1 to 1.35 to 1 over 0.6s, at the landing time the
       count-up already uses. Small keeps today's count-up with no bump.
       `useStarLanding` keeps its return value; add what StarBank needs
       (for example a second context value or `useStarBump(userId)`).
     - **Reduce Motion (question 6):** no ring, no confetti, no spin, no
       rise, no fade, no bump. Big shows the same overlay STILL (star, "+N",
       words) and removes it after `BIG_CELEBRATION_MS`. Small and Off show
       nothing extra.
  5. **`HabitConfetti` (question 10).** It takes the person it celebrates
     (`personId`; `HabitTodayList` passes `viewerId`) and fires only when
     `useCelebrationSize(personId) !== "off"`. Its direct `matchMedia` read
     stays (its comment says why: the hook's first client value is the
     server's guess); keep that comment.
  6. Header comments in `StarFlightLayer.tsx` and `BigCelebration.tsx` say:
     the size follows the person whose habit was checked (Bryce, mission
     122), where Big draws, and that Reduce Motion always wins.
- **Danger:** no database commands. You may start the dev server only
  through the project's launch config if you need to look, and must not
  check off any real habit (the dev branch holds real family data): prefer a
  temporary harness page you delete before reporting. Stage nothing, commit
  nothing.
- **Verification:** `npx tsc --noEmit` (0); `npx eslint .` (0 errors);
  `npm test`; the `TZ=UTC` direct run; mutation: make `celebrationPlan`
  ignore `checked`, show the 0-star test fails, put it back; `grep -n
  "useCelebrations" -r src` (no hits, or explain).
- **Evidence:** command tails; the mutation's failing test; the overlay's
  z-index choice; diff stat; any harness page deleted (`git status`).
- **Done:** the above, inside the boundary.

### F1 - pass 1 fixes (Vision 1 BLOCKER, Captain 3 BLOCKERs, chosen NOTEs)

- **Status:** DONE (Stark: tsc 0, eslint 0 errors + 1 old warning, Denver 3114, UTC 3104 + 10 skipped; reduce-motion grep only `HabitConfetti.tsx` among components; mutation caught by "uncheckedPeople names the person an uncheck unticks, 0 stars or not". Fury read the diff and committed. The docs half is Fury's, done: habits.md and
  rewards.md name `BigCelebration.tsx` as the third `canvas-confetti`
  importer; rewards.md "Components" and DESIGN.md's star exception name
  the big star and "+N"; rewards.md's `fly` line has the third argument and
  the bump and mount rule; STRUCTURE.md's reduce-motion line says Fury
  reworded it, for Bryce's review)
- **Objective:** remove the third Reduce Motion reader and take down a Big
  card when a 0-star check is unticked or fails, plus cheap cleanups.
- **Boundaries:**
  - May touch: `src/components/BigCelebration.tsx`,
    `src/components/StarFlightLayer.tsx`, `src/components/HabitConfetti.tsx`
    (doc comment only), `src/components/HabitsTile.tsx` (`habitRowTaps`
    only), `src/components/HabitFamilyView.tsx` (`toggle` only),
    `src/lib/starFlights.ts`, `src/lib/starFlights.test.ts`,
    `src/app/(app)/layout.tsx` (the reads only), `src/app/globals.css`
    (the `.big-cel` rules only).
  - Must not touch: docs, `DESIGN.md`, `STRUCTURE.md`, the mission file,
    `habitLook.ts`, `prisma/`, the picture files, every other file.
- **What to fix:**
  1. **(Vision B, Captain B3)** `BigCelebration.tsx`: delete the
     `|| window.matchMedia(...)` read and the comment above it; the
     `reduced` prop alone decides (a card only mounts after a tap, after
     hydration; `disableForReducedMotion` stays as the second guard).
  2. **(Vision note)** A Big card goes when its check is undone even with
     no stars: add `uncheckedPeople(rows, change)` to `starFlights.ts` (the
     userIds whose `done` flips true to false; a habit id once), with tests.
     `StarFlight` gains a fourth optional argument `takeBack?: readonly
     string[]` whose people's Big cards are dropped (as a negative payment
     already does). `habitRowTaps` and `HabitFamilyView.toggle` pass
     `uncheckedPeople(...)` on an uncheck, and on a failed check pass the
     same `checkedPeople(...)` list as `takeBack` beside
     `takeBackPayments(...)`.
  3. **(Captain note)** `starFlights.ts`: one private helper for "who is
     celebrated" (the `sizeOf` default "small", the paid list, the
     checked-or-paid union) used by both `celebrationPlan` and
     `centredPeople`; their answers unchanged (existing tests prove it).
  4. **(Captain note)** `BigCelebration` sets the card's
     `animationDuration` from `BIG_CELEBRATION_MS` inline;
     `globals.css` keeps the fade at its last fifth by percentage only (no
     second `2s`).
  5. **(Vision note)** `layout.tsx`: run `loadHouseholdLooks()` alongside
     `loadTabletFacesFor(user)` in one `Promise.all` (still none when signed
     out).
  6. **(Vision note)** `HabitConfetti`'s doc comment: plain order, "Off:
     nothing happens and no marker is set. Big and Small both play it."
- **Danger:** no database commands. Stage nothing, commit nothing.
- **Verification:** `npx tsc --noEmit` (0); `npx eslint .` (0 errors);
  `npm test`; the `TZ=UTC` run; `grep -rn "prefers-reduced-motion" src
  --include=*.tsx` (only `HabitConfetti.tsx` and the hook file); mutation:
  make `uncheckedPeople` return `[]`, show a test fails, put it back.
- **Evidence:** command tails, grep, mutation, diff stat.
- **Done:** the above, inside the boundary.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 (C1 to C3, docs) | Vision | BLOCKED | 1 | Gauntlet re-run at 8731bc94: tsc 0, eslint 0 errors + 1 old warning, Denver 3111, UTC 3101 + 10 skipped, prisma valid, build exit 0; every commit inside its boundary; merges cleanly with main (mission 121). BLOCKER: `BigCelebration.tsx:38` reads `matchMedia` directly, a third Reduce Motion reader against STRUCTURE.md's rule and this PR's own rewards.md; not needed (a card mounts only after a tap). Notes: a 0-star check's card is not taken down by an uncheck or failed save (F1); `columnRect` clips to the viewport, not the scroll box (a card can draw over a pinned sidebar for 2 s, cosmetic); a visible-column Small person can be named on a centred card (question 9); `loadHouseholdLooks` awaited serially (F1); HabitConfetti comment jumbled (F1); mission file tidy (done). All probed scenarios held. |
| 1 (C1 to C3, docs) | Captain | BLOCKED | 3 | Placement and dependency direction pass; one source of truth passes; no dormant exports; docs names all exist. BLOCKERs: (1) third `canvas-confetti` importer not in habits.md:123 / rewards.md:243 (docs, Fury, done); (2) the big star and "+N" not in rewards.md "Components" and DESIGN.md's star exception (docs, Fury, done); (3) the `matchMedia` read (same as Vision's). Notes: rewards.md `fly` line (done); STRUCTURE.md reworded line still credited Bryce (done, flagged for Bryce); `celebrationPlan`/`centredPeople` repeat the rule (F1); CSS `2s` copies `BIG_CELEBRATION_MS` (F1); literal `z-[70]`; `StarFlightLayer.tsx` 262 lines, a `useBigOverlays` hook next time; extra layout query. |
| 2 (F1) | Vision | PASS | 0 | Gauntlet re-run at 29ff67f5: tsc 0, eslint 0 errors + 1 old warning, Denver 3114, UTC 3104 + 10 skipped, prisma valid, build exit 0; F1 inside its boundary; merges cleanly with main. All six F1 items confirmed. Notes: take-back is keyed by person, not by tap (a failed save of habit 1 also takes down habit 2's card within 2 s; rare, cosmetic); globals.css "2s" comment now names `BIG_CELEBRATION_MS`; layout comments run together; pass 1 notes carried. |
| 2 (F1) | Captain | PASS | 0 | Note: rewards.md described the tap call one argument short and missed `uncheckedPeople` in the starFlights list (Fury fixed after the pass). Pass 1 notes carried: literal `z-[70]`, `StarFlightLayer.tsx` length, `checkedPeople`/`uncheckedPeople` mirror loop (a `flippedPeople` helper next time). |
| 1 (F1 + docs) | Strange | BLOCKED | 2 | Run on a temporary no-login harness (fake people, never committed). Reviewed phone 390x844, iPad 820x1180 and 1180x820, light and dark, Reduce Motion (matchMedia patched), XXL text (attribute set by hand); Settings rows and help lines match the mock. BLOCKERs: (1) the centred card's gradient is clear where the "Great job" words sit, so they print over page text in the same colour (DESIGN.md 4.5:1); (2) "+N" is text in `--star`, which the `--star` rule forbids (light about 3.06:1); the mock shows it gold, so Bryce's call (asked). Notes: big star grows 2.25x at XXL (zoom on lucide svg); column cards clip their content when the column is mostly scrolled off; two names wrap leaving one word (text-balance); bank bump, tablet master Off and real Whole family columns not seen (Bryce's phone check). |
| 2 (F2) | Strange | BLOCKED | 1 | Bryce chose "+N" in `--fg` (via the planning chat: "lets go with your rec"); F2 949be1f6. Words now 5.57:1 or better over `--fg` text in both themes; `text-balance` evens the lines; the star grows exactly 1.5x at XXL (144 to 216 px); Reduce Motion and column cards fine. BLOCKER: "+N" has no backing, so over `--fg` page text it measures 1.76:1 light and 1.55:1 dark (fine over a plain page). Fix F3: nearly solid centre glow in `.big-cel`. Notes: bank bump, tablet master Off, real Whole family columns and the saved Text size go on Bryce's device check. |
| 3 (F3) | Strange | PASS | 0 | F3 19402677. Every text case clears 4.5:1: "+N" 5.61 or better light and 9.42 or better dark over `--fg` text; words 5.57 or better. Glow still reads as a glow. Note (accepted by Fury, for Bryce's review): in light theme the decorative big star's fill is 2.78:1 against the glow centre, under the `--star` 3:1 graphic floor; it is aria-hidden, 144 px or larger, outlined by its drop shadow, and was worse before F3; the one-word fix (`--star` 22% to 10% in `.big-cel`) is left for a follow-up since it is unmeasured. The temporary harness and its proxy.ts line were removed after this pass and never committed. |

## Delivery

- Gates: Vision PASS (pass 2, plus a final look at 461b7570 after the main
  merge), Captain PASS (pass 2), Strange PASS (pass 3, after F2 and F3).
- Bryce's choice mid-gate (via the planning chat, quoted "lets go with your
  rec"): "+N" in `--fg`, no gold text, no rule exception.
- Design-gate harness: a temporary page at `src/app/(app)/zz-strange-harness`
  and one `src/proxy.ts` PUBLIC_ROUTES line, both local and uncommitted,
  removed before the final look; `git diff origin/main` lists no proxy,
  auth or login file and `git log origin/main..HEAD -- src/proxy.ts` is empty.
  The dev server's `.next/dev` types named the harness afterwards; Fury
  deleted `.next/dev` (gitignored) and tsc is 0.
- Gauntlet at the final look: tsc 0 (clean export), eslint 0 errors,
  Denver 3114, UTC 3104 + 10 skipped, prisma valid, build exit 0.
- Left open (notes): the light-theme big star is 2.78:1 against its glow
  (decorative; one-word fix `--star` 22% to 10% in `.big-cel`, unmeasured);
  column cards clip when a column is mostly scrolled off; take-back keyed by
  person not tap; literal `z-[70]`; `StarFlightLayer.tsx` length (a
  `useBigOverlays` hook) and a `flippedPeople` helper next time.
- Not seen on screen by a gate (Bryce's device check in status.md): the
  StarBank bump, the tablet's master Off, real Whole family columns, the
  saved Text size.
- For Bryce's review: STRUCTURE.md's reworded reduce-motion line (HabitConfetti's
  own read stays on purpose).
- PR, merge and deploy: see below once done.
