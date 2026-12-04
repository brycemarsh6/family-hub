# Habits filter memory (mission 111)

The Filter sheet on Habits & Chores has a People group (who to hide on the
Whole family page). The ticks are remembered, so hiding two people on the wall
tablet once keeps them hidden. It changes nothing saved: it only decides which
columns are drawn.

## The rules

- **What is stored:** the HIDDEN user ids, as `{"hiddenPeople": ["id", ...]}`.
  Nothing hidden removes the key. A person who appears later starts out shown.
- **Where:** the browser's localStorage, per login and per device
  (`src/lib/peopleFilterStore.ts`, shared with To-do, mission 117). No database column.
- **The key:** `peopleFilterKey("habits", ...)` builds `marshee:habits-filter:<viewerId>` (or
  `device` with no login). It is the ONLY place the key string is written; any
  new code that needs the key calls it.
- **The live rule:** a stored id that is not on today's page (a person who was
  deactivated) hides nothing and is not counted (`stillHiddenPeople`). The
  STORED list is left alone, and a tick or untick changes only that one id, so
  an id not on today's page is never dropped by accident.
- **Safe on bad data:** anything malformed (bad JSON, wrong shape, a non-text
  entry) reads as nobody hidden. Every storage call is wrapped, so a browser
  that blocks storage never breaks a tap; the filter just does not stick.
- **The Mine page** has no People group, so the stored list hides nothing
  there and is left untouched.

## What is NOT remembered

"Time of day" and "Together only" still reset on each visit (Bryce's call).
The Report page's own filters are separate.

## Per face (Build 5, mission 116)

On the Tablet, each "who's viewing" face has its own remembered People filter.

- **Keys:** Everyone keeps `marshee:habits-filter:<loginId>` exactly as before
  (every other login only ever has this key). A face adds
  `:viewing:<personId>`. Only `peopleFilterKey` builds a key (To-do uses
  `marshee:todo-filter:...` from the same builder).
- **Starting rule:** a face with nothing saved starts as "just that person"
  (every other person on the page hidden), from `lensStartingHidden` in
  `tabletLens.ts`. A face whose person has no column starts with the page empty.
- **Nothing hidden is written under a face**, so a face widened to everyone
  stays widened. Under Everyone, an empty list still removes the key.
- **The toggle** starts from the effective list (saved, or the starting rule
  under a face), so the first tap under a fresh face writes "starting list
  minus or plus one person".
- The face comes from `useTabletViewing()` in `HabitsDayView.tsx`.

## Where things live

| Piece | File |
|---|---|
| Key, parse, store and hook | `src/lib/peopleFilterStore.ts` |
| Tests | `src/lib/peopleFilterStore.test.ts` |
| Which stored ids still count | `stillHiddenPeople` in `src/lib/habitsReportScope.ts` |
| Wiring (hook, toggle) | `src/components/HabitsDayView.tsx` |
