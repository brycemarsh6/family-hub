# Mission 121: Pick a picture follow-ups (habit pictures PR 2b)

**Project:** family-hub (Marshee)
**Status:** GATES PASSED
**Started:** 2026-12-05 · **Updated:** 2026-12-05

## Brief

- **Goal:** three small follow-ups to mission 120 (PR 210), each approved by
  Bryce, relayed by the planning chat 2026-12-05, quoted: "yes to all".
  1. Tighten "Run": the runner shows only when the name is about running
     ("Run", "Run 5k", "Go for a run", "Morning run"); "Run the washer",
     "Run the sprinklers", "Run the Roomba", "Costco run" keep the plain
     icon.
  2. A: when a search finds nothing, the "No picture" tile shows under the
     "Try another word" message.
  3. B: a "Current" tile at the top of the picker (the For section) for a
     picked picture that isn't the suggested one.
- **Base:** `main` at 195fca7c (PR 210 merged; production deployment
  `dpl_3Z9ZASxx7PFKtpSUeuZuX9zD1GzS` for that commit is READY, checked with
  Vercel's deployment list filtered by the commit).
- **Done means:** the three behave as above, tests pin item 1, the Gauntlet
  passes, Vision and Strange pass (Captain only if files move), PR merged,
  production deploy checked, Bryce's phone check updated.
- **Out of scope:** everything else in the follow-up list.

## Team

Stark + Vision + Strange. No files move, so no Captain.

## Danger register

As mission 120 (AGENTS.md). No migration.

## Gauntlet

`npx tsc --noEmit`, `npx eslint .`, `npm test`, the `TZ=UTC` direct run from
AGENTS.md, `npx prisma validate`, `npm run build`.

## Contracts

### C1 (Stark)

- **May touch:** `src/lib/habits/pictureFor.ts`, `pictureFor.test.ts`,
  `src/lib/habits/habitPictures.ts` (go-for-a-run's keywords and the run
  comment), `src/lib/habits/habitPictures.test.ts` (the "Costco run"
  expectation), `src/components/HabitPicturePicker.tsx`,
  `docs/structure/habits.md` ("Habit pictures" lines on run, if any).
- **Item 1:** the lone `run` phrase matches only when every normalized word
  of the title is `run` or a running-distance word (5k, 10k, mile, km,
  marathon); "Go for a run", "Morning run", "Evening run" keep matching by
  their own phrases. Tests: "Run", "Run 5k", "Go for a run", "Morning run"
  give go-for-a-run; "Run the washer", "Run the sprinklers", "Run the
  Roomba", "Costco run" give null; "Run the vacuum", "Run the dryer",
  "Run the dishwasher", "Run errands" keep their pictures. A mutation shown
  caught.
- **Item 2:** with a query and no results, the No picture tile (the same
  tile as in the For section, ringed when picked) shows under the message.
- **Item 3:** with no query, when the saved value is a picture id that is
  not the name's suggestion, the For section shows a third tile, that
  picture, badge "Current", ringed. Tile order: Suggested, Current, No
  picture. When there is no suggestion, Current still shows.
- **Verification:** the Gauntlet. Never use em or en dashes.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCKED | "Run 3 miles" (a number beside the distance) loses the runner, production shows it | Other running names ("Trail run", "Long run", "Run a half marathon") lose it too: content call, see Open questions. Old vs new matcher over all 947 idea titles, labels and keywords: no change outside the intended ones |

| 2 | Vision | PASS | none | Matcher over 982 names: no idea, label or keyword changed. Still plain: "Run one mile", "Run 2x", "Run outside", "Run with dad", "Run around the block" (safe direction; content follow-up at most). `current !== HABIT_NO_PICTURE` stays (TypeScript needs it). A Suggested ring over a saved id does not mean "following the name" until Suggested is tapped |

| 2 | Strange | PASS | none | Empty-search tile sat 5 to 8px left of center (button not stretched): Fury applied Strange's one-word fix, `grid` on the wrapper. Real takeover and iOS Safari unchecked (no login): on Bryce's phone check |

### F1 (Stark, from Vision pass 1)

- **May touch:** `src/lib/habits/pictureFor.ts`, `pictureFor.test.ts`,
  `src/lib/habits/habitPictures.ts` (the run comment only).
- **Fix:** number-only words also count as running words in the lone run
  rule. Tests: "Run 3 miles" and "Run 2 km" give go-for-a-run; "Run 2
  loads" gives null.

| 1 | Strange | BLOCKED | A saved pick equal to the suggestion rings nothing up top (Suggested unringed, no Current) | Empty-search tile sits left under a centered message; first pick with no suggestion grows the For row about 27px (watch on iOS); real takeover and iOS Safari unchecked (no login) |

### F2 (Stark, from Strange pass 1)

- **May touch:** `src/components/HabitPicturePicker.tsx` only.
- **Fix:** the Suggested tile is ringed when `value === null || value ===
  suggested`. Center the empty-search No picture tile under its message.
  Drop the repeated `current !== HABIT_NO_PICTURE` check (Vision NOTE).

### F3 (Fury, inline, Bryce's answer)

- Bryce, relayed by the planning chat 2026-12-05, quoted: "yes" to also
  counting trail, long, daily, minute, lap and half as running words.
  Added to `RUN_DISTANCE_WORDS` with a test over the six names; removing
  "trail" fails the run test (mutation shown).

## Open questions

None.

## Delivery

- Gauntlet on the final tree (2026-12-05): `npx tsc --noEmit` exit 0,
  `npx eslint .` exit 0 (one older warning in `WeeklyPlanSession.tsx`),
  `npm test` 3092 tests, 0 fail, `npx prisma validate` valid, `npm run
  build` exit 0 (AGENTS.md restored after).
- Vision PASS (pass 2), Strange PASS (pass 2). No Captain: no file moved.
- Bryce's phone check: the "Pick a picture" item in `.avengers/status.md`
  now covers the run names, the empty search, Current, the Suggested ring
  and a possible jump on iOS.
- Left on purpose: "Run one mile", "Run outside", "Run with dad" keep the
  plain icon (Vision NOTE); real takeover and iOS Safari checked only on
  Bryce's phone.
