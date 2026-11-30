# Mission: Recipe picker browses like the Recipes page

**Project:** family-hub (Marshee)
**Status:** DELIVERED (merge pending at time of writing; see Delivery)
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

### F2 — Strange pass 1 fix: the preselected slot tag must be visible

- **Status:** DONE at 3382f80 (Stark: tsc, npm test 2659/2659, TZ=UTC 2649 pass 10 skipped, build ok; Fury: full eslint clean, diff read)
- **Boundaries:** may touch: `src/lib/recipePicker.ts`,
  `src/lib/recipePicker.test.ts`, `src/components/RecipePicker.tsx` · must
  not touch: everything else (`RecipeFilterBar.tsx`, `TagFilterChips.tsx`
  stay as they are).
- **Objective:** the tag chip row in the picker shows the slot's tag right
  after "All", as the approved mock's screens 2 and 3 do ("All (18)",
  "Dinner (15)" lit). Add a pure, tested helper `tagsWithSlotFirst(slot,
  tags)` in `recipePicker.ts` that returns a new array with the tag matching
  `tagIdForSlot(slot, tags)` moved to the front and the rest in their
  existing order (same array contents when no tag matches). `RecipePicker`
  passes that ordered list to `RecipeFilterBar` and uses it nowhere else.
- **Verification:** the Gauntlet; new tests: match moves to front, order of
  the rest kept, no match returns same order, case-insensitive.
- **Evidence required:** command tails, test names, the diff.
- **Done criteria:** Fury reads the diff; Strange re-gates.

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCKED | lib imports a components type (STRUCTURE.md dependency direction) | misleading empty text with a preselected tag (taken in F1); "Snacks" slot won't match a "Snack" tag (per call 3); a second meals step would load the library twice (harmless today); serialization, drill-down state, callers, sizes all checked fine |
| 2 | Vision | PASS (at 0b71f21) | none | F1 verified: no `@/components` import in src/lib; empty text correct; Gauntlet re-run green |
| 1 | Strange | BLOCKED (at 0b71f21) | preselected slot tag chip is off screen (x=623 at 375px), so the list looks unfiltered while a Dinner filter hides most recipes; fix F2 | Weekly Planning Meals step not pixel-checked (dev data has no meals topic; same `SlotEditSheet` and `picker` prop, code read only, goes in Emily's phone test); rating star is filled `--warn` like `RecipeStars` (DESIGN.md exception or `--star`, app-wide follow-up); A to Z button 46x36 in `RecipeFilterBar` (older, follow-up); long list scrolls the header away (polish); drill-down keeps the tabs (works, accepted); iPad cookbook rows 640px wide (optional); "All recipes" vs "All Recipes" (mock wording) |
| 2 | Strange | PASS (at 3382f80) | none | lit slot chip measured right after All in a big cookbook, a 0-Dinner cookbook, All recipes (375) and an iPad drill-down (1180); no duplicate chip, counts right |

## Handoff log

- 2026-11-30: mock published, Bryce answered all six as recommended. C1
  written and dispatched to Stark.
- 2026-11-30: C1 done (74cb25c). Vision pass 1 blocked; F1 (0b71f21);
  Vision pass 2 PASS. Strange pass 1 blocked on the hidden slot chip; F2
  (3382f80); Strange pass 2 PASS. Phone test added to `.avengers/status.md`.

## Delivery

- **Shipped:** branch `claude/recipe-picker-browse-bdf6aa`, commits 74cb25c
  (C1), 0b71f21 (F1), 3382f80 (F2) plus this record commit, via a PR to
  `main`.
- **Shipped check:** `git log origin/main..HEAD` after the merge; production
  deploy checked on Vercel.
- **Not pixel-checked before merge:** Weekly Planning's Meal plan step (dev
  data has no meals topic). Same component and prop as Meal Plan; Emily's
  phone test covers it.
- **Follow-ups from the gates:** recipe rating stars are filled `--warn`
  app-wide (DESIGN.md says only stars use `--star`, nothing else filled):
  reconcile the rule; the A to Z sort button in `RecipeFilterBar` is 46x36,
  under the 44px floor.
- **Deliberate leftovers:** source line on the Recipes page (Q6); telling
  typed, photo and pasted recipes apart needs a database field (Q2).
