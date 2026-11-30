# Mission: Recipe picker browses like the Recipes page

**Project:** family-hub (Marshee)
**Status:** BUILDING
**Started:** 2026-11-30 · **Updated:** 2026-11-30
**Branch:** `claude/recipe-picker-browse-bdf6aa` (from origin/main 0ee58c5)
**Why:** Emily's feedback report, 2026-11-29 10:20 PM: picking a recipe for a
meal slot shows a "monster list" of every recipe. She wants it to browse like
the Recipes page: by cookbook, by meal type, the same filters, and each
recipe's source.

## Brief

- **Goal:** the slot sheet's "Pick from your recipes" view (`SlotEditSheet`)
  becomes a browser: Cookbooks and All recipes tabs, a cookbook drill-down,
  the cookbook page's full filter bar, and a source line on every recipe row.
  One picker, so it changes on the Meal Plan page and in Weekly Planning's
  Meal plan step together.
- **Done means:** on both surfaces, tapping a slot then "Pick from your
  recipes" opens on Cookbooks; a cookbook opens its recipes with the filter
  bar; All recipes shows every recipe with the same bar; a Dinner slot
  starts with a tag named Dinner selected (when one exists); every row shows
  its website name or "Added by hand"; tapping a row fills the slot exactly
  as before. Works at phone width and iPad landscape with 48px targets.
  Gates pass, Gauntlet green, merged, production checked, phone test in
  `.avengers/status.md`.
- **Out of scope:** the Recipes page list itself (no source line there, Q6);
  any database change (no new "how it was added" field, Q2); Quick pick, Ask
  AI and "type something else" in the slot sheet; Weekly Planning files the
  parallel Build 9 session owns (`WeeklyPlanSession.tsx`,
  `src/app/actions/weeklyPlan.ts`, the topic sheet).

## Bryce's calls

Mock: https://claude.ai/artifact/LuhDd875rFrJmw9KX6p2h3 (copy in the
planning chat's notes folder, `mocks/recipe-picker-browse.html`). Bryce, via
the planning chat 2026-11-30: "I allow both", meaning all six as recommended:

1. Opens on the Cookbooks tab.
2. Source = the link's website name (no `www.`), or "Added by hand" when
   there is no link.
3. Preselect the tag whose name matches the slot (case-insensitive); none if
   no such tag.
4. All filters: reuse `RecipeFilterBar` + `applyRecipeFilters` as-is.
5. A "Not in a cookbook" row (only when such recipes exist).
6. No source line on the Recipes page list in this build.

Fury's own small calls (structure, not content): empty cookbooks are left
out of the picker (nothing to pick); one filter state is shared across the
tabs and cookbooks so a chosen filter sticks while browsing.

## Danger register

From AGENTS.md, absolute: no `db:seed`/`db:reset`; never touch the `User`
table; migrations additive only (none expected here); the dev branch holds
real family data, treat as private; never `git add -A` or `git add .`;
no direct push to `main`; secrets never in git or chat.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`

## Assembled

- Stark + Vision (always).
- Strange: the picker is what Emily sees, on two surfaces and two widths.
- Captain: out. One new component, one small lib file and one loader, under
  ~400 lines; Vision carries the file-size and dependency checks.
- Banner: out. Fury read the code inline (small, familiar area).

## Contracts

### C1 — Turn the slot sheet's recipe list into a cookbook/filter browser shared by both surfaces

- **Status:** DONE (tsc, eslint, both test runs, build green; grep of `@/components` in src/lib empty)
- **Boundaries:** may touch: `src/lib/recipePicker.ts` (new: pure helpers),
  `src/lib/recipePicker.test.ts` (new), `src/lib/recipePickerRead.ts` (new:
  the one server loader), `src/components/RecipePicker.tsx` (new),
  `src/components/SlotEditSheet.tsx`, `src/components/MealPlanList.tsx`,
  `src/components/WeeklyPlanMeals.tsx`,
  `src/components/WeeklyPlanSessionStep.tsx` (only the one prop line that
  passes recipes), `src/lib/weeklyPlanMealsRead.ts`,
  `src/app/(app)/kitchen/cooking/meal-plan/page.tsx`. · must not touch:
  `src/components/WeeklyPlanSession.tsx`, `src/app/actions/weeklyPlan.ts`,
  any topic sheet, `prisma/schema.prisma`, `src/components/RecipeFilterBar.tsx`,
  `src/lib/recipeFilters.ts`, `src/components/TagFilterChips.tsx`,
  `src/components/RecipesBrowser.tsx`, `src/components/RecipeList.tsx`,
  `package.json`.
- **Verification:** the Gauntlet above, all green; `npm test` count goes up
  by the new tests.
- **Evidence required:** command outputs (tail) for every Gauntlet command;
  the new test names; `wc -l` of every touched file; the diff stat.
- **Done criteria:** both callers get their picker data from the one loader
  in `recipePickerRead.ts`; filtering goes only through
  `applyRecipeFilters`; source label and slot-tag matching are pure, tested
  functions; Fury reads the diff.
- **Status (final):** DONE at 74cb25c. Gauntlet green (Fury re-ran with
  node_modules installed: tsc, eslint, npm test 2655/2655, TZ=UTC 2645 pass
  10 skipped, build ok).
- **Report:** 4 new files, 6 edited; 7 new tests; judgment calls: the
  Cookbooks-tab search ignores hidden filters; rating shows as a warn star.

### F1 — Vision pass 1 fixes

- **Status:** DONE (tsc, eslint, both test runs, build green; grep of `@/components` in src/lib empty)
- **Boundaries:** may touch: `src/lib/recipePicker.ts`,
  `src/components/RecipePicker.tsx` · must not touch: everything else.
- **Objective:** (a) BLOCKER: `src/lib/recipePicker.ts` must not import from
  `components/` (STRUCTURE.md dependency direction). Declare a local
  `PickerTag = { id: string; name: string }` and drop the import. (b) NOTE
  taken: with no typed query, the empty list says "No recipes match these
  filters." instead of "...that search."
- **Verification:** the Gauntlet; `grep -rn "@/components" src/lib` → none.
- **Evidence required:** command tails, the grep, the diff.
- **Done criteria:** Fury reads the diff; Vision re-gates.

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCKED | lib imports a components type (STRUCTURE.md dependency direction) | misleading empty text with a preselected tag (taken in F1); "Snacks" slot won't match a "Snack" tag (per call 3); a second meals step would load the library twice (harmless today); serialization, drill-down state, callers, sizes all checked fine |
| 1 | Strange | — | — | — |

## Handoff log

- 2026-11-30: mock published, Bryce answered all six as recommended. C1
  written and dispatched to Stark.

## Delivery

- **Shipped:** pending.
- **Shipped check:** pending.
- **Deliberate leftovers:** source line on the Recipes page (Q6); telling
  typed, photo and pasted recipes apart needs a database field (Q2).
