# Mission 120: Pick a picture (habit pictures PR 2)

**Project:** family-hub (Marshee)
**Status:** DELIVERING (all gates PASS)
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

Answers: Bryce, relayed by the planning chat 2026-12-05, quoted: "all yes on
the 7". So, as recommended:

1. A "Picture" row in the form (current picture, why line, Change); Change
   opens a sheet: search, the suggested picture and "No picture" first,
   then the 16 groups.
2. Idea chips show a small picture; tapping an idea fills its picture.
3. The 16 group names stay as they are (no longer provisional).
4. A name starting with Skip, Stop, Quit, Don't, Avoid or No matches only
   the "No ..." pictures (no-sugar, no-soda, no-fast-food, no-late-snacks,
   no-phone, no-spend-day, screen-time-limit), else the outline icon.
5. "Run" and "5k" match go-for-a-run; "errands" and "run errands" match
   grocery-shopping; "Run the dishwasher" stays on load-dishwasher.
6. "Load the dishes" goes to load-dishwasher ("load dishes").
7. "Kitchen dance party" gets game-night; "Call a parent or sibling" gets
   call-grandparents.

Fury's call (structure, not design): `HabitForm` also lives inside Weekly
Planning's sheets, and DESIGN.md forbids stacked modals. So on a page the
picker is a sheet; when the form is already inside a sheet (`onSaved` set)
the same picker body takes over the form's view in place and Done returns to
the form (DESIGN.md's "one sheet with an internal view" rule).

## Contracts

Saved value rule (all contracts): `Habit.picture` null = follow the name
(auto), a library id = picked, `none` = No picture. Tapping the suggested
picture (or the tile equal to it in its group) sets null, so a rename keeps
following the name.

### C1: library, matcher, search, ideas (Stark)

- **Objective:** the matcher follows answers 4 to 6, a pure grouped search
  exists for the picker, ideas carry a picture (answer 7), and the dormant
  groups comment is gone.
- **May touch:** `src/lib/habits/habitPictures.ts`,
  `src/lib/habits/pictureFor.ts`, `src/lib/habits/habitPictures.test.ts`
  (or a new `src/lib/habits/pictureFor.test.ts`), `src/lib/habitIdeas.ts`,
  `src/lib/habitIdeas.test.ts`, `STRUCTURE.md` (the `habitIdeas.ts` entry
  and the habit pictures rule only), `docs/structure/habits.md` ("Habit
  pictures" section only), `.avengers/plans/habits-ideas.md` only if its
  test demands it.
- **Must not touch:** components, `prisma/`, `package.json`,
  `src/lib/habitsToday*`, anything else.
- **Work:** keywords per answers 5 and 6 (keep the file's "no bare shared
  word" comment true: name the `run` exception in it); a quit-word rule in
  `matchPicture` (first word of the raw title, case-insensitive: skip, stop,
  quit, don't/dont, avoid, no) limiting candidates to an exported
  `HABIT_QUIT_PICTURES` list in `habitPictures.ts`; `searchHabitPictures(query)`
  in `pictureFor.ts` returning `{ group, pictures }[]` in
  `HABIT_PICTURE_GROUPS` order, empty groups dropped, empty query = all 161,
  each query word a prefix of some normalized word of the label or a
  keyword; `HabitIdea.picture: HabitPictureId` on every idea (explicit; equal
  to today's match except the two in answer 7); replace the "Dormant until"
  comment (caller: the picker) and the "provisional" note on group names.
  STRUCTURE.md: `habitIdeas.ts` may also import `habits/habitPictures.ts`
  (data only, imports nothing).
- **Verification:** `npx tsc --noEmit`; `npx eslint` on touched files;
  `npm test`; the TZ=UTC direct run. Tests must cover: "Skip breakfast" and
  "Stop snacking" not eat-breakfast (null / a no- picture), "No phone in
  bed" still no-phone, "No screens at dinner" still screen-time-limit,
  "Run", "Run 5k" go-for-a-run, "Run the dishwasher" load-dishwasher, "Run
  errands" grocery-shopping, "Load the dishes" load-dishwasher, "Unload the
  dishes" unload-dishwasher; search: "tee" finds brush-teeth, "" gives 161
  in 16 groups, nonsense gives []; every idea's picture is a library id,
  the two answer-7 ideas have theirs.
- **Evidence:** the commands and their pass counts; one mutation each for
  the quit rule and the search prefix rule, shown caught.
- **Done:** all green, boundaries kept, one commit.

### C2: the picker UI (Stark, after C1)

- **Objective:** the form's Icon picker is replaced by the approved Picture
  row and picker; the form saves `picture`; idea chips show pictures.
- **May touch:** new `src/components/HabitPicturePicker.tsx` (and one
  companion file if a cap needs it), `src/components/HabitForm.tsx`,
  `src/components/useHabitFormState.ts`, `src/components/IdeaChips.tsx`
  (optional pictures prop; GoalForm and PlanItemSheet unchanged),
  delete `src/components/HabitIconPicker.tsx` if nothing else imports it,
  `STRUCTURE.md` / `docs/structure/habits.md` lines naming these files.
- **Must not touch:** `src/lib/**` (C1 owns it), `prisma/`, actions,
  `package.json`.
- **Work and wording (approved in the mock):** a "Picture" field: a 72px
  rounded square (picture, or the habit's outline icon via `HabitIcon`),
  the picture's label (or "Outline icon"), a why line: auto with a match
  "Matched from the name. Changes if you rename it."; auto, no match "No
  picture matches the name yet. It shows the outline icon."; none "No
  picture: it keeps the outline icon."; picked "You picked this. It stays if
  you rename it."; a "Change" button (48px). The picker: title "Pick a
  picture", a "Done" button, a search field "Search pictures"; with no
  query a first section headed `For “<name>”` (or `For “this habit”`) with
  the suggested tile (badge "Suggested") and a "No picture" tile; then the
  group headings and their tiles (picture + label, 48px+ targets, the
  picked one ringed with a check, `aria-pressed`); no results: `No pictures
  match “<q>”. Try another word, or pick No picture.` Phone: bottom sheet;
  wider: centered dialog (house sheet manners: dim, Escape, focus in and
  back). Form inside a sheet (`onSaved` set): the picker takes over the
  form's view in place instead. `pickIdea` sets picture null when the
  idea's picture equals `matchPicture(idea.title)`, else the idea's
  picture. `toInput` sends `picture`. Lucide outline icons only for chrome.
  Text in rem, container-sized columns (STRUCTURE.md rule 1).
- **Verification:** the Gauntlet; `rg HabitIconPicker src` empty (or
  justified).
- **Evidence:** gauntlet output; screenshots are Strange's job.
- **Done:** green, boundaries kept, one commit.

### C3: split `habitsToday.test.ts` by concern (Stark, parallel to C1)

- **Objective:** Captain's standing NOTE (missions 118, 119): split the
  438-line file by concern with no test lost or changed.
- **May touch:** `src/lib/habitsToday.test.ts` and new
  `src/lib/habitsToday*.test.ts` files beside it (covered by the existing
  `src/lib/*.test.ts` glob), the size lines for them in
  `docs/structure/habits.md` "Size watch" only.
- **Must not touch:** everything else.
- **Verification:** test count before and after identical in `npm test` and
  the UTC run; `git diff --stat`.
- **Done:** same counts, every new file under the cap, one commit.

### F1: pass 1 fixes (Stark, one batch)

- **Objective:** clear all five pass-1 blockers plus the cheap notes, no
  change to Bryce's approved screen or wording.
- **May touch:** `src/lib/habits/pictureFor.ts`, `pictureFor.test.ts`,
  `habitPictures.ts`, `habitPictures.test.ts`, `src/lib/habitsToday*.test.ts`
  (rename and headers), `src/lib/habitsTodayFixtures.ts` (move to
  `src/lib/testing/habitsTodayFixtures.ts`), `src/components/HabitPicturePicker.tsx`,
  `HabitPictureField.tsx`, `useHabitFormState.ts`, `docs/structure/habits.md`,
  `STRUCTURE.md` (size lines only).
- **Fixes:** (1) Vision: a lone "run" loses every tie (scores 0.5); tests
  "Run the vacuum" vacuum, "Run the dryer" switch-to-dryer, "Run the
  laundry" do-laundry, "Run" and "Run 5k" go-for-a-run; mutation shown.
  (2) Captain: `habitPictureLabel(id)` in `habitPictures.ts`,
  `shownPictureLabel(habit)` in `pictureFor.ts`; the field and picker use
  them, no component calls `pictureFor`. (3) Captain: rename
  `habitsToday.test.ts` to `habitsTodayRows.test.ts`; all five headers name
  `habitsToday.ts` and their siblings; Hours file uses the shared fixtures.
  (4) Captain: fixtures move to `src/lib/testing/`. (5) Strange: picker keeps
  its height while searching (sheet and takeover), header and search sticky.
  Notes taken: `pictureToSave(title, id)` in `pictureFor.ts` used by both
  callers; `pictureFor` starts from `toHabitPicture`; takeover focus without
  the flush scroll; `focus-visible:outline-none` on the frame;
  `line-clamp-3` labels; search icon gap at Largest; drop unused `setIcon`;
  Captain's habits.md amendment; true size numbers.
- **Verification:** the full Gauntlet; habitsToday* still 46 tests.
- **Done:** green, boundaries kept.

### F2: pass 2 design fixes (Stark)

- **May touch:** `src/components/HabitPicturePicker.tsx` only.
- **Fixes:** inline frame `min-h-[90vh]`; `<Search size={18}>` with no rem
  classes, keep `pl-11`; sticky block `-top-4 pt-5` (no strip); frames use
  `focus-visible:!outline-none`.
- **Verification:** tsc, eslint, npm test, build.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCKED | 1 | Gauntlet green (tsc 0, eslint 0 errors, Denver 3090, UTC 3080 + 10 skipped, prisma valid, build 0). BLOCKER: bare "run" wins one-word ties, so "Run the vacuum" became go-for-a-run (was vacuum); also dryer, washer, laundry, sprinklers. Fix: a lone "run" loses every tie. Notes: C3's real count is 46 tests, not 53 (the C3 commit message is wrong; nothing lost); saved value rule holds; stale-id why line edge; IdeaChips class change reaches GoalForm and PlanItemSheet; quit edge cases fine; no focus trap (house pattern). |
| 1 | Strange | BLOCKED | 1 | Harness method (deleted, `.next/dev` cleared). BLOCKER: searching shrinks the sheet (and the takeover's outer sheet) so the search field drops under a phone keyboard; a second tap hit the dim and closed it. Fix: fixed height, sticky header and search. Notes: empty message says "pick No picture" while that tile is hidden (Bryce); current pick not shown in the For section (Bryce); takeover top flush; focus ring on the frame; 820 labels clamp; xxl search icon gap; quit-kind ignored by the matcher; Ministering chip faint. Wording, why lines, saves, Escape and focus all correct. |
| 1 | Captain | BLOCKED | 3 | BLOCKERS: `HabitPictureField` calls `pictureFor` itself (habits.md rule; fix: `habitPictureLabel`, `shownPictureLabel`); second split of habitsToday tests keeps the bare name and headers don't list siblings (STRUCTURE.md; rename to `habitsTodayRows.test.ts`); `habitsTodayFixtures.ts` belongs in `src/lib/testing/`. Notes: Hours test duplicates fixtures; the save-null rule written twice (`pictureToSave`); `pictureFor` from `toHabitPicture`; field's 4.5rem square; stale size numbers; unused `setIcon`; "Costco run" now the runner (Bryce's phone check). Drafted a habits.md amendment. |
| 2 (F1) | Vision | PASS | none | Gauntlet green (Denver 3092, UTC 3082 + 10 skipped, build 0); boundaries clean; 53 = 46 + 7 confirmed; mutation re-run caught. Notes: a lone run with no other match now shows the runner where main showed the icon ("Run the washer", "Run the sprinklers", "Run the Roomba", "Costco run"): Bryce's phone check; stale-id why line edge stays; scrollIntoView in the page sheet unverified on iOS; sticky header padding assumption. |
| 2 (F1) | Strange | BLOCKED | 2 | Page sheet now holds still; sticky header works; takeover not flush; 820 labels fit; Goal and Plan idea chips unchanged. BLOCKERS: takeover, first keystroke drops the picker 64px and puts the outer Cancel where Done was (frame shorter than the outer sheet; fix `min-h-[90vh]`); at Largest text the search icon overlaps the placeholder (rem sizing doubles with the svg zoom; fix back to `size={18}`). Notes: 16px strip above the sticky header; `focus-visible:outline-none` loses to the unlayered global rule. |
| 2 (F1) | Captain | PASS | none | All three BLOCKERs cleared and every note taken; doc text true; sizes match `wc -l`. Notes: field imports `matchPicture` for its why line (fine); `pictureToSave` could return a narrower type; habits.md 422 and habitsToday.ts 395 trend. |
| 3 (F2) | Vision | PASS | none | tsc 0, eslint 0 errors, 3092 pass, build 0; boundary exact; `focus-visible:!outline-none` compiles to an important rule that beats the global ring; `-top-4` valid (used in ActionCircle). |
| 3 (F2) | Strange | PASS | none | Spot check: takeover holds (Done 103/151 at 375x667 through typing), xxl icon gap 7px, sticky header flush, page sheet holds in light and dark. Notes: `pl-12` for a wider xxl gap; empty message (Bryce's A). |

## Delivery

- **Branch:** `claude/modest-goldstine-5302f9`, merged with `origin/main`
  (PR 209's record commit) before the PR.
- **Gates:** Captain PASS (pass 2); Vision PASS (pass 2, and pass 3 on F2);
  Strange PASS (pass 3 spot check). Fix batches F1 and F2.
- **Migration:** none. **Test data:** none; Strange's harness pages were
  unauthenticated fixtures and were deleted each pass.
- **Bryce's checks:** top of `.avengers/status.md`, "Pick a picture".
- **Deliberate leftovers:** "Habit pictures follow-ups (missions 118 and
  120 gate NOTEs)" in `.avengers/status.md`, including Bryce's open A and B.
- **Next:** PR 4, Celebration sizes, in its own chat and worktree.

Record note: the C3 commit message's "53 tests" counts the whole
`habitsToday*` glob, Hours included (46 in the split files plus Hours' 7,
F1's per-file table); Vision counted the four split files alone. Both true.
