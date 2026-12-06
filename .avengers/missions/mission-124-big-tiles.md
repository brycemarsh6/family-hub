# Mission: Big tiles (Habits look Tiles, option A)

**Project:** family-hub (Marshee)
**Status:** DELIVERING
**Started:** 2026-12-06 · **Updated:** 2026-12-06

## Brief

- **Problem (Bryce, 2026-12-05):** on the iPad held sideways, Ledger's own
  chores (Whole family filtered to Ledger) stretch about 1900px wide: the
  picture sits far left, the check far right, and he loses track.
- **Decided by Bryce (2026-12-06), mock https://claude.ai/artifact/UPbZn4uS3Ury2hy7XPp7L5, option A:**
  the existing **Tiles** layout of the per-person Habits look becomes big
  square tiles. No new setting, no fourth layout. Anyone may pick it. List
  and Big list unchanged. Nothing switches automatically. On a wide container
  (one person filling the space: Whole family filtered to one person, and the
  person's own Today) Tiles show four across: picture large on top, name,
  star chip, check circle in the tile's top right corner. Sections stay.
  Tapping anywhere on a tile checks it, again undoes. Who may change a look
  is unchanged.
- **Done means:** the above on a real iPad landscape size; phones and a Whole
  family column beside other people keep sensible counts; gauntlet green;
  Strange PASS at iPad landscape and phone, light and dark, biggest Text
  size, Reduce Motion; PR merged, production deploy READY.
- **Out of scope:** Big list changes (whole-row tap already exists there),
  the dashboard widgets, any migration or API change, a new setting.

## Fury's research (2026-12-06, inline)

- Tiles already draw through `HabitLookItem` (`layout="tiles"`): picture on
  top, name, star chip, check absolute top right, whole tile one button.
  So the change is sizing, not a new component.
- Column classes: `HABIT_TILES_CLASSES` (always 2 across; Whole family both
  stacked and wide columns) and `HABIT_TILES_TODAY_CLASSES` (2, 3 from a
  60rem container) in `src/lib/gridClasses.ts`.
- The wide Whole family column (`HabitFamilyWideColumn`) is a `@container/look`;
  filtered to one person it fills the strip (`fits`), so container queries on
  `look` see its real width.
- Today in Tiles uses `HABITS_DAY_GRID_BIG_CLASSES`: time sections two side by
  side from 40rem, so tiles there get half the width.
- The tile picture is `SQUARE_FILL_CLASSES` in `HabitPicture.tsx`: capped at
  the Picture size (Large 7rem).

## Questions for Bryce (answered 2026-12-06: "yes to both", relayed by the planning chat as yes to all three)

1. Tiles across by the tiles' own space: 2 (phone upright, Whole family
   column beside others), 3 (phone sideways, iPad upright), 4 (iPad
   sideways), never more. Rec: yes.
2. Today in Tiles: time sections stack one above another, full width, like
   the mock. List and Big list keep side by side. Rec: yes.
3. Large fills the tile's width; Medium and Small keep today's caps. Rec: yes.

## Team

Stark, Vision, Strange. Captain not assembled (no new files expected, small
diff); Vision carries the file-length check.

## Danger register

From AGENTS.md: no `db:seed`/`db:reset`; no migration expected (if one
appears, stop and ask); stage by explicit path; no direct push to `main`;
never weaken sign-in for a gate (any harness page uses made-up people, is
deleted before push, and `git diff origin/main --name-only` must show no
`src/proxy.ts` or auth file).

## Gauntlet

- `npx tsc --noEmit`
- `npm run lint`
- `npm test`
- `npm run build`

## Fury's calls inside Bryce's answers (record for review)

- "Beside other people" is read literally: a wide Whole family column keeps
  2 across whenever more than one column shows, even when they fit at equal
  shares. Only a column shown alone (filtered to one person) goes 2/3/4 by
  its own width.
- Today in Tiles hides empty time sections at every width, as the mock does
  (stacked full-width empty sections would only push his chores down). List
  and Big list keep today's rule.
- Settings Preview tile draws Large filling its tile, so the preview tells
  the truth.

## Contract C1: big tiles

- **Objective:** Tiles show 2, 3 or 4 across by the tiles' own space (4 on
  iPad landscape when one person fills it), Today's Tiles sections stack full
  width, and a Large picture fills its tile.
- **Boundaries, may touch:** `src/lib/gridClasses.ts`,
  `src/components/HabitTodayList.tsx`, `src/components/HabitFamilyWideColumn.tsx`,
  `src/components/HabitFamilyWide.tsx`, `src/components/HabitPicture.tsx`,
  `src/components/HabitLookItem.tsx`, `src/components/HabitLookSettings.tsx`,
  `src/app/(app)/habits/loading.tsx` (only if its skeleton must match).
  **Must not touch:** `prisma/`, `src/proxy.ts`, auth files, `src/lib/habits/habitLook.ts`
  rules, List and Big list rendering, `HabitFamilyColumn.tsx` (phone stacked
  columns keep 2 across), docs (Fury does them).
- **Spec:**
  1. `gridClasses.ts`: `HABIT_TILES_CLASSES` stays `grid grid-cols-2 gap-2.5`.
     New `HABIT_TILES_WIDE_CLASSES` for a column shown alone, on the `look`
     container: 2 across, 3 from `@min-[30rem]/look`, 4 from `@min-[52rem]/look`.
     `HABIT_TILES_TODAY_CLASSES` becomes 2, 3 from `@min-[30rem]`, 4 from
     `@min-[52rem]` (unnamed container, the Today `@container`). New
     `HABITS_DAY_GRID_TILES_CLASSES = "grid grid-cols-1 items-start gap-3"`
     (sections stacked). Doc comments name mission 124. Full literal strings.
  2. `HabitTodayList.tsx`: Tiles uses `HABITS_DAY_GRID_TILES_CLASSES`; in
     Tiles an empty time section is not drawn at any width (List and Big list
     unchanged). The phone "nothing here" line logic must still make sense
     when every section is empty after filtering.
  3. `HabitFamilyWide.tsx` / `HabitFamilyWideColumn.tsx`: pass whether the
     column is alone (`page.columns.length === 1`); Tiles alone uses
     `HABIT_TILES_WIDE_CLASSES`, otherwise `HABIT_TILES_CLASSES`.
  4. `HabitPicture.tsx`: `SQUARE_FILL_CLASSES.large` becomes `w-full aspect-square`
     (fills the tile); small and medium unchanged. Update the comments.
  5. `HabitLookItem.tsx`: keep the tile shape (check absolute top right, whole
     tile one button). Adjust only what a full-width picture needs so nothing
     overflows or collides badly (padding, the picture's top gap below the
     check). No change to Big list.
  6. `HabitLookSettings.tsx` Preview: the Tiles sample passes `fill` so Large
     fills its 12rem tile.
- **Verification:** `npx tsc --noEmit`, `npm run lint`, `npm test`,
  `npm run build` all exit 0; `git diff --stat origin/main` lists only
  boundary files.
- **Evidence required:** each command's tail output; the diff stat; the exact
  class strings chosen.
- **Done criteria:** Vision re-runs and passes; Strange sees 4 across on iPad
  landscape for one person and for Today, 2 on a phone, 2 beside others.

## Gates

- **Vision pass 1: PASS.** Gauntlet re-run (tsc 0, lint 0 errors, 3115/3115
  tests, build 0); boundaries clean; "alone" confirmed
  (`HabitFamilyView.tsx` `shownColumns` feeds `page.columns`); new classes in
  the built CSS; Today empty-state paths consistent. Notes: Large tiles in
  2-across spots get taller (by design, decision 3); a habit with no picture
  shows a fixed-size icon in a bigger square; stale `HABITS_DAY_GRID_BIG_CLASSES`
  comment (fixed by Fury with the docs).
- **Strange pass 1: BLOCKED (one).** Stark's `pt-14` on Large tiles left an
  empty band above the picture; the approved mock overlaps the check on the
  picture's corner. Everything else matched: 4 across at 1180 and 1194 for
  one person and for Today, 3 at iPad upright and phone sideways and at XXL
  Text size on iPad sideways, 2 on a phone, 2 beside other people, Preview
  fills, List and Big list unchanged, light and dark, no new motion.
  Fix F1 (Fury, one line): `HabitLookItem.tsx` back to plain `pt-4`, the
  file now identical to main.
- **Strange notes for Bryce (follow-ups, not this mission):** the check
  circle is 24px in a ~270px tile (the mock's ring is about 43px; would need
  a size option on the shared `CheckCircle`); on a phone held sideways a
  Large tile is taller than the screen; tiles in a row with a two-line name
  have uneven bottoms (existing); a skipped tile's picture stays full colour
  (existing).
- **Strange pass 2: PASS.** Large tile at 1180x820 (one person and Today)
  and 375x812 light and dark: the circle overlaps only the picture box's
  empty corner padding, tiles 40px shorter, Preview now matches. Harness
  deleted, AGENTS.md untouched, no proxy or auth change.
- Captain not assembled: no new files, about 40 changed lines.

## Delivery

- Fury's final gauntlet after F1 and the docs: tsc 0, lint 0 errors (one
  old warning in `WeeklyPlanSession.tsx`), tests 3115/3115.
- Docs: `docs/structure/habits.md` "Habits look" (big tiles paragraph and
  the grid constants list); `.avengers/status.md` phone and tablet check at
  the top. CLAUDE.md unchanged (its Habits line does not describe Tiles).
- Migration: none. Test data: none; Strange's harness pages used made-up
  people and local state only, and were deleted.
- Branch, PR and merge: see the PR for this branch
  (`claude/habit-pictures-big-tiles-1865b2`).
