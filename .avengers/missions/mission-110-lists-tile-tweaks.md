# Mission 110: Lists tile tweaks (12 rows, Medium To-do overdue line)

**Project:** family-hub (Marshee)
**Status:** DELIVERING (gates passed; PR next)
**Started:** 2026-12-01 · **Updated:** 2026-12-01
**Branch:** `claude/quick-lists-tile-tweaks-8e75a4`, at `949d3b38` (the PR 187 merge, Quick Lists L4).
**Follows:** `.avengers/missions/mission-109-quick-lists-l4-tile.md` (Strange's pass 2 notes and the Delivery follow-ups).

## Brief

- **Goal:** two design tweaks Strange suggested in mission 109 that Bryce
  approved ("Yes, those two.", relayed by the Quick Lists planning chat):
  1. The Extra large Lists tile shows **12 rows**, up from 8, for a list and
     for To-do.
  2. The **Medium To-do** tile gets an **overdue line**: same wording as Small
     ("1 overdue"), the warn colour, shown only when something is overdue.
- **Done means:** on the dev dashboard an Extra large list tile and an Extra
  large To-do tile each show 12 rows, then "+N more"; the list tile's New item
  line still adds; nothing scrolls inside the tile at 390 (phone), 820 and
  1180 (iPad, portrait and landscape). A Medium To-do tile with an overdue
  task shows "N overdue" in warn, and none when nothing is overdue. Gates
  pass, the PR merges through the Gauntlet, production READY, a phone test in
  `.avengers/status.md`. Mission 109's records finished in the same PR.
- **Out of scope:** the other mission 109 follow-ups (failed tick revert,
  Small title clamp, three columns at 1180, Medium peek markers); Large and
  Medium row counts; any change to Small.
- **Stop rule (from the planning chat):** if 12 rows do not fit somewhere,
  do not pick another number. Stop, send the planning chat a screenshot and a
  recommendation. If the overdue line's place is not obvious from the
  existing tiles, send a mock as a published Artifact before building it.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev uses the Neon `dev` branch (host checked 2026-12-01: the
  `ep-hidden-pine` endpoint, the dev branch named in earlier missions). A
  `DATABASE_URL` whose host is not the dev endpoint: stop and say so. No
  agent edits `.env`.
- `npm run db:seed` / `npm run db:reset` forbidden. No clean or reset script
  for `User`. No migration in this mission.
- Test data only through scoped scripts (`db:seed-tasks` / `db:clean-tasks`)
  or made through the app and deleted through the app.
- The dev branch holds real family data: private.
- Never `git add -A` / `git add .`; stage by path; `git show --stat HEAD`.
- Direct pushes to `main` are blocked; branch, PR, Gauntlet green, merge.
- No agent commits or pushes; Fury does.

## Gauntlet

- `npx tsc --noEmit`
- `npm run lint`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`

## Assembled

- Stark + Vision (always).
- Strange: both tweaks change what the tile looks like; he measures the 12
  rows at every width.
- No Captain: no new files, a diff of a few lines.
- No Banner: Fury read the tile code inline.

## The overdue line's place

Not obvious from the existing tiles: Small To-do draws "1 overdue" as a warn
text line under its count, while the Inventory and Grocery tiles carry their
warn counts as a header badge ("3 low", "4 to buy"). So a mock goes to the
planning chat before C2 is built.

## Contracts

### C1: Extra large shows 12 rows
- **Status:** DONE. Stark changed the three lines. His run failed only
  because this new worktree had no generated Prisma client and borrowed an
  older `node_modules`; Fury ran `npx prisma generate` and `npm ci` (no
  database access) and linked `.env` to the main checkout's (same as other
  worktrees). Fury's Gauntlet: tsc 0, lint 0 errors, 2927 pass in Denver,
  2917 pass and 10 skipped in UTC, 0 fail.
- **Fury's drive (dev):** 14 open tasks (5 from `db:seed-tasks`, 10
  "zz M110 task" made in the app, one ZZZ task was already done) and a list
  "zz M110 Hardware" (16 items, made in the app). Measured with
  `getBoundingClientRect`, no element inside a tile scrolls at any width:
  - 390x844: To-do 12 rows, "+2 more", one column, tile 969px tall; list
    12 rows + New item, "+3 more", 842px tall. Both taller than the phone
    screen, so the page scrolls past them (nothing scrolls inside).
  - 820x1180: both two columns, To-do 793px (the Anytime group of 8 sits in
    one column), list 501px.
  - 1180x820: both two columns, To-do 793px, list 501px.
  - New item at 1180: "zz item 16" added, stays on the tile, 12 rows,
    "16 left", "+4 more", input empty.
- **Objective:** `LISTS_TILE_ROWS.xl` is 12, for a list and for To-do.
- **Boundaries:** may touch `src/lib/lists/listsTile.ts` (the constant and
  its comment only), `src/lib/lists/listsTile.test.ts` (the row count test),
  `docs/structure/lists.md` (the "Extra large 8" mention) · must not touch
  anything else (`src/components/` included: the panels already read the
  constant).
- **Verification:** `npm test` passes; `npx tsc --noEmit` 0 errors;
  `grep -rn "xl: 8" src docs` finds nothing.
- **Evidence required:** the diff; test counts before and after; tsc output.
- **Done criteria:** Fury re-runs the tests and drives an Extra large list
  and To-do tile at 390, 820 and 1180.

### C2: Medium To-do overdue line
- **Status:** DONE. Stark: one prop on the Medium `DashboardTile`, one
  docs line; tsc 0, lint 0 errors, 2927 pass. Fury's drive (dev, 390):
  Medium To-do shows the pill "1 overdue" (dark: #f4d26b on #3d3212), tile
  194px as before; ticking the overdue ZZZ task removes the pill, unticking
  brings it back. The list tiles never show it.
- **Bryce's pick (2026-12-01):** mock https://claude.ai/artifact/8Bg8w17dZB4ntfNQrEeiGX,
  three options; his answer relayed by the planning chat: "A: badge by
  title". So the line is `DashboardTile`'s existing `badge` (the warn pill
  Inventory uses for "3 low").
- **Objective:** a Medium To-do tile with overdue tasks passes
  `LISTS_WIDGET_WORDS.overdue(n)` as `DashboardTile`'s `badge` (n from
  `todoTileCounts`); no badge when no task is overdue; a list tile never
  gets one.
- **Boundaries:** may touch `src/components/ListsWidgetTile.tsx` (the Medium
  branch only) and `docs/structure/lists.md` (one line) · must not touch
  `src/lib/`, `DashboardTile.tsx`, every other file.
- **Verification:** Gauntlet; Fury's drive with a seeded overdue task and
  without one.
- **Done criteria:** Fury sees the line with `db:seed-tasks` data and sees it
  gone when no task is overdue.

## Gates

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | PASS | none | re-ran the Gauntlet (tsc 0, lint 0 errors, 2927 pass Denver, 2917 pass and 10 skipped UTC, build 0); boundaries clean; badge count is Small's (`todoTileCounts`, one `groupTodos`), a list tile can never get it; nothing else assumes 8 rows (panels and held-rows helpers take the limit; Customize miniature draws fixed sketch lines); PR 187 merge commit and Gauntlet confirmed with `gh`; the docs line sat in the "Wide tiles" bullet (moved to "Screens" by Fury) |
| 1 | Strange | PASS | none | 390, 820, 1180 in light and dark: 12 rows and "+N more" on both Extra large tiles, nothing scrolls or clips, two columns on iPad, New item 56 tall; badge "1 overdue" on the title line at every width and at Largest text, tile 194 with or without it, light 4.53:1 (same tokens as Inventory's "3 low"), dark 8.58:1. Notes for Bryce: Extra large is taller than a phone screen (To-do 969, list 842; the next tallest tile is 502), fix would be Large's 5 rows below the two-column width; Extra large To-do on iPad is lopsided because groups stay whole (793 tall, about 500 if balanced; 1185 at Largest text on the wall iPad); the light badge contrast has little spare |

## Delivery

- **Commits:** `1ccf8ba5` (both tweaks, mission 109 records, the mock),
  then the records commit.
- **Dev test data cleaned:** the three test tiles removed through
  Customize, "zz M110 Hardware" and the ten "zz M110 task" rows deleted
  through the app, `npm run db:clean-tasks` (5 ZZZ tasks, no User rows).
- **Follow-ups for Bryce (not this PR, from Strange):** Extra large on a
  phone could show Large's 5 rows; the Extra large To-do on an iPad could
  split a long group across both columns.
- **PR, Gauntlet check, merge and production:** see the planning chat's
  report; filled in by the next mission that touches this file.
