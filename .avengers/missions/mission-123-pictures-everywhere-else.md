# Mission: Habit pictures PR 5, Everywhere else

**Project:** family-hub (Marshee)
**Status:** DELIVERING
**Started:** 2026-12-05 · **Updated:** 2026-12-05

## Brief

- **Goal:** the last rung of `.avengers/plans/habit-pictures-v1.md`. Pictures
  already show in every spot since PR 1 (mission 118), but outside Today and
  Whole family they are drawn at the old icon size (18 to 28px). This PR
  gives the dashboard Habits and Chores widgets, the chore chart, the Report
  and a habit's stats page picture sizes that suit them, and brings the docs
  up to date.
- **Done means:** each spot draws the size Bryce picks from the mock; the
  gauntlet passes; Strange sees each spot on a phone and an iPad, light and
  dark, largest Text size; PR merged, production deploy READY.
- **Out of scope:** Today, Whole family and the Settings Habits look page
  (PR 3); celebrations (PR 4); the picker (PR 2); any migration or API change.

## Fury's research (2026-12-05, inline)

Today's sizes, every render site outside Today and Whole family:

| Spot | File | Today |
|---|---|---|
| Habits tile, list style | `HabitsTile.tsx` → `HabitRow` (no `pictureSize`) | 22px picture in a 40px tinted box |
| Chores tile | `ChoresTile.tsx` → `HabitTileRows` → `HabitRow` | same |
| Rings style | `HabitRing.tsx` `ICON_BOX` | 22px (Medium ring 56), 28px (Small ring 76) |
| Bars style | `HabitBarsTile.tsx` | 18px |
| Week style | `HabitWeekTile.tsx` | 18px |
| Chore chart | `ChoreChart.tsx` (three sites) | 18px, no box |
| Report | `ReportItemHead.tsx`, `ReportItemChooser.tsx` | 18px in a 32px box |
| Stats header | `HabitStats.tsx` | 22px in a 52px box |
| Dashboard item picker | `DashboardItemPicker.tsx` | 18px in a 36px box (settings list; not in the mock) |

Under a face on the tablet the dashboard shows that person's habits and
chores (`readers.logFor`), so a widget can follow the shown person's look.

## Questions for Bryce (mock https://claude.ai/artifact/9bnYLRAVGrmdPUdeH7bpfK)

1. Dashboard list tiles follow the person's Picture size, Large drawn as
   Medium. Rec: yes.
2. Rings: picture fills the ring's middle (22 to ~34px, 28 to ~46px). Rec: yes.
3. Bars and Week: unchanged. Rec: yes.
4. Chore chart: 36px square for everyone. Rec: yes.
5. Report: 40px square. Rec: yes.
6. Stats header: 56px square (Small). Rec: yes.

## Danger register

From AGENTS.md: no `db:seed`/`db:reset`; no migration expected (any would be
additive only); stage by explicit path; no direct push to `main`; never
weaken sign-in for a gate (a harness page uses made-up people, is deleted
before push, and `git diff origin/main --name-only` must show no
`src/proxy.ts` or auth file).

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`

## Assembled

- Stark + Vision (always).
- Strange: every change is visible.
- Captain: only if a file is added or the diff passes ~300 lines.
- No Banner: the render sites are few and Fury read them inline.
- No Hill: Bryce is not in bypass mode.

## Bryce's answers (2026-12-05, via the planning chat)

Quoted: "go with your recs". All six as proposed: (1) dashboard list tiles
use the shown person's Picture size, Large drawn as Medium; (2) rings: the
picture fills the ring's middle (about 34px; Small widget about 46px), same
ring size; (3) Bars and Week unchanged; (4) chore chart 36px for everyone;
(5) Report 40px square, same row height; (6) stats header 56px square.

## Contracts

### C1 - picture sizes outside Today and Whole family

- **Objective:** draw the six sizes Bryce chose, with no change anywhere else.
- **Status:** DONE (Stark: tsc 0, eslint 0 errors and the old `WeeklyPlanSession.tsx` warning, Denver 3115 pass, UTC 3105 + 10 skipped, build 0; +1 test `tilePictureSize`. Deviation, accepted: the ring's picture box dropped the `[&>svg]` stretch so the fallback icon keeps its old size; the Check has its own box. Committed by Fury as C1.)
- **Boundaries:**
  - May touch: `src/lib/habits/habitLook.ts`, `src/lib/habits/habitLook.test.ts`,
  `src/lib/householdPeople.ts`, `src/app/(app)/(home)/page.tsx`,
  `src/app/(app)/(home)/HabitsWidgetTile.tsx`, `src/components/HabitsTile.tsx`,
  `src/components/ChoresTile.tsx`, `src/components/HabitRing.tsx`,
  `src/components/HabitPicture.tsx`, `src/components/ChoreChart.tsx`,
  `src/components/ReportItemHead.tsx`, `src/components/HabitStats.tsx`.
  - Must not touch: `src/components/HabitRow.tsx` (already takes
  `pictureSize`), `HabitBarsTile.tsx`, `HabitWeekTile.tsx`,
  `ReportItemChooser.tsx`, `DashboardItemPicker.tsx`, `PlannedTodayCard.tsx`,
  `prisma/`, `src/proxy.ts`, any auth file, docs (Fury writes them).
- **Spec:**
  1. `habitLook.ts`: a pure `tilePictureSize(size)`: large gives medium,
     small and medium unchanged. Tested in `habitLook.test.ts`.
  2. The dashboard's Habits tile (list style, `HabitsTile`) and Chores tile
     pass `pictureSize={tilePictureSize(look.pictureSize)}` down through
     `HabitTileRows` to `HabitRow`. The look is **the shown person's**: the
     signed-in user's `user.habitLook` with no face; the face's look under a
     face (`lens`), read with one small query beside `loadHouseholdLooks` in
     `householdPeople.ts` (by id, household people only, repaired with
     `toHabitLook`), inside the page's existing `Promise.all`. A face whose
     row is missing falls back to `startingHabitLook` for its role or, if
     unknown, the adult start. Other callers of `HabitTileRows` keep today's
     look (the prop is optional).
  3. `HabitRing.tsx`: the picture box grows to 2.875rem (Small widget ring,
     46px) and 2.125rem (others, 34px), the picture fills it; the ring's size
     is unchanged; the full-ring Check keeps today's size (1.75rem /
     1.375rem).
  4. `HabitPicture.tsx`: an optional `iconSize` prop (defaults to `size`) so
     the outline-icon fallback can stay small when the picture is big.
  5. `ChoreChart.tsx`, all three picture sites: `size={36}`, `iconSize={18}`
     (the row is already tinted, so no extra box).
  6. `ReportItemHead.tsx`: the box becomes 2.5rem (`h-10 w-10`, rounded-xl,
     same tint), picture `size={34}`, `iconSize={18}`. Row height unchanged.
  7. `HabitStats.tsx`: the header uses `HabitPictureSquare size="small"`
     (56px) in place of the 52px box.
  All sizes in rem so Text size grows them (`HabitPicture` already does).
- **Verification:** the gauntlet below, all exit 0; `npm test` count up by
  the new tests only.
- **Evidence required:** each gauntlet command's last lines and exit code;
  `git diff --stat`; the test names added.
- **Done criteria:** `git diff origin/main --name-only` lists only may-touch
  files (plus this mission file); the gauntlet passes when Vision re-runs it.

## Log

- 2026-12-05: worktree set up (`npm ci`, `prisma generate`, `.env` copied
  from the main checkout after checking its host is the dev branch
  `ep-hidden-pine-a6ajzk11-pooler`). C1 dispatched, DONE, committed.
- 2026-12-05: Fury's docs: `docs/structure/habits.md` "Pictures outside
  Today and Whole family", STRUCTURE.md pointer and the habits.md size
  (443), CLAUDE.md's Habits & Chores line and the Current status line
  removed (249 lines), the plan's status line.
- 2026-12-05: gates, pass 1. **Vision PASS** (own clean copy at HEAD
  e65201df: tsc 0, eslint 0 errors and the old warning, Denver 3115 (main
  3114 + 1), UTC 3105 + 10 skipped, build 0; boundaries clean; recordcheck 0
  hard failures). **Strange PASS** (harness with made-up people, phone 375,
  iPad 820 and 1180, light and dark, Text size XXL; harness deleted,
  `src/proxy.ts` reverted, `.next/dev` deleted, `git status` clean). No
  Captain (no new files, small diff; Vision carried the structure subset).
- Notes: (Vision) the face's look query runs even with no Habits or Chores
  widget, negligible; `bins-to-curb` touches the 56px ring's track by 0.2px
  (Strange too; optional 2rem box); plan status says finished before merge.
  (Strange) chore chart 7 columns on iPad landscape truncates more titles
  (9 of 11, was 6), asked Bryce: let names wrap to two lines and line up
  picture-less rows (rec yes); Medium tiles at XXL are about 600px tall with
  3 rows (expected); a pre-existing Report Month stacked count offset.
- 2026-12-05: Bryce's answer (via the planning chat, quoted "Yes tobuild
  5"): yes to both chore chart changes. F1 written.

### F1 - chore chart names wrap, picture-less rows line up

- **Status:** DONE (Stark: tsc 0, eslint 0 errors, Denver 3115, UTC 3105 + 10 skipped, build 0; one file, 8 insertions, 6 deletions)
- **Objective:** in narrow chore chart columns a chore's whole name shows on
  up to two lines, and a chore with no picture starts its name where the
  others do.
- **Boundaries:**
  - May touch: `src/components/ChoreChart.tsx`.
  - Must not touch: everything else.
- **Spec:**
  1. The title span at all three sites (the Default week's link row, its
     `new-` placeholder row, and `WeekRow`) changes `truncate` to
     `line-clamp-2 break-words`.
  2. The picture wrapper at all three picture sites (the Default week's link
     row, its `new-` placeholder row, and `WeekRow`) is a 2.25rem slot
     (`flex h-9 w-9 shrink-0 items-center justify-center`, keeping
     `text-accent` where it has it), so the 18px outline icon centres in the
     same 36px slot a picture fills. The placeholder row's picture gets the
     wrapper too. Row heights stay `min-h-11`.
- **Verification:** the gauntlet; no test count change.
- **Evidence required:** gauntlet exit codes and counts, `git diff`.
- **Done criteria:** only `ChoreChart.tsx` changed; Vision and Strange pass.
- 2026-12-05: gates, pass 2 on F1 (26c3b935). **Vision PASS** (own clean
  copy, full gauntlet again: tsc 0, eslint 0 errors, Denver 3115, UTC 3105 +
  10 skipped, build 0; boundary only `ChoreChart.tsx`). **Strange PASS**
  (1180, 820, 375, light and dark, Normal and XXL: at most two lines, icons
  centred in the 36px slot, one-line rows 44px, no overflow; harness
  deleted, proxy reverted, `git status` clean). Notes: a single very long
  word breaks mid-word with no hyphen (`hyphens-auto` would add one); the
  "This week only" tag wraps to three short lines at 7 columns.

## Delivery

- Gates: Vision PASS (pass 1 and pass 2), Strange PASS (pass 1 and pass 2
  spot check on F1). No Captain (no new files, small diff).
- Bryce's choices: the six sizes ("go with your recs") and F1 ("Yes
  tobuild 5"), both via the planning chat.
- Migration: none. Test data: none; Strange's harness pages used made-up
  people, were deleted each pass, and `src/proxy.ts` was never committed.
- Bryce's check: top of `.avengers/status.md`, "Pictures everywhere else".
- Left open (notes): the face's look query runs even with no Habits or
  Chores widget; `bins-to-curb` touches the 56px ring track by 0.2px; long
  single words break without a hyphen; "This week only" wraps at 7
  columns; a pre-existing Report Month stacked count offset; Medium tiles
  at XXL are about 600px tall with 3 rows (expected).
- This is the last PR of `.avengers/plans/habit-pictures-v1.md`; no next build.
- PR, merge and deploy: reported by the session after merge (this record
  ships inside the PR).
