# Mission: Recipe stars polish

**Project:** family-hub (Marshee)
**Status:** IN PROGRESS
**Started:** 2026-11-30 · **Updated:** 2026-11-30
**Branch:** `claude/recipe-stars-polish-075793` (from origin/main d04d825)
**Why:** the design gate of mission recipe-picker-browse (its "Follow-ups
from the gates") found two small issues. Bryce approved fixing both.

## Brief

- **Goal:** (1) recipe rating stars stop using the warning amber; (2) the
  Recipes filter bar's sort button ("A to Z") reaches the 44px tap floor.
- **Done means:** every filled recipe rating star (recipe page, Recipes and
  cookbook filter bar, meal slot picker row) is `fill-star text-star`, no
  `fill-warn` is left in `src`; DESIGN.md names recipe ratings as a place
  the gold star is allowed; the sort button is at least 44px tall with no
  other visual change. Checked at 375px and iPad landscape, light and dark.
  Gates pass, Gauntlet green, merged, production checked, phone test in
  `.avengers/status.md`.
- **Out of scope:** any other star, any other filter bar control, Rewards,
  Weekly Planning files (Build 9 owns them).

## Bryce's call

Mock: https://claude.ai/artifact/CsZrb7sGfEehrgA9UcZCaf. Bryce, 2026-11-30,
in this chat: "Yes, Rewards gold" (option a, recommended). In dark mode
`--warn` and `--star` are the same Butter, so only light mode changes
visibly (`#8a6410` to `#a87500`).

## Danger register

From AGENTS.md, absolute: no `db:seed`/`db:reset`; never touch the `User`
table; no migrations here; the dev branch holds real family data, treat as
private; never `git add -A` or `git add .`; no direct push to `main`;
secrets never in git or chat.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`

## Assembled

- Fury built it inline: four class swaps and a DESIGN.md amendment, too
  small for a Stark contract (the doctrine's "don't ceremonialize" rule).
- Vision: correctness gate, always.
- Strange: the change is visible.
- Captain and Banner: out (no new files, tiny diff).

## Contracts

### C1: Rating stars use `--star`; sort button 44px

- **Status:** DONE
- **Boundaries:** may touch `src/components/RecipeStars.tsx`,
  `src/components/RecipeFilterBar.tsx`, `src/components/RecipePicker.tsx`,
  `DESIGN.md`, this file, `.avengers/status.md`. Must not touch anything
  else.
- **Verification:** the Gauntlet; `grep -rn fill-warn src` prints nothing;
  the sort button measures at least 44px tall in the running app.
- **Done criteria:** as Done means above.

## Gates

- Vision: pending
- Strange: pending

## Delivery

Pending.
