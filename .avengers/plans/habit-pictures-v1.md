# Habit pictures v1: kid-friendly Habits & Chores

Status: **approved by Bryce 2026-12-04. All six questions answered. PR 1 merged (mission 118), PR 3 merged (mission 119), PR 2 built (mission 120), PR 4 built (mission 122), PR 5 built (mission 123). All five PRs done; the plan is finished.**
Written 2026-12-04.

## Context

Ledger is 4 and can't read. Today every habit and chore shows a small
outline icon and its name, which means nothing to him. This feature gives
every habit and chore a colorful flat picture, lets each person choose how
their habits look (a compact list for parents, big rows or tiles for kids),
and makes checking something off feel like a win.

- Mock (the thing to build toward): https://claude.ai/artifact/3LQkAUtCdJRmHa8Hr5vGxz
  Boards: "Whole family (iPad landscape)", "Settings: Habits look (per
  person)", "All 161 pictures (Grok set)".
- Pictures: 161 flat 2D pictures made by Bryce's Grok bot, already cleaned
  and shrunk to 256px WebP, sitting in `public/habit-pictures/` (about 1.5 MB
  for all of them). File names are the picture's id, for example
  `brush-teeth.webp`. The full-size originals are in Bryce's Google Drive
  folder "Marshee habit pictures / Marshee Icons". For night-prayer,
  clean-baseboards, wash-car and pick-up-dog-poop the current original is the
  "(1)" copy.

## Decisions Bryce made (2026-12-03)

1. Pictures are flat 2D, colorful, from one fixed 13-color palette. Not 3D.
2. "Habits look" is a **per-person** setting, not family-wide. It lives in
   Settings, Habits & Chores.
3. The setting's wording, as mocked:
   - **Layout:** List / Big list / Tiles
   - **Picture size:** Small / Medium / Large
   - **Celebration when done:** Big / Small / Off
4. The kid default is **Big list**: a wide row, a big square picture on the
   left, bigger stars.
5. Check circles are drawn smaller (about half today's size). The area you
   can tap stays full size.
6. The Big celebration on a check: confetti, a big star, "+N", and the star
   bank bumps.

## How it works underneath

Written for the next Claude session. Facts are from Banner's brief of
2026-12-04; check them again before building.

**The picture library.** A new file `src/lib/habits/habitPictures.ts` is the
one source of truth: the 161 ids, a label for each, the group it belongs to
(Faith and family, Morning and bedtime, and so on, matching the Grok brief),
and a few keywords each. `habitVocabulary.ts` is already past its soft size
cap, so nothing new goes in there. The image files are served as plain
static files from `public/habit-pictures/` and shown with a normal `<img>`
(no `next/image`: they are tiny, fixed and already optimized).

**Storing the choice.** `Habit` gets one new optional column, `picture
String?` (a picture id, or null). The old `icon` column stays, untouched.
This is an additive migration. Validation lives beside the existing icon
check in `src/lib/habitInput.ts`; writes go through
`src/lib/habits/habitWrites.ts` so the family's Server Actions and Winnie's
API share them. The Assistant API's habit schemas
(`src/lib/assistant/schemasHabits.ts`) accept `picture` the same way they
accept `icon`. No endpoint is added, so the announce list does not change.

**Which picture shows.** One pure function, `pictureFor(habit)`, decides:

1. the picture saved on the habit, if there is one;
2. otherwise the best keyword match on the habit's name (so "Brush teeth"
   gets the toothbrush with nobody doing anything);
3. otherwise the old outline icon, exactly as today.

Because step 2 is worked out when the page is drawn, existing habits get
pictures without any change to stored data. A parent can still pick a
different picture, or pick "No picture" (stored as the id `none`) to keep the
outline icon. The matcher is its own small tested function; it does not
reuse the pantry search in `src/lib/match.ts`, which is built for food names.

**One component draws it.** `HabitPicture` wraps today's `HabitIcon`: it
shows the picture in a rounded square, or falls back to the icon. Every
place that draws a habit icon today switches to it (about 14 components,
listed in the brief), so sizes stay in one place.

**The look setting.** `UserPreferences` (one row per login, where Show
streaks and Celebrations already live) gets three new columns: `habitLayout`
("list", "bigList", "tiles"), `habitPictureSize` ("small", "medium",
"large") and `celebrationSize` ("big", "small"). "Off" is today's
`celebrations = false`, so the existing switch and the new choice stay one
setting, not two. The look belongs to **the person whose habits are being
shown**, not the person holding the device: in Whole family, Ledger's column
uses Ledger's look and Bryce's column uses Bryce's. The Tablet login has no
look of its own for the same reason.

**The celebration.** Today's star flight (`StarFlightLayer.tsx`,
`src/lib/rewards/starMotion.ts`) becomes the "Small" size. "Big" adds
confetti, a large star and "+N" on top of it. Reduce Motion still wins over
everything: no flight and no confetti, the words still show (DESIGN.md's
existing motion rule).

**Tap size.** The mock keeps a 46px tap area around the smaller check
circle. DESIGN.md's floor is 48px, so the build uses 48px.

## The PR ladder

One chat and one PR per rung. Each is useful on its own and safe to stop
after.

**Order changed (Bryce, planning chat, dated 2026-12-05 there): rung 3,
Habits look, is built before rung 2, Pick a picture.** Big pictures help
Ledger now; the picker can wait. The numbers below stay as written so older
notes still point at the right rung. Rung 3 is mission 119.

1. **Pictures show up.** The 161 files, the library file, `pictureFor` and
   its matcher with tests, the `Habit.picture` column, validation, writes,
   the API field, `HabitPicture`, and the swap at every render site at
   today's sizes. The DESIGN.md rule change ships here. After this PR the
   family sees pictures on most habits with no setup.
2. **Pick a picture.** The habit form's Icon picker becomes a Picture
   picker: grouped, searchable, with the suggested picture shown first as
   you type the name, plus "No picture". Habit ideas get their pictures.
3. **Habits look.** The three preference columns, the Settings section (pick
   a person, then Layout and Picture size), and the List, Big list and Tiles
   layouts on Today and Whole family, phone and iPad. Smaller check circles.
4. **Celebration sizes.** Big, Small and Off, replacing the on/off
   Celebrations switch.
5. **Everywhere else.** Dashboard Habits and Chores widgets, chore chart,
   Report and stats pick up picture sizes that suit them; docs
   (`docs/structure/habits.md`, STRUCTURE.md, CLAUDE.md's Habits lines).

Team for each: Stark and Vision always; Strange on all five (all visible);
Captain on 1 and 3 (new files, a migration, a big diff).

## Rule changes Bryce approves

- **DESIGN.md "Outline icons only, via Lucide".** Add a third exception,
  written like the reward-emoji one: habit and chore pictures come only from
  `HABIT_PICTURES`, are shown only where a habit or chore is shown, and
  nothing else in the app uses colorful artwork. New pictures must match the
  set's style and palette.
- **DESIGN.md motion rule.** Describe the two celebration sizes; Reduce
  Motion still wins.

## Questions Bryce answered (2026-12-04)

Bryce said yes to the recommendation on 1, 2, 4, 5 and 6 as written below. His answer to 3 is written out in full.

1. **Do existing habits get pictures by themselves?** Recommended: yes,
   matched by name, and you can change or remove any of them. Otherwise you
   would have to edit every habit by hand.
2. **Whose look is it?** Recommended: each person's habits use that person's
   look everywhere, including Whole family and the wall tablet (this is what
   the mock shows).
3. **Who can change a look?** ANSWERED (Bryce, 2026-12-04): the Tablet can
   change looks too, he is not worried about locking it down now. So:
   parents, admins and the Tablet can set anyone's; adults can set their
   own. Everything stays changeable in Settings later: every look, each
   person's starting look, and nothing is hard-coded per person. Build the
   "who may change it" check as one small function so it is easy to tighten
   later.
4. **Starting looks.** Recommended: kids start on Big list, Large pictures,
   Big celebration. Adults start on List, Small pictures, Small celebration
   (what they have today, plus pictures).
5. **Does the picture picker replace the icon picker?** Recommended: yes.
   Two pickers in one form is confusing. Old outline icons stay on any habit
   set to "No picture".
6. **Dashboard widgets.** Recommended: yes, they get pictures too, in the
   last PR, so Habits looks the same everywhere.

## Verification

- Gauntlet, every PR: `npx tsc --noEmit`, `npx eslint .`, `npm test`, the
  direct test run under `TZ=UTC` (AGENTS.md has the exact command), and
  `npm run build`.
- PR 1 adds tests for the matcher (look-alikes: sweep, mop, vacuum; the
  five prayers; load and unload dishwasher) and a test that every id in the
  library has a file in `public/habit-pictures/` and the other way round.
- Strange checks real iPad and phone sizes, light and dark, Reduce Motion
  on and off, and Text size at its largest.
- Bryce's phone and tablet test: Ledger can find "brush teeth" without help.

## Danger register (standing, from AGENTS.md)

No `db:seed` or `db:reset`. Migration is additive and its SQL is reviewed.
No direct push to `main`. Stage files by explicit path. The 161 pictures are
staged as `public/habit-pictures` (one folder path), never with `git add .`.
