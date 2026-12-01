# Mission: Grocery delete gets an Undo bar

**Project:** family-hub (Marshee)
**Status:** DELIVERING (all gates PASS; PR next)
**Started:** 2026-11-30 · **Updated:** 2026-11-30

## Brief

- **Goal:** Grocery's delete (the row's swipe Delete and the edit sheet's
  Delete) already removes the row at once with `useOptimistic`, but shows no
  Undo. Give it the same `UndoBar` Lists uses, so it fits DESIGN.md's
  "a delete that raises an Undo bar may be optimistic" exception (PR 180).
  Bryce approved in the Quick Lists planning chat: "yes to Grocery Undo".
- **Done means:** on `/kitchen/shopping`, deleting an item (swipe or edit
  sheet) removes it at once and shows "Item deleted" with Undo for 5 seconds;
  tapping Undo brings the item back exactly as it was (same id, name,
  quantity, unit, category, store, location, checked and checkedAt, note,
  added-by, pantry link, categoryEdited, createdAt, so it lands in the same
  place in the list); a failed delete brings the row back with a warn bar
  saying why; the Gauntlet passes; the PR merges and production is checked.
- **Out of scope:** "Just clear" and "Put away" (bulk deletes, a manager
  action, not optimistic today); the Assistant API's DELETE
  `/shopping/{id}` (keeps `deleteGroceryItem` in `groceryWrites.ts` as is);
  renaming `showListUndoBar` to a shared name (Build 3 is working in the
  Lists files right now, so we reuse it as is and leave the rename as a
  follow-up); any change to `UndoBar` beyond one placement prop.

## Danger register

From AGENTS.md, absolute: local dev is the Neon `dev` branch only (stop if
`DATABASE_URL` points anywhere else); never `npm run db:seed` / `db:reset`;
the dev branch holds real family data, treat it as private; never write a
clean/reset script for `User`; migrations additive only (this mission needs
**no** migration); never `git add -A` / `git add .`, stage by path; direct
pushes to `main` are blocked, only branch, PR, Gauntlet, merge.

## Gauntlet

- `npx tsc --noEmit`
- `npm run lint`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`

## Assembled

- Stark + Vision (always).
- Strange: the bar is visible on the Shopping page, and its placement above
  the add bar is new for this page.
- Captain: one new lib file and its test appear (`grocerySnapshot.ts`), and
  `groceryWrites.ts` is already over the 350-line soft cap.
- Banner: no. Fury read the pattern inline (UndoBar, useUndoBar, listUndo,
  QuickListView, GroceryList, groceries actions, groceryWrites).

## Fury's calls (for Bryce to review)

1. **Bar placement on Shopping.** DESIGN.md places the bar "at the bottom, on
   the + row and left of it". Shopping has no round +; it has the pinned add
   bar along the bottom (`AddItemBar`). Both are `fixed` at `z-40`, and the
   add bar comes later in the page, so a bar at the usual spot would sit
   *behind* it. Fury's call: on Shopping the bar sits just above the add bar
   (at least 16px clear of it), full width of the content column like the add
   bar, with no room kept for a +. Same look, same words, same 5 seconds. If
   Bryce wants it elsewhere, it is one prop.
2. **Words:** the same as Lists, "Item deleted" and "Undo" (`listVocabulary`),
   because the pattern is being copied, not reinvented.
3. **Already gone:** if someone else removed the item first, the delete
   reports success with nothing to undo (no bar): the screen already matches
   what the person wanted.

## Contracts

### C1 - Grocery Undo

**Objective:** a deleted grocery item shows the Undo bar, Undo restores it
exactly, and a failed delete returns the row with a warn bar.

**Boundaries:** may touch:
- new `src/lib/grocerySnapshot.ts` (pure: no db, no `server-only`)
- new `src/lib/grocerySnapshot.test.ts` (the src/lib test glob already
  covers it, so no `package.json` edit)
- `src/lib/groceryWrites.ts`
- `src/app/actions/groceries.ts`
- `src/components/GroceryList.tsx`
- `src/components/UndoBar.tsx` (one optional placement prop only; the
  default must render exactly as today)

Must not touch: everything else, in particular `src/lib/listUndo.ts`,
`src/lib/listVocabulary.ts`, `src/components/QuickListView.tsx`,
`src/components/ListsHome.tsx`, `src/components/AddItemBar.tsx`, the
Assistant API routes under `src/app/api/assistant/`, `prisma/`, DESIGN.md,
STRUCTURE.md, CLAUDE.md, `.avengers/status.md`.

**What to build:**
1. new `src/lib/grocerySnapshot.ts`: a `GrocerySnapshot` type (id, name, quantity,
   unit, category, checked, note, store, addedById, location,
   categoryEdited, pantryItemId, createdAt, checkedAt) and
   `readGrocerySnapshot(raw: unknown): GrocerySnapshot | null`, which treats
   whatever the client sends back as a claim (the model is
   `src/lib/lists/listSnapshot.ts`'s `readItemSnapshot`): a non-empty string
   id; a trimmed non-empty name (cap it the way the add path caps names, if
   it does); a finite positive quantity; dates as `Date` or ISO string,
   rejecting NaN; strings or null for the optional fields; `toCategory` and
   `toLocation` from `constants.ts` where they fit (check `toLocation`'s
   null handling: it turns null into DEFAULT_LOCATION, src/lib/constants.ts:202,
   but a grocery `location` of null means "no opinion" and must stay null).
   Return null on anything that is not a snapshot.
2. `groceryWrites.ts`: leave `deleteGroceryItem` exactly as is (the
   Assistant API uses it). Add a delete that returns the deleted row as a
   `GrocerySnapshot`, or null when the row was already gone (P2025), and
   `restoreGroceryItem(snapshot)`, which re-creates the row **with the same
   id** and every field, using `createMany({ skipDuplicates: true })` so a
   second Undo is harmless; it drops `addedById` / `pantryItemId` to null
   when that user / pantry item no longer exists (the FK would throw), runs
   the store through `toStore(..., await householdStores())` and the
   quantity through the file's `floorQuantity`. No auth in this file (its
   header says why).
3. `src/app/actions/groceries.ts`: `deleteGroceryItem(id)` now returns
   `Promise<{ error?: string; snapshot?: GrocerySnapshot }>`, guard form (a)
   with `getVerifiedSession()` and `{ error: "Not signed in." }`; already
   gone returns `{}` after refreshing the views. New
   `restoreGroceryItem(raw: unknown): Promise<{ error?: string }>`, same
   guard, narrows with `readGrocerySnapshot` (not a snapshot: an error of
   UNDO_FAILED from `src/lib/useUndoBar.ts`), restores, then
   `refreshGroceryViews()`. No type re-exports from this `"use server"` file
   (STRUCTURE.md): the component imports `GrocerySnapshot` from lib.
4. `GroceryList.tsx`: both delete paths (row and edit sheet) go through
   the `run` of useOptimisticRun (the house wrapper; the other
   writes keep the file's existing `run` untouched), with `onSuccess`
   raising `showListUndoBar({ showBar, closeBar, message:
   ITEM_DELETED_MESSAGE, restore: () => restoreGroceryItem(saved) })` only
   when a snapshot came back (copy `QuickListView`'s `remove`), and
   `onError` raising `showBar({ message, tone: "warn" })`. One
   useUndoBar call and one UndoBar element (keyed by the bar id, with the
   new placement prop), mounted as a sibling of the measured `gridRef`
   wrapper (STRUCTURE.md "Wide pages" rule 1), never inside it.
5. `UndoBar.tsx`: one optional prop that, for Shopping, puts the bar above
   the pinned add bar instead of beside a round +: bottom about
   `calc(5.75rem + env(safe-area-inset-bottom))` (the collapsed add bar is
   0.75rem + about 4rem tall, so this leaves 16px clear; measure it in the
   source and adjust if the arithmetic is off) and no right padding kept for
   a +. Comment why. The default stays byte-for-byte the current classes.

**Verification:**
- The full Gauntlet above, every command, with output.
- New tests in new `src/lib/grocerySnapshot.test.ts`: a real row round-trips (all
  fields, dates as Date and as ISO string); junk is rejected (null, a
  number, missing id, empty name, NaN quantity, a bad date); `location` null
  stays null.
- `git diff --stat` touches only the may-touch files.

**Evidence required:** each Gauntlet command's tail with pass counts; the
test count before and after (it must go up by the new tests); the diff stat;
line counts of every touched file; how you checked `toLocation`'s null
behaviour (file:line).

**Done criteria:** Gauntlet green; boundaries held; the default `UndoBar`
className string unchanged (`git diff` shows it); `deleteGroceryItem` in
`groceryWrites.ts` unchanged; no migration; no commit (Fury commits).

### C2 - Fix batch after gates pass 1

**Objective:** Undo restores the exact quantity, the Undo bar is never
covered by the add bar, and the Shopping bar lines up with the add bar.

**Boundaries:** may touch:
- `src/lib/groceryWrites.ts`
- `src/components/AddItemBar.tsx`
- `src/components/UndoBar.tsx`
- `src/lib/useUndoBar.ts`
- new `src/lib/undoWords.ts` (pure: no "use client", no react)
- `src/app/actions/groceries.ts`

Must not touch: everything else, in particular `src/lib/listUndo.ts`,
`src/lib/listVocabulary.ts`, `src/components/GroceryList.tsx`,
`src/components/PantryAddFlow.tsx`, the Lists components, `prisma/`,
DESIGN.md, STRUCTURE.md.

**What to build:**
1. `restoreGroceryItem` stores the snapshot quantity unchanged (no
   `floorQuantity`; the reader already requires a finite number above 0).
   `deleteGroceryItemWithSnapshot` calls the existing `deleteGroceryItem`
   inside its try/catch, so the row is deleted in one place.
2. `AddItemBar` publishes its live height: a ResizeObserver on its outer
   `fixed` div sets `--add-bar-height` (border-box height in px) on
   the document root element, and removes the property on unmount. A
   `useEffect` with a ref is right here: it writes a CSS variable, it does
   not read browser state into React state. Comment why it exists.
3. `UndoBar` with `abovePinnedBar`: bottom becomes
   `calc(1.875rem + var(--add-bar-height, 4.125rem) + env(safe-area-inset-bottom))`
   (the add bar's 0.75rem offset, its height, an 18px gap; equal to today's
   6rem when collapsed), the outer row is centred with the same `px-4` as the
   add bar, and the inner bar is `max-w-3xl` instead of `max-w-md`, so the two
   bars share left and right edges at every width. Without the prop, both
   class strings and the style are byte-for-byte the original (choose whole
   strings with the ternary; `git diff` must show the original default
   strings unchanged).
4. `UNDO_FAILED` moves to new `src/lib/undoWords.ts`; `src/lib/useUndoBar.ts`
   imports it from there and re-exports it, so `listUndo.ts` and other client
   callers are untouched; `src/app/actions/groceries.ts` imports it from
   new `src/lib/undoWords.ts` too, never from a "use client" file.

**Verification:** the full Gauntlet; `git diff` of `UndoBar.tsx` showing the
default strings unchanged; `grep` showing no server file imports from
`useUndoBar`.

**Evidence required:** each Gauntlet command's tail with counts; the diff of
the six files; line counts.

**Done criteria:** Gauntlet green; boundaries held; no migration; no commit.

## Gate log

- **C1 built by Stark (2026-11-30):** DONE. Gauntlet green in his run
  (tsc, lint, `npm test` 2807/2807 up from 2800, UTC run 2797 pass + 10
  skipped pre-existing, build). He ran `npx prisma generate` first (stale
  gitignored client). Bar offset set to 6rem, not 5.75rem: 5.75 left only
  about 14px above the add bar. `groceryWrites.ts` 381 to 457 lines.
- **Gates pass 1 (2026-11-30):**
  - Captain: PASS, five NOTEs (cross-feature import of `showListUndoBar`, to
    rename to a shared home after Build 3; two lib deletes of one row; the
    actions file now has two failure shapes; class order in the default bar;
    `groceryWrites.ts` trend). Exact STRUCTURE.md text supplied; Fury applies
    it.
  - Vision: BLOCKED. Restore ran quantity through `floorQuantity`, so Undo of
    "0.5 lbs" came back as 1 lbs (the contract's own bug). NOTEs: the action
    imports `UNDO_FAILED` from a `"use client"` file (a client reference on
    the server); default bar class order differs from the original string;
    placement points for Strange. Failure path, restore safety, callers and
    guard forms all checked clean. Gauntlet re-run green.
  - Strange: BLOCKED. When the add bar is expanded (focused, or holding
    text) it is about 39px taller and covers the Undo bar (both `z-40`, the
    add bar paints later). NOTE: on iPad the bar is `max-w-md` at the right
    while the add bar is centred `max-w-3xl`, unlike Fury's call 1. Phone and
    iPad, light and dark otherwise pass: 18px gap, Undo 64x48, row returns to
    its exact place, warn bar on a failed delete. Screenshots in the session
    scratchpad (not kept in the repo).
- **C2 dispatched:** one fix batch for both blockers and the NOTEs inside
  this mission's scope.
- **C2 built by Stark:** DONE, Gauntlet green (2807/2807; UTC 2797 + 10
  skipped; tsc, lint, build). Inner bar class is a template with a
  `max-w-3xl`/`max-w-md` switch, not a whole-string ternary; Vision proved
  it renders the same string. `groceryWrites.ts` now 458.
- **Gates pass 2:** Vision PASS (NOTEs: inner-class wording vs contract
  letter; the add-bar height variable has one owner, fine while no page
  mounts two add bars; no quantity or name caps on the reader, no more power
  than normal adding). Strange pass 2 was stopped when Bryce paused
  (usage limit) and re-run when he came back.
- **Strange pass 2 (2026-11-30):** PASS. 18px clear of the add bar both
  collapsed (66px) and expanded (123px) at 390, 1180 and 1366 wide, light
  and dark; the bar moves with the add bar in one frame; its edges match the
  add bar's at every width, pinned menu included; Undo 64x48; row and
  quantity back exactly; warn bar on a failed delete; `--add-bar-height`
  gone after leaving Shopping; Inventory unchanged. All "zz strange" test
  rows removed from the dev branch (one left by the stopped run included).
- **Hill (2026-11-30, Bryce away in bypass mode, asked for Hill in chat):**
  Fury's call 1 kept, high confidence: the bar sits just above Shopping's
  add bar. Hill's sentence added to DESIGN.md's `UndoBar` entry, and the
  PR 180 note "Grocery's delete ... not covered" replaced, since it now is.
  Decided by Hill, for Bryce to review (noted in his phone test). Hill ran
  as a general-purpose Opus stand-in reading `.claude/agents/hill.md`,
  because this session had not loaded the hill agent type.

## Resume here

Done: all gates passed (see the gate log). Left: push, PR, Gauntlet check,
merge, production check; then fill in the Delivery section below.

## Notes

- Out-of-scope follow-up: `showListUndoBar` in `src/lib/listUndo.ts` is
  generic (message + restore); once Build 3 lands it could be renamed to a
  shared name so Grocery does not import from a Lists file.
