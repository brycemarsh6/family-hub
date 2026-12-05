# Mission 118: Habit pictures PR 1, "Pictures show up"

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR 207, auto-merge on; all three gates PASS)
**Started:** 2026-12-04 · **Updated:** 2026-12-04
**Plan:** `.avengers/plans/habit-pictures-v1.md` (rung 1 of 5). Mock:
https://claude.ai/artifact/3LQkAUtCdJRmHa8Hr5vGxz
**Branch:** `claude/habit-pictures-pr1`, cut from `origin/main` at `debf64b7`.

## Brief

- **Goal:** every habit and chore shows a colorful flat picture where it
  shows an outline icon today, picked automatically from its name, with no
  setup. Ledger (4) can't read; pictures let him find "brush teeth".
- **Done means:** `src/lib/habits/habitPictures.ts` lists exactly the 161
  ids in `public/habit-pictures/` (a test proves both directions);
  `pictureFor` (saved picture, then best name match, then the outline icon;
  `none` keeps the icon) is pure and tested on the look-alikes (sweep / mop /
  vacuum, the five prayers, load / unload dishwasher); `Habit.picture
  String?` exists through an additive migration, validated in
  `habitInput.ts`, written through `habitWrites.ts` / `habitRows.ts`,
  accepted by the Assistant API like `icon`; `HabitPicture` replaces
  `HabitIcon` at every render site at today's sizes; DESIGN.md carries the
  habit-picture exception; the Gauntlet, Vision, Strange and Captain pass;
  the PR is merged and production deploys.
- **Out of scope (later rungs):** the picture picker (the form's Icon picker
  stays as is, PR 2), the Habits look setting and layouts (PR 3), celebration
  sizes (PR 4), dashboard widget sizing and docs (PR 5). Habit ideas getting
  saved pictures is PR 2. No new API endpoint (so `api.updated` does not
  fire).

## Decisions (Fury, structure; Bryce approved the plan)

1. **Library and matcher are two files.** `habitPictures.ts` is data only
   (ids, label, group, keywords) with `HABIT_PICTURE_IDS` and
   `isHabitPicture`. `pictureFor.ts` holds the tokenizer, the matcher and
   `pictureFor`. Both are pure (no imports beyond each other), so client
   components may import them.
2. **The match is worked out where the picture is drawn**, inside
   `HabitPicture`, from `picture` and `title`. No stored data changes, so
   existing habits get pictures the moment this ships, and a renamed habit
   gets a new match at once.
3. **`none` is a stored value** meaning "keep the outline icon". An unknown
   stored id (a picture removed in future) falls back to the name match, not
   to a broken image.
4. **Group names are provisional** (data only; nothing in PR 1 shows them).
   PR 2's picker shows them and Bryce confirms the words there.
5. Plain `<img>`, never `next/image` (plan). `alt=""` because the habit's
   name is always beside it or in the control's label, the same as today's
   `aria-hidden` icon.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev runs on the Neon `dev` branch only (`ep-hidden-pine-a6ajzk11-pooler`,
  as in missions 113 and 114; the worktree's `.env` checked 2026-12-04).
  A `DATABASE_URL` on any other host: stop.
- Never `npm run db:seed`, `db:reset`, `prisma migrate dev`, `migrate reset`,
  `db push`. Builders never touch a database. Builders write the migration
  SQL with `npx prisma migrate diff` (no database). Fury reads the SQL and
  applies it to the dev branch with `npx prisma migrate deploy` after
  checking the host. Additive only.
- The dev branch holds real family data, including password hashes: private.
  Habit titles read from it are never copied into the repo.
- No saves on the dev branch during gating (Strange looks; it does not edit
  habits).
- Stage by explicit path, never `git add -A` / `git add .`; the pictures are
  already on `main` (PR 203), so nothing under `public/habit-pictures/` is
  staged. `git show --stat HEAD` after each commit.
- `npm test` pins Denver; UTC is proven only by the direct command below.
- No direct push to `main`: branch, PR, Gauntlet, merge.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npx prisma validate`
- `npm run build`

## Assembled

- Stark + Vision (always).
- Banner: yes, once, to map every habit-icon render site back to its query
  (about 17 sites, several data shapes).
- Strange: yes, every habit list changes how it looks.
- Captain: yes, new files, a migration, a diff across ~20 files (plan says
  Captain on PR 1).

## Contracts

Run in order C1, C2, C3, C4 (C2 imports C1's exports; C3 needs C2's
column; C4 needs C3's fields). Preflight flags `prisma/schema.prisma` and
`DESIGN.md` as over the hard cap: both are exempt (STRUCTURE.md, "The caps
govern source files, not documents": the schema and markdown are outside
the caps).

### C1 - the picture library and the matcher

- **Objective:** a pure, tested library of the 161 pictures and a
  `pictureFor` that picks one for a habit.
- **Boundaries:**
  - may touch: new `src/lib/habits/habitPictures.ts`,
    new `src/lib/habits/pictureFor.ts`,
    new `src/lib/habits/habitPictures.test.ts`.
  - must not touch: everything else. No component, no schema, no
    `habitVocabulary.ts` (past its soft cap), no `src/lib/match.ts` (food
    search, not reused), no `package.json` (`src/lib/habits/*.test.ts` is
    already in the test glob), nothing under `public/`.
- **What to build:**
  - `habitPictures.ts`, data only, no imports. `HABIT_PICTURES`: a readonly
    array of `{ id, label, group, keywords }`, one line per picture where it
    fits, in the mock's order, which is exactly this list grouped:
    - Faith and family: morning-prayer, night-prayer, couples-prayer,
      family-prayer, personal-prayer, study-scriptures,
      couples-scripture-study, family-scripture-study, book-of-mormon,
      conference-talk, go-to-church, temple, family-home-evening,
      ministering, pay-tithing, journal, gratitude, fasting, serve-someone
    - Morning and bedtime: wake-up, make-bed, get-dressed, lay-out-clothes,
      brush-teeth, floss, brush-hair, wash-face, wash-hands, take-a-bath,
      take-a-shower, use-the-potty, pajamas, bedtime-story, lights-out,
      bedtime, eat-breakfast, pack-backpack, shoes-on
    - Health and fitness: work-out, go-for-a-walk, go-for-a-run, bike-ride,
      stretch, sports-practice, play-outside, sleep-8-hours, medication,
      vitamins, drink-water, glass-of-water, eat-protein, eat-vegetables,
      eat-fruit, no-sugar, no-soda, no-fast-food, no-late-snacks,
      cook-dinner, meal-prep, track-food
    - Mind: read-a-book, meditate, no-phone, screen-time-limit,
      time-outside, call-a-friend, learn-something, quiet-time
    - School and practice: homework, reading-time, practice-piano,
      practice-instrument, spelling-words, math-practice, flashcards,
      library-books, school-folder
    - Kitchen: load-dishwasher, unload-dishwasher, wash-dishes, dry-dishes,
      wipe-counters, set-the-table, clear-the-table, clear-plate,
      put-groceries-away, clean-fridge, clean-microwave, pack-lunch
    - Tidy and clean: dust, clean-bathroom, clean-toilet, clean-mirror,
      clean-windows, tidy-living-room, pick-up-toys, clean-room,
      books-on-shelves, shoes-in-closet, change-sheets, empty-trash,
      take-out-trash, take-out-recycling, declutter
    - Laundry: clothes-in-hamper, do-laundry, switch-to-dryer, fold-laundry,
      put-clothes-away, match-socks, iron-clothes
    - Floors: sweep, vacuum, sweep-porch, clean-baseboards, mop
    - Yard and outside: mow-lawn, water-plants, weed-garden, rake-leaves,
      shovel-snow, bins-to-curb, bring-bins-in, wash-car, get-the-mail
    - Pets: feed-pet, pet-water, walk-dog, clean-litter-box, brush-pet,
      pick-up-dog-poop, feed-fish
    - Errands: get-gas, grocery-shopping, return-package,
      pick-up-prescription, clean-out-car
    - Money: budget, track-spending, no-spend-day, save-money, pay-bills,
      check-accounts, allowance
    - Work: sales-follow-up, deep-work, inbox-zero, plan-tomorrow,
      weekly-review
    - Love and kindness: date-night, one-on-one-time, family-dinner,
      call-grandparents, thank-you-note, kind-words, help-a-sibling,
      game-night
    - Home care: change-air-filter, check-smoke-alarm, water-softener-salt,
      plan-meals
    Also export `HABIT_PICTURE_GROUPS` (the 16 names in that order),
    `HABIT_PICTURE_IDS`, `type HabitPictureId`, `HABIT_NO_PICTURE = "none"`, and
    `isHabitPicture(x: unknown): x is HabitPictureId`. Labels are plain
    sentence case ("Brush teeth", "Book of Mormon", "Sleep 8 hours", "Use
    the potty").
  - Keywords: 2 to 6 short phrases each, the words a family would actually
    type for that habit ("brush teeth", "teeth", "toothbrush"). **Never a
    bare generic word** that many habits share: clean, wash, eat, go, put,
    take, pick, check, family, time, night, morning, plan, practice, read,
    room, living room, kitchen, dinner (except as noted in the tests). A
    phrase is the more specific, the more words it has.
  - `pictureFor.ts`: `normalizeWords(text)` (lower case; anything not a
    letter or digit is a space; drop the stop words a, an, the, my, your,
    our, his, her, their, to, of, and, for, with, at, by, be, some; drop
    single letters; strip a trailing "s" from words over 3 letters that
    don't end "ss", then "ing" from words over 5 letters; keep in, on, out,
    up, no, off). `matchPicture(title): HabitPictureId | null`: a picture
    scores the word count of its longest phrase (its label counts as a
    phrase, its keywords too) whose words **all** appear in the title's
    words, any order; the highest score wins; a tie goes to the picture
    earlier in `HABIT_PICTURES`; no phrase matched means null. Build the
    normalized index once (module level or lazily), not per call.
    `pictureFor(habit: { picture: string | null; title: string }):
    HabitPictureId | null`: `"none"` → null; a valid saved id → it; anything
    else (null, unknown id) → `matchPicture(title)`. Null means "draw the
    outline icon".
  - Header comments in both files say what they are, in plain words, like
    the neighbouring `src/lib/habits/*.ts` files.
- **Tests** (`habitPictures.test.ts`), each a `test()`:
  - Every id in `HABIT_PICTURE_IDS` has `public/habit-pictures/<id>.webp`,
    and every `.webp` there has an id (read the folder with `node:fs`,
    path from the repo root via `import.meta.dirname` or `process.cwd()`).
    Count is 161. Ids are unique. Every group in `HABIT_PICTURE_GROUPS` is
    used and every picture's group is in it. Every picture has 1+ keywords.
  - Look-alikes, exact expected ids: "Sweep" → sweep; "Sweep the floor" →
    sweep; "Sweep the porch" → sweep-porch; "Mop" → mop; "Mop the kitchen
    floor" → mop; "Vacuum" → vacuum; "Vacuum the living room" → vacuum;
    "Vacuum the floors" → vacuum; "Tidy the living room" → tidy-living-room.
  - Prayers: "Morning prayer" → morning-prayer; "Night prayer",
    "Evening prayer", "Bedtime prayer" → night-prayer; "Family prayer" →
    family-prayer; "Couple prayer", "Couples prayer" → couples-prayer;
    "Personal prayer", "Prayer", "Say my prayers" → personal-prayer.
  - Dishwasher: "Load the dishwasher", "Load dishwasher", "Run the
    dishwasher" → load-dishwasher; "Unload the dishwasher", "Empty the
    dishwasher" → unload-dishwasher.
  - A handful more: "Brush teeth", "Brush your teeth" → brush-teeth;
    "Brush hair" → brush-hair; "Take out the trash" → take-out-trash;
    "Feed the pets" → feed-pet; "Walk the dog" → walk-dog; "Make the bed" →
    make-bed; "Scripture study" → study-scriptures; "Family scripture
    study" → family-scripture-study; "Shoes on" → shoes-on; "Put shoes in
    the closet" → shoes-in-closet; "Do a load of laundry" → do-laundry.
  - Misses: "" → null, "Zzqx" → null, "Call the plumber" → null.
  - `pictureFor`: saved valid id wins over the title; `"none"` → null even
    when the title matches; an unknown saved id falls back to the title;
    null saved → title match.
  - Determinism: every `HABIT_PICTURES` label run through `matchPicture`
    returns that picture's own id (each picture is the best match for its
    own label). If a label can't win honestly, fix its keywords or the
    other picture's, never special-case the test.
- **Verification:** `npx tsc --noEmit` (0), `npx eslint src/lib/habits`
  (0 errors), `node --import tsx --test src/lib/habits/habitPictures.test.ts`
  (all pass), `npm test` (all pass, count = before + new).
- **Evidence required:** the test count before and after; the new test
  file's output; `wc -l` of the three files; the labels-match-themselves
  test passing.
- **Done criteria:** Vision can re-run the tests; the file/id test fails if
  a `.webp` is renamed (Vision will mutation-test it).

### C1b - keyword fixes from Fury's probe of the habit ideas

- **Objective:** the built-in habit ideas and the commonest kid words get
  the right picture. Fury ran every title in `src/lib/habitIdeas.ts` plus
  common kid words through `matchPicture` (the dev branch holds only test
  habits, so there were no real titles to try). Misses and wrong picks below.
- **Boundaries:**
  - may touch: `src/lib/habits/habitPictures.ts` (keywords only),
    `src/lib/habits/habitPictures.test.ts`.
  - must not touch: `src/lib/habits/pictureFor.ts` (the rules stay), and
    every C2 file (C2 runs at the same time).
- **What to change** (expected result after the arrow; add the smallest
  phrases that get there without breaking any existing test):
  - "In bed by 10", "Bed by 8" -> bedtime (a bare "bed" on bedtime is
    fine: "make bed", "no phone in bed", "change sheets" all win on two
    words).
  - "Read", "Reading" -> read-a-book (a bare "read" is now allowed on
    read-a-book only; "Read scriptures" must still go to study-scriptures).
  - "Call a parent or sibling", "Call mom", "Call dad" -> call-a-friend
    (today the first goes to help-a-sibling).
  - "Home for dinner" -> family-dinner.
  - "Go on a family hike", "Hike" -> go-for-a-walk.
  - "Try a new recipe" -> cook-dinner.
  - "Kitchen reset before bed" -> wipe-counters.
  - "No impulse buys" -> no-spend-day.
  - "Plan the work week" -> weekly-review.
  - "Work on a skill for 30 minutes" -> learn-something.
  - Keep: "Dinner", "Chores", "Help mom", "Kitchen dance party" -> null.
- **Tests:** one `test()` "habit ideas and kid words" asserting every line
  above, plus: every title in `HABIT_IDEAS` (all life areas) and
  `CHORE_IDEAS` (import both from `../habitIdeas`) except "Kitchen dance party" gets a non-null picture.
- **Verification:** `node --import tsx --test src/lib/habits/habitPictures.test.ts`
  all pass (the labels-match-themselves test included), `npx tsc
  --noEmit`, `npx eslint src/lib/habits`.
- **Evidence required:** the keyword diff; test output.
- **Done criteria:** the new test passes and no old one changed.

### C2 - the Habit.picture column, validation, writes and the Assistant API

- **Objective:** a habit can store a picture id (or `none`), written only
  through the shared habit writes, and Winnie can read, set, change and undo
  it like `icon`.
- **Boundaries:**
  - may touch: `prisma/schema.prisma` (the `Habit` model only: one field
    after `icon`), new `prisma/migrations/20261204120000_habit_picture/migration.sql`,
    `src/lib/habitInput.ts`, `src/lib/habitInput.test.ts`,
    `src/lib/habits/habitRows.ts`, `src/lib/habits/habitRows.test.ts`,
    `src/lib/assistant/schemasHabits.ts`, `src/lib/assistant/schemasHabits.test.ts`,
    `src/lib/assistant/serializeHabits.ts`, `src/lib/assistant/serializeHabits.test.ts`,
    `src/lib/assistant/habitReads.ts` (its `HABIT_SELECT` only),
    `src/lib/assistant/undoModels.ts` (`HABIT_COLUMNS` only),
    `src/lib/assistant/undoPlanHabits.test.ts`,
    `src/lib/assistant/undoPlanGoals.test.ts` (its habit fixture line
    only: added after Stark's BLOCKED-ON-CONTRACT, the fixture is untyped so
    tsc could not name it),
    `src/lib/assistant/openapiHabitPaths.ts` (the field list string only).
  - must not touch: `src/lib/habits/habitPictures.ts`,
    `src/lib/habits/pictureFor.ts` (C1, import only), any component, any
    page, `src/app/actions/habits.ts` (the form sends no picture in PR 1),
    `src/lib/habitVocabulary.ts`, `package.json`, any other migration, any
    database: no `prisma migrate dev`, `migrate deploy`, `migrate reset`,
    `db push`, seed. `npx prisma generate` (no database) is allowed.
- **What to build:**
  - Schema: `picture String?` after `icon`, with a `///` comment: a picture
    id from `HABIT_PICTURES`, `none` keeps the outline icon, null means
    "match by the habit's name".
  - Migration SQL, written with `npx prisma migrate diff
    --from-schema-datamodel <temp copy of git show HEAD:prisma/schema.prisma>
    --to-schema-datamodel prisma/schema.prisma --script` (no database). It
    must be exactly one additive `ALTER TABLE "Habit" ADD COLUMN "picture"
    TEXT;` (plus Prisma's comment header). Then `npx prisma generate`.
  - `habitInput.ts`: `HabitInput` gains `picture?: string | null`
    (**optional: undefined means "leave it as it is"**, so the family's edit
    form, which sends no picture in PR 1, never wipes a picture Winnie set).
    Check beside the icon check: a defined, non-null picture that is not a
    library id and not `HABIT_NO_PICTURE` is refused with "Pick a picture
    from the list." The returned `fields` carry `picture: input.picture`
    only when it is defined.
  - `habitRows.ts`: `HabitFields` / `HabitColumns` gain `picture?: string |
    null`; `habitColumns` writes it only when defined, repaired the same way
    as `icon` (a valid id or `none` stays, anything else becomes null).
    `habitWrites.ts` needs no change if create and update both go through
    `habitColumns` (confirm; if not, stop and report BLOCKED-ON-CONTRACT).
  - Assistant: `optionalFields` accepts `picture` as one of the library ids
    or `none`, nullable, optional (same helper as `icon`); create sets
    `picture: body.picture ?? null`; patch uses `given(body.picture,
    current.picture)`; `StoredHabitFields` and `habitInputFromRow` carry it;
    `HABIT_SELECT` selects it; `toHabit` outputs it beside `icon`;
    `HABIT_COLUMNS` gets `picture: "value"` (without it undo silently
    cannot restore a picture); `openapiHabitPaths.ts` lists `picture` after
    `icon` with a few words (library id, `none`, or null).
- **Tests:** `habitInput.test.ts`: a valid id, `none`, null and undefined
  pass (undefined leaves `fields.picture` undefined); `"not-a-picture"` is
  refused with the message. `habitRows.test.ts`: `habitColumns` keeps a
  valid id and `none`, nulls a bad one, omits it when undefined.
  `schemasHabits.test.ts`: create with a picture, patch that changes it,
  patch that leaves it (given), a bad id refused. `serializeHabits.test.ts`:
  the key list includes `picture`. `undoPlanHabits.test.ts`: an undo of a
  patch that changed `picture` restores the old value (follow the file's
  existing icon or title pattern).
- **Verification:** the Gauntlet's tsc, eslint, `npm test` (Denver), the
  UTC direct command, `npx prisma validate`. No build needed here (C4 runs
  it).
- **Evidence required:** the migration SQL in full; the diff stat; test
  counts before and after in both zones; tsc and eslint tails; the line
  showing create and update both use `habitColumns`.
- **Done criteria:** Vision regenerates the SQL offline and gets the same
  text; mutation of `HABIT_COLUMNS` (removing `picture`) fails a test.

### C3 - carry picture through every habit view shape

- **Objective:** every view object that feeds a habit icon today also
  carries the habit's `picture` (title is already there), so C4 can draw
  pictures with no extra reads.
- **Boundaries:**
  - may touch: `src/lib/habitsToday.ts` (`HabitRowView`, `buildTodayRows`,
    `HabitManagerItem`, `managerItem`), `src/lib/habitsPrompts.ts`
    (`TodayPrompt` and its literal), `src/lib/choreChart.ts` (`ChartChore`
    and the base literal), `src/lib/habitsReportScope.ts` (`ReportItem`, the
    `scopedItems` literal, the year `choices` map), `src/lib/habitsReport.ts`
    (the week and other row destructures), `src/lib/habitsCalendar.ts`
    (`PlannedDayRow`, the item literal), `src/lib/habitsStatsRead.ts` (the
    planned-days `select` and row map only), `src/lib/types.ts`
    (`CalendarHabitDayView` only), `src/lib/habitsFamily.ts` (the
    `HabitStatsData` habit type and its literal), `src/lib/habitsRead.ts`
    (the `pickable` type and map only), and any `src/lib/*.test.ts` or
    `src/lib/habits/*.test.ts` whose fixtures need the new field to
    typecheck (fixture lines only, plus the tests below).
  - must not touch: any component, any page, `prisma/`, C1 and C2 files,
    `src/lib/assistant/`, `package.json`, any database.
- **What to build:** add `picture: string | null` to each shape above and
  copy it from the habit row at each mapper (Banner's map: habitsToday.ts
  `buildTodayRows` and `managerItem`, habitsPrompts.ts literal,
  choreChart.ts base literal, habitsReportScope.ts `scopedItems` and the
  year `choices` map, habitsReport.ts destructures, habitsCalendar.ts item
  literal plus `PlannedDayRow`, habitsStatsRead.ts planned-days `select`
  (`picture: true`) and its row map, habitsFamily.ts stats literal,
  habitsRead.ts pickable map). `FamilyRow` spreads `HabitRowView`, so it
  follows. Hours rows use `HabitRowView` too. Grep afterwards for every
  other construction of these types (`: HabitRowView`, `ReportItem`, etc.)
  and carry the field there too; tsc will name most of them.
- **Tests:** in the existing tests for each mapper (habitsToday,
  habitsPrompts, choreChart, habitsReportScope, habitsReport,
  habitsCalendar, habitsFamily / habitsStats, habitsManage), one assertion
  each that a habit with `picture: "brush-teeth"` comes out with
  `picture: "brush-teeth"` (add to an existing test where natural, keep it
  small).
- **Verification:** tsc 0, eslint 0 errors, `npm test` and the UTC command
  all pass.
- **Evidence required:** diff stat; the list of every shape and mapper
  touched with file:line; test counts both zones; `grep -rn "icon:
  habit.icon\|icon: row.icon\|icon: row.habit.icon\|icon: item.icon" src/lib`
  output with a `picture` beside every hit that feeds a render.
- **Done criteria:** every render site in Banner's table can read
  `.picture` from the object it already has.

### C4 - HabitPicture, the swap, and the DESIGN.md rule

- **Objective:** one component draws a habit's picture (or today's outline
  icon) and every habit icon on screen uses it at today's sizes.
- **Boundaries:**
  - may touch: new `src/components/HabitPicture.tsx`; the call sites in
    `src/components/PlanDayCard.tsx`, `src/components/ChoreChart.tsx`,
    `src/components/HabitRow.tsx`, `src/components/HabitFamilyColumn.tsx`,
    `src/components/ReportItemChooser.tsx`, `src/components/HabitRing.tsx`,
    `src/components/HabitDayPill.tsx`, `src/components/HabitStats.tsx`,
    `src/components/HabitBarsTile.tsx`, `src/components/ReportItemHead.tsx`,
    `src/components/DashboardItemPicker.tsx` (its `PickItem` type gains
    `picture?: string | null`), `src/components/HabitDayCard.tsx`,
    `src/components/HabitManager.tsx`, `src/components/HabitWeekTile.tsx`,
    `src/components/HoursHabitRow.tsx`; `DESIGN.md` (the "Outline icons
    only" bullet only); `src/lib/choreChart.ts` (the `ChartChore` type
    line only: make `picture` required, `string | null`; C3 left it
    optional because `ChoreChart.tsx` builds an optimistic `ChartChore`
    literal, which C4 gives `picture: null`, so the name match draws it).
  - must not touch: `src/components/HabitIcon.tsx` (wrapped, unchanged),
    `src/components/HabitIconPicker.tsx` and `src/components/HabitForm.tsx`
    (the picker is PR 2), everything else under `src/lib/`, `prisma/`,
    `package.json`, `src/app/globals.css`, any database.
- **What to build:**
  - `HabitPicture({ picture, title, icon, kind, size = 22 })`: `const id =
    pictureFor({ picture, title })`; null draws `<HabitIcon name={icon}
    kind={kind} size={size} />` exactly as today; otherwise a plain `<img
    src={`/habit-pictures/${id}.webp`} alt="" aria-hidden="true"
    draggable={false} decoding="async">` sized **in rem** (`size / 16`
    rem for width and height, through `style`), so it grows with Text size
    the way `globals.css` zooms Lucide icons (DESIGN.md's rem rule; px is
    only allowed for Lucide's `size` prop). `object-contain`, `shrink-0`,
    a small rounding. One `eslint-disable-next-line
    @next/next/no-img-element` with its reason (tiny fixed static files,
    already optimized; the plan says no `next/image`). A header comment in
    plain words.
  - Swap every `<HabitIcon name={X.icon} kind={K} size={S} />` listed in
    Banner's table (17 calls) for `<HabitPicture picture={X.picture}
    title={X.title} icon={X.icon} kind={K} size={S} />`, same size, same
    wrapper. `HabitRing`'s done-check branch stays as is. After the swap,
    `grep -rn "<HabitIcon" src/components` shows only `HabitPicture.tsx`
    and `HabitIconPicker.tsx`.
  - DESIGN.md: add a fifth exception to "Outline icons only, via Lucide",
    written like the reward-emoji one: **habit and chore pictures** (Bryce,
    2026-12-04, habit pictures plan, mission 118) come only from
    `HABIT_PICTURES` (`src/lib/habits/habitPictures.ts`), are drawn only by
    `HabitPicture` and only where a habit or chore is shown; a habit with no
    match, or set to No picture, keeps its outline Lucide icon; nothing else
    in the app uses colorful artwork; new pictures must match the set's flat
    2D style and its one 13-color palette. (The plan's "third exception":
    the list now has four, so this is the fifth; say "A fifth exception".)
    The motion-rule change is PR 4's, not this one.
- **Verification:** the full Gauntlet including `npm run build`.
- **Evidence required:** the component in full; the post-swap grep; diff
  stat; tsc, eslint, test counts both zones, build tail.
- **Done criteria:** Strange sees pictures on Today, Whole family, Manage,
  the chore chart, Report, stats, the Calendar habit pill and day card, the
  Plan the day card and the dashboard Habits tiles; a habit with no match
  still shows its outline icon.

### F1 - pass 1 fixes (Captain 2 BLOCKERs, Strange 1 BLOCKER, chosen NOTEs)

- **Objective:** clear every pass 1 BLOCKER and the cheap NOTEs in one batch.
- **Boundaries:**
  - may touch: `src/lib/habits/habitPictures.ts`,
    `src/lib/habits/habitPictures.test.ts`, `src/lib/habits/pictureFor.ts`
    (one comment line only), `src/lib/habitIdeas.test.ts`,
    `src/lib/habits/habitRows.ts`, `src/lib/habits/habitRows.test.ts`,
    `src/lib/habitInput.ts`, `src/lib/assistant/schemasHabits.ts`,
    `src/lib/assistant/schemasHabits.test.ts`,
    `src/components/HabitPicture.tsx`, `src/components/HabitRow.tsx`,
    `src/components/HabitFamilyColumn.tsx`, `src/components/HoursHabitRow.tsx`,
    `src/components/HabitDayCard.tsx`, `src/components/HabitDayPill.tsx`,
    `src/components/HabitRing.tsx`.
  - must not touch: `src/lib/habitIdeas.ts`, `DESIGN.md`, `STRUCTURE.md`,
    `docs/` (Fury applies Captain's text), `prisma/`, `package.json`,
    `AGENTS.md` (a build rewrites it: restore it with git checkout after any
    build), any database. Any temporary page must be deleted before
    reporting.
- **What to change:**
  1. (Captain BLOCKER 1) `habitPictures.test.ts` must not import
     `../habitIdeas` (STRUCTURE.md, the `habitIdeas.ts` entry: nothing in
     `src/lib/habits/` imports it). Move the "every idea but Kitchen dance
     party gets a picture" loop into a new `test()` in
     `src/lib/habitIdeas.test.ts` (importing `matchPicture` from
     `./habits/pictureFor`). The kid-word cases stay. Update both file
     headers to say what each pins.
  2. (Captain BLOCKER 2) directly above `export const HABIT_PICTURE_GROUPS`:
     `// Dormant until PR 2 of habit-pictures-v1 (the next habit pictures
     mission): the picture picker's group headings.`
  3. (Strange BLOCKER) a finished row's picture must look finished, as the
     approved mock does (a done row's picture at 60% opacity). Add
     `muted?: boolean` to `HabitPicture`; when true and a picture is drawn,
     add `opacity-60` to the `<img>` (the outline-icon branch is unchanged:
     the parent's `text-muted` already greys it). Pass it from: `HabitRow`
     (its finished state), both branches of `FamilyHabitRow` in
     `HabitFamilyColumn.tsx`, `HoursHabitRow` (target met), `HabitDayCard`
     (`item.done`), `HabitDayPill` (`habitDay.done`). Use each file's
     existing finished / done / met value; read it, don't invent one. Leave
     ChoreChart, Report, Manage, stats, plan and picker alone.
  4. (Strange NOTE 1, Vision NOTE) `HabitRing`: the "s" ring stretched the
     Lucide icon to 28px through `[&>svg]:h-full [&>svg]:w-full`; the
     picture stayed 22. Pass `size={size === "s" ? 28 : 22}` (or the
     equivalent from `ICON_BOX`) so the picture matches the old icon box.
  5. (Strange NOTE 3) keywords: remove the bare "run" from go-for-a-run
     (keep or add "go run", "morning run", "evening run", "running", "jog",
     "jogging"); so "Run errands", "Grocery run", "Costco run" -> null and
     "Go for a run", "Morning run", "Jogging" -> go-for-a-run. Add "out bed"
     to wake-up so "Get out of bed" -> wake-up (bedtime keeps bare "bed").
     Add "gas bill" to pay-bills so "Pay the gas bill" -> pay-bills. Add
     those cases to the kid-words test.
  6. (Vision NOTE) a tie-break test: two titles where two pictures tie on
     word count and the earlier picture wins (use a real tie, for example
     "Take the trash cans out" -> take-out-trash).
  7. (Vision NOTE) fix the `pictureFor.ts` comment that says "dishes" and
     "dish" meet (the stemmer gives "dishe" and "dish").
  8. (Captain NOTE, Vision NOTE) one rule for a stored picture: add
     `toHabitPicture(raw: unknown): HabitPictureId | "none" | null` beside
     `isHabitPicture` in `habitPictures.ts` (a library id or `none` stays,
     anything else null). Use it in `habitColumns` (`habitRows.ts`), in the
     `habitInput.ts` check (defined, non-null and `toHabitPicture(x) ===
     null` is refused), and in `habitInputFromRow` (`schemasHabits.ts`), so
     a stored id later removed from the library never makes every Winnie
     PATCH fail. Tests: `toHabitPicture` in `habitPictures.test.ts`; one
     `schemasHabits.test.ts` case where a stored unknown picture reads back
     as null.
- **Verification:** the full Gauntlet including build; then restore AGENTS.md with git checkout.
- **Evidence required:** diff stat; test counts both zones; the
  muted call sites with the value passed at each; tsc, eslint, build tails;
  `git status --short` clean apart from the may-touch files.
- **Done criteria:** Captain's two rules hold; Strange pass 2 sees done
  pictures dimmed and the "s" ring picture at the old icon size.

F1 deviation accepted by Fury: "Grocery run" goes to grocery-shopping (its
bare "grocery" keyword), which is right; the contract's "null" was wrong.

## Gate verdicts

| Pass | Gate | Verdict | Blockers | Summary |
|---|---|---|---|---|
| 1 (C1 to C4) | Vision | PASS | none | Re-ran the Gauntlet (tsc 0, eslint 0 errors, Denver 3066, UTC 3056 + 10 skipped, prisma valid, build 0); migration equals an offline schema diff; boundaries clean per commit; no family write path sends a picture; every mapper caller reads full rows (the one select path, planned days, selects `picture`); undo round-trips `picture` (mutation caught); five matcher mutations each caught. Notes: ring "s" picture smaller than its icon (F1); done rows keep a full-color picture (F1, Strange's blocker); tie-break untested (F1); a stale stemmer comment (F1); a stored id later removed from the library would fail Winnie's PATCH (F1, `toHabitPicture` in `habitInputFromRow`); "Load the dishes" goes to wash-dishes (Bryce, PR 2). |
| 1 (C1 to C4) | Captain | BLOCKED | 2 | BLOCKERS: `habitPictures.test.ts` imported `../habitIdeas` (STRUCTURE.md: nothing in `src/lib/habits/` imports it; a contract slip in C1b), and `HABIT_PICTURE_GROUPS` had no application caller and no "Dormant until" comment. Both F1. Notes: one stored-picture rule (F1 `toHabitPicture`); sizes only grew by the field (habitsToday.test.ts code 368 is the split candidate, next habits mission, PR 2 at the latest); drafted the STRUCTURE.md and habits.md rules (applied); PR 2 needs a `habitIdeas.ts` import amendment to give ideas pictures. |
| 1 (C1 to C4) | Strange | BLOCKED | 1 | Rendered the real components with the app CSS on a temporary page (no signed-in session; port 3000 held by another project, so 3001), 390 and 1180, light and dark, Text size xxl; page deleted after. 63 images, 0 broken, all 200; every box equals the old icon box except ring "s"; pictures grow 1.5x at xxl; no row shifts; no-match keeps its icon. BLOCKER: a finished, skipped or vacation row's picture stayed full color, so done rows no longer looked done (the mock dims them to 60%; F1). Notes: ring "s" (F1); five pale pictures (temple, pay-tithing, go-to-church, kind-words, learn-something) nearly vanish on the light sage tile (art follow-up for Bryce before PR 3); bare "run" and "bed" mismatches (F1 for run, "Get out of bed", "Gas bill"); the 10px calendar pill is a hint at best (PR 3 sizes). |
| 2 (F1) | Vision | PASS | none | Gauntlet green on HEAD (tsc 0, eslint 0 errors, Denver 3069, UTC 3059 + 10 skipped, prisma valid, build 0); F1 inside its boundary; `toHabitPicture` is the one rule in habitColumns, habitInput and habitInputFromRow (mutations caught); every `muted` value is the file's own finished/done/met state; tie-break now tested (mutation caught); docs name things that exist. Notes: the habits.md sentence said "only test of a stored picture" while `pictureFor` reads it too (Fury reworded it to "the only rule for writing or reading back"); Winnie's zod list is built from the library (fine); a lone "Run", "Run 5k" now keeps the icon (Bryce, PR 2). |
| 2 (F1) | Captain | PASS | none | Both BLOCKERs fixed; the applied rules match the draft and the code; sizes fine. Notes: `pictureFor` could start from `toHabitPicture` on its next touch; the dormant comment needs PR 2's mission number or a caller; `habitsToday.test.ts` (368 code) splits in the next habits mission; habits.md Size watch figures are stale (PR 5). |
| 2 (F1) | Strange | PASS | none | Same harness method, deleted after. Finished, skipped, vacation and hours-met pictures at 0.6, open at 1.0, in Today, Whole family (row and card), Calendar pill and day card; outline icons never dimmed twice; ring "s" picture 28 in 28 (42 at xxl). Keyword fixes behave. Notes: five pale pictures nearly vanish in light mode, worse when dimmed (art follow-up for Bryce before PR 3); quit-style names ("Skip breakfast") match a do-it picture (PR 2 picker); rings never dim (unchanged). |

## Delivery

- **Shipped:** PR 207 (https://github.com/brycemarsh6/family-hub/pull/207),
  opened 2026-12-04 with GitHub auto-merge on (merge commit), under the
  standing rule that merges no longer wait for Bryce once every gate passes.
  It merges when the Gauntlet check goes green; the production deploy and
  the migration on the production database (Vercel's build hook) follow.
  The merge commit and deploy id are not recorded here because this record
  ships inside the PR; the session reports them after the merge.
- **Gates:** Vision PASS, Captain PASS, Strange PASS, each on pass 2 after
  one fix batch (F1). C2 had one BLOCKED-ON-CONTRACT (an untyped test
  fixture outside its list), fixed by widening the contract.
- **Migration:** one additive `ALTER TABLE "Habit" ADD COLUMN "picture"
  TEXT;`, matched byte for byte by Vision's offline diff, applied to the dev
  branch by Fury with `prisma migrate deploy` after checking the host.
- **Test data:** none created. Strange read habit titles once, read-only;
  no saves anywhere.
- **Bryce's checks:** at the top of `.avengers/status.md`, "Habit pictures
  show up (habit pictures PR 1, mission 118)". Strange rendered the real
  components with the app CSS on a temporary page (no signed-in preview);
  the page was deleted both times.
- **Deliberate leftovers (gate NOTEs, none blocking; also in status.md):**
  1. Five pale pictures need darker art before PR 3.
  2. Group names provisional; quit-style names, a lone "Run", "Load the
     dishes" are content calls for PR 2's picker.
  3. `habitsToday.test.ts` split, `pictureFor` from `toHabitPicture`,
     `HABIT_PICTURE_GROUPS` dormant until PR 2.
  4. PR 2 needs a STRUCTURE.md amendment for `habitIdeas.ts` to import
     picture ids (Captain).
- **Next:** PR 2, "Pick a picture", in its own chat and worktree (one chat
  per PR).
