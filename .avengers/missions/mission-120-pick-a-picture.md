# Mission 120: Pick a picture (habit pictures PR 2)

**Project:** family-hub (Marshee)
**Status:** WAITING ON BRYCE (mock published, questions sent to the planning chat)
**Started:** 2026-12-05 · **Updated:** 2026-12-05

## Brief

- **Goal:** the habit form's Icon picker becomes a Picture picker (grouped,
  searchable, the suggested picture first as the name is typed, plus "No
  picture", which keeps the outline icon). The form saves `Habit.picture`
  through the family's Server Actions. Habit ideas get pictures.
  `HABIT_PICTURE_GROUPS` gets its caller.
- **Plan:** `.avengers/plans/habit-pictures-v1.md` (rung 2). Mock: board
  "PR 2: Pick a picture" on https://claude.ai/artifact/3LQkAUtCdJRmHa8Hr5vGxz.
- **Base:** `main` at e47a5c49 (PR 208, mission 119, merged).
- **Done means:** Bryce approves the mock and answers the questions below;
  the form shows the picker and saves `picture` (null = follow the name, an
  id, or `none`); ideas carry a picture; the Gauntlet passes; Vision,
  Strange and Captain pass; PR merged; production deploy checked; Bryce's
  phone check in `.avengers/status.md`.
- **Out of scope:** celebration sizes (PR 4), dashboard widgets, chore
  chart, Report and stats (PR 5). No Assistant API change (it already takes
  `picture`).

## Team

Stark + Vision; Strange (visible); Captain (new component, STRUCTURE.md
amendment for `habitIdeas.ts`, test split of `habitsToday.test.ts`).

## Danger register

Same as mission 119 (AGENTS.md): dev branch only, no `db:seed`/`db:reset`,
no `User` clean scripts, additive migrations only (none planned here), no
direct push to `main`, stage by explicit path, `git checkout -- AGENTS.md`
after a `next build`.

## Gauntlet

`npx tsc --noEmit`, `npx eslint .`, `npm test`, the `TZ=UTC` direct run
from AGENTS.md, `npx prisma validate`, `npm run build`.

## Questions for Bryce (sent 2026-12-05)

1. Picker in a sheet (form shows the current picture and a Change button).
2. Picture on each idea chip.
3. The 16 group names (provisional in `habitPictures.ts`).
4. "Skip / Stop / Quit / Don't / Avoid / No" names.
5. A lone "Run" / "Run 5k".
6. "Load the dishes".
7. Pictures for two ideas ("Kitchen dance party", "Call a parent or sibling").

Answers: (pending)

## Contracts

(written after Bryce answers)

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|

## Delivery

(pending)
