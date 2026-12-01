# Mission: Quick Lists L1, Lists

**Project:** family-hub (Marshee)
**Status:** DELIVERED (merged 2026-11-30, production checked)
**Started:** 2026-11-30 · **Updated:** 2026-11-30

Plan: `.avengers/plans/quick-lists-v1.md` (the source of truth; its
"Decisions Bryce made" are settled and its "Defaults I chose" are accepted).
Approved mock: https://claude.ai/artifact/Fehu4saGxxM74DrSYqgrwH (screens A
Lists home, B Inside a list, C New list). iPad landscape mock (drawn by this
mission, waiting on Bryce): https://claude.ai/artifact/33whYAeTHEFCPshQyMn1YP

## Brief

- **Goal:** replace the "Coming soon" `/lists` page with real shared family
  lists: two additive tables (`QuickList`, `QuickListItem`), a Lists home
  ("My lists" with a colored icon circle, name, lock on private lists, items
  left, "Add list"), one list's page (big colored title, round checkboxes,
  a "New item" line that saves on return, an optional note per item edited
  in a sheet, done items behind "N done · Show · Clear"), a New / Edit list
  sheet (name, six colors, a small Lucide icon set, Private for parents and
  admins only), access rules as pure tested code, and an iPad landscape
  layout (lists left, open list right) once Bryce says yes to its mock.
- **Done means:** the plan's L1 entry under "What done means for each PR": a
  parent makes a list, adds items, checks them off, clears them; a second
  login sees the shared list and does not see the first login's private
  one, on the page AND when the Server Action is called directly with the
  private list's id (a test or scripted call, with a positive control that
  the owner's own call works). The Tablet can check off. Every assembled
  gate passes, the Gauntlet is green, the PR is merged, production deploy
  checked, `git log origin/main..HEAD` clean.
- **Out of scope:** Tasks and the task database change (L2), the To-do list
  and the two top cards on Lists home (L3, the layout leaves room), the
  dashboard tile (L4), Winnie / Assistant API access, drag to reorder,
  quantities, repeat, sub-items, moving items between lists.

## Danger register

From AGENTS.md (absolute for every agent):
- Local dev uses the Neon `dev` branch only. If a `DATABASE_URL` host is not
  the dev endpoint, stop. Production's string lives only in Vercel.
- Never `npm run db:seed` / `npm run db:reset`. Test data only through
  scoped scripts that delete only what they created.
- The dev branch holds a real snapshot of family data: private.
- Never write a clean/reset script for the `User` table.
- Migrations additive only; Fury reviews the SQL before it is applied, dev
  branch only.
- Never `git add -A` / `git add .`; stage by path; `git show --stat HEAD`.
- No direct pushes to `main`: branch, PR, Gauntlet green, merge.
- A new test folder ships its `package.json` glob entry (and the CI
  workflow's UTC and Los Angeles globs) in the same commit as its first test.
- Another chat (L2) edits `prisma/schema.prisma` at the same time: touch
  only the new `QuickList` / `QuickListItem` blocks and the `User`
  back-relation lines; sync with `main` right before merging.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test <the package.json glob list, with src/lib/lists/*.test.ts>`
- `npm run build`
- CI also runs the fresh-database migrate + `migrate diff` check, the
  smokes, and the record check.

## Assembled

- Stark + Vision (always).
- Strange: new screens a human sees, a new color token family, a DESIGN.md
  amendment (Dusty Blue gets its first job).
- Captain: a new `src/lib/lists/` folder, new lib files, new routes, a new
  companion doc `docs/structure/lists.md`.
- Banner: once, before contracts, for the patterns the builders must copy
  (session guards, private-goal visibility, check rows, sheets, swipe,
  UndoBar, wide pages, tokens).

## Contracts

Shared facts for every contract (Banner's brief, 2026-11-30):
- Sessions: `getVerifiedUser()` (`src/lib/dal.ts`) returns `{ userId, role,
  isDevice, ... } | null`; roles `admin | parent | kid | device` and
  `MANAGER_ROLES = ["admin", "parent"]` in `src/lib/constants.ts`. The
  Tablet is `role === "device"`.
- Pattern to copy for a private record: `src/lib/goals.ts` `canSee`,
  `src/lib/goalsRead.ts` (filter in the read), `src/app/actions/goals.ts`
  (one refusal text for hidden and missing, so a private record's
  existence never leaks). Writes: `src/lib/goalWrites.ts`,
  `src/lib/groceryWrites.ts` (`import "server-only"`, no auth inside, the
  caller passes the viewer). Actions return `{ error?: string }`, never
  throw for a refusal.
- Components to reuse, never re-make: `SwipeActions`, `BackLink`,
  `ToggleSwitch`, `ActionSheet`, `UndoBar`, `EmptyState`, `Skeleton`;
  sheets are hand-built like `TitleSheet.tsx` / `GroceryItemEditSheet.tsx`.
  Optimistic pattern: `GroceryList.tsx` (`useOptimistic` + `useTransition`).
- Migrations: write `migration.sql` by hand (or print it with
  `npx prisma migrate diff`), never `prisma migrate dev`, never `reset`.
  Fury reviews the SQL and applies it to the dev branch with
  `npx prisma migrate deploy` after checking the `ep-hidden-pine-` host.
- Test globs live in THREE places: `package.json` `test`, and the two
  `.github/workflows/ci.yml` lines that repeat it under TZ=UTC and
  TZ=America/Los_Angeles. All get `src/lib/lists/*.test.ts` in the same
  commit as the first test. (First written as "four places"; Stark's C1
  report counted three, which `grep -n 'src/lib/rewards' package.json
  .github/workflows/ci.yml` confirms.)

Access rules (structure, Fury's call within the plan's defaults):
- A shared list (`isPrivate` false) is seen and changed by every login, kids
  and the Tablet included: make, rename, recolor, delete, add, check,
  clear.
- A private list is seen and changed only by its maker
  (`createdById === viewer.userId`). Admins, the Tablet and Winnie never.
  A private list whose maker is gone (`createdById` null) is seen by no one.
- The Private switch shows, and `isPrivate: true` is accepted by the
  server, only for a parent or admin, and only on a new list or on a list
  they made. A kid or the Tablet sending `isPrivate: true` is refused.
- Every refusal and every unknown id answer the same words
  (`LIST_NOT_ALLOWED`), so a private list's existence never leaks.

### C1 - the data layer: tables, rules, writes, reads, actions, tests
- **Status:** DONE (gating with C2)
- **Objective:** add `QuickList` and `QuickListItem`, the pure rules in
  `src/lib/lists/`, the shared writes, the one reader and the Server
  Actions, every one of them enforcing the access rules above, with tests.
- **Boundaries:** may touch: `prisma/schema.prisma` (ONLY two new model
  blocks appended at the end, plus back-relation lines in `model User`),
  new `prisma/migrations/20261130100000_quick_lists/migration.sql`,
  new `src/lib/lists/access.ts`, new `src/lib/lists/access.test.ts`,
  new `src/lib/lists/listRules.ts`, new `src/lib/lists/listRules.test.ts`,
  new `src/lib/lists/listLook.ts`, new `src/lib/lists/listLook.test.ts`,
  new `src/lib/listVocabulary.ts`, new `src/lib/listWrites.ts`,
  new `src/lib/listsRead.ts`, new `src/app/actions/lists.ts`,
  `package.json` (the `test` script's glob only),
  `.github/workflows/ci.yml` (the two TZ test globs only).
  The schema file is over 650 lines but STRUCTURE.md exempts it ("the
  schema stays exempt"), so its size is not a finding.
  Must not touch: `model Task` or any other existing model's fields (L2 is
  editing `Task` in parallel), any page or component, `src/app/globals.css`,
  `DESIGN.md`, `STRUCTURE.md`, `CLAUDE.md`, `src/lib/startPage.ts`,
  `src/lib/nav.ts`. Must not run: `prisma migrate dev`, `prisma migrate
  deploy`, `prisma db push`, `db:seed`, `db:reset`, anything that writes to
  a database. (`npx prisma generate` and `npx prisma migrate diff` are fine.)
- **Spec:**
  - Tables exactly as the plan's "New tables (L1, additive)": `QuickList`
    (`id String @id @default(cuid())`, `name`, `color` key, `icon` key,
    `isPrivate Boolean @default(false)`, `sortOrder Int`, `createdById
    String?` SetNull, `createdAt`, `updatedAt`, `@@index([createdById])`)
    and `QuickListItem` (`listId` Cascade, `text`, `note String?`,
    `checkedAt DateTime?`, `checkedById String?` SetNull, `sortOrder Int`,
    `createdById String?` SetNull, timestamps, `@@index([listId])`). Two
    User relations on `QuickListItem` need named relations. A comment
    block above each model in the file's own style.
  - `migration.sql`: CREATE TABLE x2, the indexes, the FKs (SetNull /
    Cascade). Nothing that alters or drops an existing table. A header
    comment saying what it is. It must equal what `prisma migrate diff`
    prints for the schema change.
  - new `src/lib/lists/access.ts` (pure: no `server-only`, no db): type
    `ListViewer = { userId: string; role: string }`; `canSeeList(list,
    viewer)`; `canUsePrivate(role)` (parent or admin); `showsPrivateSwitch(
    viewer, list | null)` (new list, or a list the viewer made, and
    `canUsePrivate`); `mayChangePrivacy(viewer, list | null, nextPrivate)`
    for the server; `visibleListsWhere(viewer)` returning the plain
    where-object `{ OR: [{ isPrivate: false }, { isPrivate: true,
    createdById: viewer.userId }] }`.
  - `listRules.ts` (pure): caps `LIST_NAME_MAX = 60`, `ITEM_TEXT_MAX = 200`,
    `ITEM_NOTE_MAX = 200`, `MAX_LISTS = 200`, `MAX_ITEMS_PER_LIST = 500`;
    `cleanListName`, `cleanItemText` (trim, collapse spaces, null when
    empty or over the cap), `cleanItemNote` (empty becomes null);
    `itemsLeft(items)`, `splitItems(items)` -> `{ open, done }` each by
    `sortOrder` then `createdAt`; `nextSortOrder(rows)`.
  - `listLook.ts` (pure): `LIST_COLORS = ["sage", "blue", "brick", "rust",
    "gold", "plum"]`, `LIST_ICONS = ["list", "wrench", "bag", "gift",
    "home", "star", "luggage"]`, narrowers `toListColor` / `toListIcon`
    (unknown -> "sage" / "list"), defaults, `listColorVar(color)` ->
    `"var(--list-<color>)"`.
  - new `src/lib/listVocabulary.ts`: every word the feature shows (page and
    section titles, "Add list", "New list", "Edit list", "New item", "Done",
    "Cancel", "Private", the Private hints "Off: the whole family sees it"
    / "On: only you see it", "N done", "Show", "Hide", "Clear", "Edit",
    "Delete", "Delete list", "Note", undo messages, color and icon labels,
    empty state, `LIST_NOT_ALLOWED = "You can't change that list."`,
    `NOT_SIGNED_IN`, the length-cap messages). Shape like
    `habitVocabulary.ts`. No React, no lucide.
  - new `src/lib/listWrites.ts` (`import "server-only"`): every function takes
    the `ListViewer` first and loads the list (for item writes, through
    the item) and calls `canSeeList` before writing; an unknown id and a
    hidden list both return `{ error: LIST_NOT_ALLOWED }`. Functions:
    `createList`, `updateList` (name, color, icon, isPrivate via
    `mayChangePrivacy`), `deleteList` (returns a snapshot of the list and
    its items), `restoreList(viewer, snapshot)` (re-creates with NEW ids;
    caps re-applied; `isPrivate` only via `mayChangePrivacy` and only when
    the snapshot's maker is the viewer; `createdById` = the snapshot's maker
    when that user still exists, else null), `addItem`, `updateItem` (text,
    note), `setItemChecked` (sets/clears `checkedAt` and `checkedById`),
    `deleteItem` (returns a snapshot), `clearDone(viewer, listId)` (deletes
    that list's checked items, returns their snapshots), `restoreItems(
    viewer, listId, snapshots)` (re-adds with their text, note, checked
    state and sortOrder; caps re-applied). Results `{ ok: true, ... } |
    { error: string }`. Caps on counts enforced.
  - new `src/lib/listsRead.ts` (`server-only`): `loadListsForViewer(viewer)`
    (id, name, color, icon, isPrivate, itemsLeft; ordered by `sortOrder`
    then `createdAt`; the where clause comes from `visibleListsWhere`) and
    `loadListForViewer(viewer, id)` (list + items, or null when unknown or
    hidden; `canSeeList` checked too). Narrow `select`s.
  - new `src/app/actions/lists.ts` (`"use server"`): one action per write;
    each opens with `const user = await getVerifiedUser(); if (!user)
    return { error: NOT_SIGNED_IN };`, builds the viewer from
    `user.userId` / `user.role`, calls the write, then
    `revalidatePath("/lists", "layout")`. The Tablet is not refused. No
    type re-exports from this file (STRUCTURE.md rule).
  - Tests: `access.test.ts` covers maker / other parent / admin / kid /
    Tablet against shared and private lists, a null maker, the switch and
    `mayChangePrivacy` for each role, and `visibleListsWhere`'s shape.
    `listRules.test.ts` covers caps, trimming, empty, counts, ordering.
    `listLook.test.ts` covers narrowers. Use `node:test` +
    `node:assert/strict` like `src/lib/goals.test.ts`.
- **Verification:** `npx prisma validate` -> valid; `npx prisma generate`
  -> ok; `npx prisma migrate diff --from-migrations prisma/migrations
  --to-schema prisma/schema.prisma --script` (or the form the installed
  Prisma accepts without a database) shows only this mission's two tables
  and equals `migration.sql`; `npx tsc --noEmit` -> 0 errors; `npx eslint
  .` -> 0 errors; `npm test` -> all pass, count higher than before by this
  mission's tests; the TZ=UTC direct command with the new glob -> pass;
  `grep -c 'src/lib/lists' package.json .github/workflows/ci.yml` shows the
  glob in all three places.
- **Evidence required:** the full `migration.sql`; the `migrate diff`
  output; test counts before and after (Denver and UTC); tsc and eslint
  output; `git diff --stat`; a `git diff prisma/schema.prisma` showing only
  additions.
- **Done criteria:** Fury reads the SQL and the diff of the schema; Vision
  re-runs the gauntlet and hunts for any write path that skips
  `canSeeList` or lets a non-manager set Private.
- **Report:** see handoff log

### C2 - the phone screens: Lists home, one list, the sheets, the colors
- **Status:** DONE (gating with C1 and C3)
- **Objective:** build the phone layout of screens A, B and C of the
  approved mock with Marshee's components and rules, and add the six list
  colors as a measured token family.
- **Boundaries:** may touch: `src/app/(app)/lists/page.tsx` (replace),
  new `src/app/(app)/lists/loading.tsx`, new `src/app/(app)/lists/[id]/page.tsx`,
  new `src/app/(app)/lists/[id]/loading.tsx`, new `src/components/ListsHome.tsx`,
  new `src/components/QuickListRow.tsx`, new `src/components/ListIcon.tsx`,
  new `src/components/QuickListView.tsx`, new `src/components/QuickListItemRow.tsx`,
  new `src/components/QuickListItemSheet.tsx`,
  new `src/components/QuickListSheet.tsx`, new `src/components/listUndo.ts`, `src/app/globals.css` (the new `--list-*` tokens in `:root`, the
  dark block and `@theme inline` only), `src/lib/listVocabulary.ts` (adding
  words only). Must not touch: anything C1 made except adding words, the
  shared components (`SwipeActions`, `UndoBar`, `ToggleSwitch`, `BackLink`,
  `ActionSheet`), `prisma/`, `DESIGN.md`, `STRUCTURE.md`, `CLAUDE.md`,
  `nav.ts`, `startPage.ts`, any other page.
- **Spec:**
  - Lists home (`/lists`): page title "Lists" as `h1`; a "My lists"
    section: one `bg-surface` rounded card of rows (56px+ tall): an icon
    circle in the list's color with its Lucide icon, the name, a lock
    (`Lock`, with an accessible "Private") on a private list, then the
    count of items left and a chevron. Each row links to `/lists/[id]`
    and has `SwipeActions` Edit (neutral) then Delete (danger, last).
    "Add list" (`Plus`, accent, 48px) opens the New list sheet. No lists:
    `EmptyState` with the Add list control. Leave a clearly marked empty
    slot above "My lists" for L3's two cards (a comment, no UI).
  - One list (`/lists/[id]`): `BackLink` to `/lists` ("Lists"), an
    options button (`Ellipsis` in a circle, 44px+, accessible "List
    options") opening `ActionSheet` with Edit list, then Delete list last.
    Big title in the list's color (large text). Open items in a
    `bg-surface` card: a round check (24px circle inside a 44px+ target,
    `aria-pressed` or a real checkbox, accessible name = the item), the
    text and the note under it in `text-muted`; tap the text opens the
    item sheet (name + note, Save); `SwipeActions` Delete on the row.
    Under the items, the "New item" line: a dashed circle and an input;
    Enter saves (optimistic, temp id), clears and keeps focus for the
    next; empty Enter does nothing; blur with text saves too. Then the
    done bar when anything is checked: "N done", "Show" / "Hide",
    "Clear" (one tap, deletes checked items, Undo bar). Shown done items
    are struck through and paired with a checked glyph (DESIGN.md
    line-through rule) and can be unchecked. An item checked during this
    visit stays in place, struck, until the next page load, so a slip is
    easy to undo; the count updates at once.
  - New / Edit list sheet (one component): header Cancel / title / Done
    (Done disabled while the name is empty); a large icon circle preview;
    the name input (centered, bold, in the chosen color); Color: six
    44px+ swatches as real buttons with accessible names and a selected
    ring; Icon: the seven icons as 44px+ buttons, selected ring; Private:
    `ToggleSwitch` with the hint line, shown only when
    `showsPrivateSwitch` says so. Default for a new list: sage + list.
    The server's error words show in the sheet.
  - Deleting a list (home swipe or list options) is one tap with an
    `UndoBar` that calls `restoreList`; from the list page it routes to
    `/lists` and the Undo bar shows there (the pending undo is handed over
    through `listUndo.ts`, a tiny client store read with
    `useSyncExternalStore`). Deleting an item and Clear also offer Undo
    (`restoreItems`). The bar itself is the existing `useUndoBar()` hook
    (`src/lib/useUndoBar.ts`, read-only here) plus one `<UndoBar>` per
    screen, exactly as `CalendarViews.tsx` mounts it.
  - Every write is optimistic (`useOptimistic` + `useTransition`, as
    `GroceryList.tsx`) and shows the server's error words on failure.
  - Colors: `--list-sage`, `--list-blue`, `--list-brick`, `--list-rust`,
    `--list-gold`, `--list-plum` in `globals.css`, light and dark, mapped
    in `@theme inline`. Start from the mock (`#5a6b4f`, `#4f7489`,
    `#a63a2a`, `#8a4b1f`, `#a87500`, `#6b4f7a`); dark values lighter.
    Measure and write in a comment beside each: the icon on the circle
    (3:1 floor, a graphic; pick white or `--bg` per mode so it passes) and
    the color as large title text on the page background (3:1). Small
    text never uses a list color: Show, Clear, the options icon and Add
    list use `text-accent`.
  - Sizes in rem, never px text; Lucide outline icons only; `loading.tsx`
    skeletons in the page's shape.
  - Wide screens: the page keeps phone width for now (no
    `data-page-width`); the iPad layout is C3, after Bryce's yes.
- **Verification:** `npx tsc --noEmit`, `npx eslint .`, `npm test`, `npm
  run build` all pass; `wc -l` each new file (soft cap 350).
- **Evidence required:** command outputs; the contrast numbers for each
  token in both modes and how they were computed; `wc -l` of every new
  file; `git diff --stat`.
- **Done criteria:** Strange reviews the running screens against DESIGN.md
  and the mock; Vision re-runs the gauntlet and checks the optimistic paths
  and that no screen shows a control the server would refuse.
- **Report:** see handoff log

### C3 - iPad landscape: lists left, open list right; Lists as a start page
- **Status:** DONE (gating). Bryce said yes 2026-11-30, relayed by the
  planning chat, his words: "I'm good with all those recommendations.")
- **Objective:** on a wide container, show the lists on the left and the
  open list on the right (the first list when none is chosen), exactly as
  https://claude.ai/artifact/33whYAeTHEFCPshQyMn1YP; and offer Lists in
  Settings' "Open Marshee on".
- **Boundaries:** may touch: `src/app/(app)/lists/page.tsx`,
  `src/app/(app)/lists/loading.tsx`, `src/app/(app)/lists/[id]/page.tsx`,
  `src/app/(app)/lists/[id]/loading.tsx`, `src/components/ListsHome.tsx`,
  `src/components/QuickListRow.tsx`, `src/components/QuickListView.tsx`,
  `src/components/QuickListSheet.tsx`, `src/components/QuickListItemSheet.tsx`,
  `src/components/QuickListItemRow.tsx`, `src/components/listUndo.ts`,
  new `src/components/ListsSplit.tsx` (only if a shared two-pane wrapper
  is cleaner than repeating it in both pages), `src/lib/listVocabulary.ts`
  (words only), `src/lib/startPage.ts`, `src/lib/startPage.test.ts`.
  Must not touch: `src/lib/listWrites.ts`, `src/lib/listsRead.ts`,
  `src/app/actions/lists.ts`, `src/lib/lists/`, `prisma/`, shared
  components, `src/app/globals.css` (C2's tokens are final unless Strange
  blocks), `nav.ts`, any doc.
- **Spec:**
  - Both `/lists` and `/lists/[id]` put `data-page-width="wide"` on their
    root and on their `loading.tsx` root (docs/structure/layout.md, "Wide
    pages"). One `@container` wraps the two panes only; every sheet and
    the Undo bar sit outside it or are portaled (that file's rule 1).
  - The switch is a container variant, `@min-[52rem]:` (832px at Normal
    text size): below it, one screen at a time exactly as C2 built it;
    from it, two panes. Never `md:`/`lg:`, never `window.innerWidth` or
    `matchMedia` (rule 2). 52rem keeps an upright 11-inch iPad (820 wide)
    on one screen and gives a landscape iPad two panes even with the
    pinned Sidebar.
  - Left pane (about 24rem, fixed): the Lists home content (title, the
    L3 card slot comment, My lists, Add list). The open list's row carries
    `aria-current="page"` and a soft tint of its list color (Strange
    measures the row text on it). Right pane (the rest): the open list as
    C2 built it, on `bg-surface`, its title an `h2` there; on wide the
    `BackLink` hides (the left pane is the way back) and on a phone it
    shows.
  - `/lists` on wide opens the first list (by the reader's order) in the
    right pane without changing the URL; with no lists the right pane
    shows nothing but the page background (the empty state stays on the
    left). On a phone `/lists` shows only the home.
  - Tapping another list on wide goes to `/lists/[id]` as today; the left
    pane keeps its scroll position if Next's layout allows it simply, and
    otherwise that is a NOTE, not a hack.
  - Deleting the open list on wide goes back to `/lists` with the Undo
    bar, as on a phone.
  - Two fixes carried from C2's report: (a) the section title reads
    "My lists" (the approved mock's words; C1's `LISTS_SECTION_TITLE` said
    "Your lists"); (b) deleting a list from its own page must never flash
    the 404: hand the pending delete (the list id) to `listUndo.ts`, route
    to `/lists`, and let Lists home run `deleteList`, hide the row and
    raise the Undo bar, so the open page is gone before the list is.
  - Start page: drop the `/lists` exclusion in `START_PAGE_OPTIONS` (and
    its "coming soon" comment); update `startPage.test.ts` so it asserts
    Lists IS offered and `startPageLabel("/lists")` is "Lists".
- **Verification:** `npx tsc --noEmit`, `npx eslint .`, `npm test`, `npm
  run build` pass; `grep -n "md:\|lg:\|innerWidth\|matchMedia" ` over the
  touched list files shows no layout switch by screen size; `wc -l` per
  touched file.
- **Evidence required:** command outputs; where the container is and what
  is outside it (file:line); the start-page test diff; `wc -l`.
- **Done criteria:** Strange screenshots 390, 820 (portrait) and 1180
  (landscape, and landscape with the pinned Sidebar) and checks the mock;
  Vision checks the layout rules and the start-page change.
- **Report:** (pending)

### C4 - fix batch, server side: access, rules, snapshot parser, writes, reader
- **Status:** DONE (uncommitted; lands in one commit with C5)
- **Objective:** clear Captain's three server-side BLOCKERs and the chosen
  server NOTES from gate pass 1, with tests, without changing any refusal.
- **Boundaries:** may touch: `src/lib/lists/access.ts`,
  `src/lib/lists/access.test.ts`, `src/lib/lists/listRules.ts`,
  `src/lib/lists/listRules.test.ts`, new `src/lib/lists/listSnapshot.ts`,
  new `src/lib/lists/listSnapshot.test.ts`, `src/lib/listWrites.ts`,
  `src/lib/listsRead.ts`. Must not touch: components, pages,
  `src/app/actions/lists.ts`, `src/lib/listVocabulary.ts`, `prisma/`,
  `package.json`, `ci.yml` (the `src/lib/lists/*.test.ts` glob already
  covers the new test), any doc.
- **Spec:**
  - `access.ts`: add `mayRestorePrivate(viewer, makerId: string | null)`:
    `canUsePrivate(viewer.role) && makerId !== null && makerId ===
    viewer.userId`. Tests: maker (parent and admin) true; another parent,
    a kid, the Tablet, a null maker false. `listWrites.ts` `restoreList`
    uses it in place of its inline test (`if (isPrivate &&
    !mayRestorePrivate(viewer, makerId)) return refused;`).
  - `listRules.ts`: add `listNameProblem(raw): "empty" | "tooLong" | null`
    and `itemTextProblem(raw)` (same shape), both built on the private
    `tidy`, with tests (empty, spaces only, not a string, at the cap, one
    over, null for a good value). Delete `nameProblem` / `textProblem` from
    `listWrites.ts`; it maps `"tooLong"` and `"empty"` to the existing
    vocabulary words. Add `export const LIST_ROW_ORDER = [{ sortOrder:
    "asc" }, { createdAt: "asc" }] as const;` (the one written row order)
    and use it in `listsRead.ts` and both `orderBy`s in `listWrites.ts`.
    `byOrder` stays (it sorts in memory) with a one-line comment that it
    is `LIST_ROW_ORDER` in memory.
  - New `listSnapshot.ts` (pure, no db): move `ListItemSnapshot`,
    `ListSnapshot`, `readItemSnapshot` and `readItemSnapshots` here from
    `listWrites.ts`, and re-export the two types from `listWrites.ts`
    (`src/app/actions/lists.ts` and `ListsHome.tsx` import them from there
    and are outside this boundary). Harden:
    `sortOrder` outside the Postgres int range (or not finite) becomes 0,
    so a forged 1e12 cannot make Prisma throw. Tests: a good row; text
    empty or too long rejected; note too long rejected; bad date
    rejected; a 1e12 and a -1e12 sortOrder clamp to 0; a non-array gives
    `[]`; ids that are not strings become null.
  - `listWrites.ts`: `createList`, `updateList` and `restoreList` answer
    `LIST_NAME_EMPTY` (not throw) when `fields` / `snapshot` is null or not
    an object. The `MAX_LISTS` count in `createList` and `restoreList`
    counts only `visibleListsWhere(viewer)` lists, so the cap cannot be
    used to count hidden private lists (Vision NOTE 1); `nextSortOrder`
    may still read every list's `sortOrder` (order only, no count leaks to
    the client). Keep every refusal's words and order exactly as now: the
    access check stays first.
  - `listsRead.ts`: `ListSummary` and `ListDetail` gain `canMakePrivate:
    boolean` from `showsPrivateSwitch(viewer, row)` (the house per-row
    boolean, like `canEdit`). Keep `createdById` on the types for now (C5
    removes the client's use of it; dropping the field is C5's call).
  - Restore attribution stays as is (Vision NOTE 2, Captain's note): the
    snapshot's maker and checker are kept when those accounts exist. Add a
    one-line comment at `restoreList` saying so and why (it records who
    made or checked, it never grants anyone anything private, since
    `mayRestorePrivate` requires the viewer to be the maker).
- **Verification:** `npx tsc --noEmit`, `npx eslint .`, `npm test`,
  `TZ=UTC node --import tsx --test src/lib/lists/*.test.ts`; then Fury's
  proof script from the repo root: `node --env-file=.env --import tsx
  /private/tmp/claude-501/-Users-brycemarsh-Developer-family-hub--claude-worktrees-quick-lists-l1-lists-3fc25b/23da99eb-c23d-49ed-b0be-30dd63b228ca/scratchpad/proof/private-list-proof.ts`
  (it checks the dev host itself and cleans up after itself) must still
  print 49/49 and 0 leftovers. `wc -l` on every touched file.
- **Evidence required:** outputs of each command; the new test names; the
  line counts (`listWrites.ts` must end under 350).
- **Done criteria:** gauntlet green, proof 49/49, `grep -n "trim()"
  src/lib/listWrites.ts` empty, `grep -n "makerId !== viewer" src/lib/listWrites.ts` empty.
- **Report:** BLOCKED-ON-CONTRACT on one line only: the new required
  `canMakePrivate` breaks `ListsHome.tsx`'s hand-built optimistic row
  (tsc TS2741), a must-not-touch file. Fury's contract error; C5 item 2
  already sets it, so C4 and C5 commit together. Everything else done:
  `npm test` 2697 pass, lists tests 37 pass, proof 49/49 with 0 left,
  no `trim()` and no inline maker test left in `listWrites.ts`; sizes
  `listWrites.ts` 326, `listSnapshot.ts` 56 (+ test 63), `access.ts` 56,
  `listRules.ts` 78, `listsRead.ts` 84. Deviation accepted: `restoreList`
  with a non-object snapshot keeps `NOTHING_TO_RESTORE` (the rule "keep
  every refusal's words" wins over the spec's `LIST_NAME_EMPTY`).


### C5 - fix batch, screens: one optimistic wrapper, booleans not roles, the wide-screen fixes
- **Status:** DONE (committed with C4)
- **Objective:** clear Vision's BLOCKER, Captain's client BLOCKERs and
  Strange's three BLOCKERs, plus the chosen screen NOTES, with no visible
  change beyond the fixes named here.
- **Boundaries:** may touch: `src/app/(app)/lists/page.tsx`,
  `src/app/(app)/lists/[id]/page.tsx`, `src/app/(app)/lists/loading.tsx`,
  `src/app/(app)/lists/[id]/loading.tsx`,
  `src/components/ListsHome.tsx`, `src/components/ListsSplit.tsx`,
  `src/components/QuickListRow.tsx`, `src/components/QuickListView.tsx`,
  `src/components/QuickListItemRow.tsx`, `src/components/QuickListSheet.tsx`,
  `src/components/QuickListItemSheet.tsx`, `src/components/ListIcon.tsx`,
  `src/components/listUndo.ts` (moved to new `src/lib/listUndo.ts`, the old
  path deleted), new `src/lib/lists/listItemChanges.ts` and its test,
  `src/lib/listVocabulary.ts`, `src/lib/useUndoBar.ts` (one export only),
  `src/lib/listsRead.ts` (only to drop the `createdById` field if nothing
  needs it).
  Must not touch: `src/lib/useOptimisticRun.ts`, `src/lib/listWrites.ts`,
  `src/lib/lists/access.ts`, `src/lib/lists/listRules.ts`,
  `src/lib/lists/listSnapshot.ts` (C4 makes it), `src/app/actions/lists.ts`,
  `prisma/`, `globals.css`, other shared components, any doc.
- **Spec:**
  1. **One optimistic wrapper (Captain BLOCKER 1).** Delete `SAVE_FAILED`
     from `listVocabulary.ts`. `QuickListView` uses `useOptimisticRun` for
     its item changes and its list-meta changes; `ListsHome` uses it for
     its list changes. Every save goes through `run(change, action,
     onSuccess, onError)`. A warn bar is raised from `onError`. Writes that
     hand back a snapshot capture it inside the action closure and raise
     `showListUndoBar` from `onSuccess`. Sheet saves that resolve
     `string | null` resolve null from `onSuccess` and the message from
     `onError`. The New item line's `onError` sets its error and gives the
     typed words back. No `try`/`catch` around an action stays in these
     files.
  2. **Booleans, not roles (Captain BLOCKER 2).** No client component
     receives `viewer`. Rows use C4's `canMakePrivate`; both pages pass
     `canUsePrivate={canUsePrivate(user.role)}` for the New list sheet;
     `QuickListSheet` takes `showPrivate: boolean`. The optimistic new row
     sets `canMakePrivate` from that page boolean.
  3. **Delete the open list from the left pane (Vision BLOCKER).**
     `ListsHome` takes `currentId?: string` (set only by
     `/lists/[id]/page.tsx`). When the row deleted is `currentId`, call
     `handOverListDelete(id)` then `router.push("/lists")`, as
     `QuickListView`'s own delete does; every other row deletes in place.
  4. **Tint and aria-current only where true (Strange BLOCKER 1).**
     `aria-current="page"` comes from `currentId` only (so `/lists` marks
     no row). `activeId` keeps driving the tint, which is written as a CSS
     variable (`style={{ "--row-tint": "color-mix(in srgb, <listColorVar>
     14%, var(--surface))" }}`) and shown only by
     `@min-[52rem]:bg-[var(--row-tint)]`, so one screen never shows it.
  5. **Count text on the tint (Strange BLOCKER 2).** When the row is the
     active one, its items-left count uses `text-muted-strong`; the lock
     stays `text-muted`.
  6. **Empty list words (Strange BLOCKER 3).** `EMPTY_ITEMS_BODY = "Add
     the first thing above."`
  7. **Item reducer and temp ids.** Move the pure item reducer
     (`applyItemChange` or its equivalent) and the `"temp-"` prefix to new
     `src/lib/lists/listItemChanges.ts` (`TEMP_PREFIX`, `isTempId`, the
     reducer), with tests (add, check, uncheck, edit, delete, clear done,
     restore, a temp row replaced). `ListsHome` and `QuickListView` import
     `TEMP_PREFIX` from there; no second copy. A temp (unsaved) item row
     has no swipe actions, like a saving list row (Vision NOTE 5).
  8. **Move `listUndo.ts`** to `src/lib/listUndo.ts` (it imports only
     `lib`), update every import, delete the old file.
  9. **One `UNDO_FAILED`.** `useUndoBar.ts` exports `UNDO_FAILED = "Couldn't
     undo. Try again."` and uses it at its line 73; delete the vocabulary
     copy; `listUndo.ts` imports it from `useUndoBar`.
  10. **Small ones.** `QuickListSheet` uses `DEFAULT_LIST_COLOR` /
      `DEFAULT_LIST_ICON` and `CLOSE` instead of typed literals. Delete
      `NEW_ITEM_TITLE` and `leftCount` from the vocabulary (no caller).
      The New item input gets `focus-visible:outline-offset-[-2px]` so
      its focus ring is not clipped. In `ListsSplit.tsx`, both panes get
      `max-w-3xl @min-[52rem]:max-w-none` so the one-screen fallback is
      as wide as every other page (Strange's note).
  11. Every touched file ends under 350 lines; `QuickListView.tsx` must.
- **Verification:** `npx tsc --noEmit`, `npx eslint .`, `npm test`,
  `TZ=UTC node --import tsx --test src/lib/lists/*.test.ts`, `npm run
  build`; `grep -rn "try {" src/components/ListsHome.tsx
  src/components/QuickListView.tsx` empty; `grep -rn "viewer"
  src/components/ListsHome.tsx src/components/QuickList*.tsx` empty;
  `grep -rn "SAVE_FAILED\|UNDO_FAILED\|temp-" src/lib/listVocabulary.ts
  src/components/` shows no second home; `wc -l` per touched file.
- **Evidence required:** command outputs; for each numbered item the
  file:line that does it; line counts.
- **Done criteria:** Vision re-gates the blocker and the wrapper; Strange
  re-shoots 390 home and list, 820, 1180 two panes (light and dark) and
  measures the active row's count; Captain re-checks the one-home rules.
- **Report:** DONE. tsc and whole-repo eslint clean, `npm test` 2705
  pass, lists tests 45 pass, build ok; no `try` in ListsHome or
  QuickListView, no `viewer` in any list component; `TEMP_PREFIX` only in
  `listItemChanges.ts`, `UNDO_FAILED` only in `useUndoBar.ts`. Sizes:
  `QuickListView.tsx` 341 (was 381), `ListsHome.tsx` 189,
  `QuickListSheet.tsx` 202, the rest under 140. Judgment calls: the
  `createdById` field dropped from `ListSummary`/`ListDetail` (still read,
  stripped before return); the focus ring needs the `!` modifier because
  `globals.css`'s `:focus-visible` rule is unlayered; the tint class sits
  only on the active row so the pressed state still works; "restore" and
  "temp replaced" are tested through `add` plus `splitItems` (the reducer
  has no restore type: Undo calls the server and revalidates). Left as
  NOTES: two Undo bars on wide, handover edge cases, a temp list's
  `Date.now()` id.


## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision (c73becb) | BLOCKED | 1: left-pane swipe Delete of the open list on wide lands on the 404 and loses Undo (`ListsHome.tsx` `remove`) | 7: MAX_LISTS counts hidden private lists (a count channel); restore trusts client maker/checker ids; out-of-range sortOrder and null fields throw; phone `/lists` marks the first row current; temp item swipe Delete; handover edge cases and two Undo bars on wide; merge prep (main's newer migration) and `QuickListView.tsx` 381 lines |
| 1 | Captain (c73becb) | BLOCKED | 4: six hand copies of the optimistic save shape plus a second `SAVE_FAILED` (rule: `useOptimisticRun.ts` is the only home); client sheets get `viewer` (role) to hide Private (rule: pass a boolean); `listWrites.ts:215` inline private-restore test outside `access.ts`; `nameProblem`/`textProblem` re-type the cleaners' tidy step | `QuickListView.tsx` 381/345 and `listWrites.ts` 362/304 (seams named: item reducer, snapshot parser); docs overclaims in lists.md; DESIGN.md has no list colors entry yet; slideshow.md and AGENTS.md stale about Lists and the test glob; defaults and `Close` typed; dead exports; `TEMP_PREFIX`, row order, `UNDO_FAILED` second homes; `listUndo.ts` belongs in `src/lib/`; branch behind main |
| 1 | Strange (c73becb) | BLOCKED | 3: on one screen the first list is tinted and `aria-current` though no list is open; the active row's items-left count fails 4.5:1 in light (`--muted` on the tint, 4.32 to 4.44); empty list says "below" but the New item line is above | Accepted the builders' calls (check circle, swatch ring, 4-column icons, emoji empty state, Add list placement, right pane card, cream page). Optimistic deletes break DESIGN.md's "Delete waits for the server" (same as Grocery; needs Bryce: named exception or wait); list colors share hexes with `--danger`/`--streak`/`--star`; one-screen panes wider than 768; Larger text at 1180 is near the 52rem switch; focus ring clipped; `Close` typed; placeholder contrast app-wide; DESIGN.md amendment drafted |
| 2 | Captain (0049483) | PASS | 0 | 4 pass-1 blockers fixed, taken notes done, Fury's docs true. Fury applied: DESIGN.md sage = `--accent` (light), lists.md "items re-narrowed" and "every save tap", STRUCTURE.md trend sizes inline, size log lists.md 87. Left for L2+: `readListSnapshot` one home, `ITEM_SNAPSHOT_SELECT` reuse, one import path for the snapshot types, a pure `listTypes.ts`, the globals.css list comment, a shared `showUndoBar` if a third copy appears |
| 2 | Strange (0049483) | PASS | 0 | 3 pass-1 blockers fixed and measured (active-row count light 4.74 to 4.98, dark 5.51 to 5.94; no tint or `aria-current` on one screen; "above"); left-pane delete of the open list routes home with Undo; focus ring whole; panes 768 below 52rem; saving item has no swipe; no regression from `useOptimisticRun`. Left: New item text sits flush to its focus ring (`px-2`/`-ml-2`), one-screen pane not centred 820 to 863, sage title shares `--accent`'s hex (recorded) |
| 2 | Vision (0049483) | PASS | 0 | Gauntlet green on the merged tree (Denver 2744, UTC 2734 + the 10 old DST skips, LA 2744, build) after `npx prisma generate` (the local client was stale after the main merge; CI generates its own); pass-1 blocker fixed and every other delete path traced; boundaries clean; proof 49/49, 0 left; migration re-diffed equal. Left: `router.push` keeps the deleted page in history (back swipe shows the 404; `replace` would fix), the slow-handover edge, forged null `fields` on addItem/updateItem and an out-of-range `checkedAt` throw (generic error, no leak), stale right pane briefly after deleting the first list on wide, the cap is now per viewer |

Vision pass 1 evidence: gauntlet re-run green (Denver 2684, UTC 2674 + 10
skipped, LA 2684, build); the 10 UTC skips are DST tests that skip the same
way on `origin/main` (pre-existing); migration rebuilt from the schema diff
matches; boundaries clean per commit (C3's commit also carries Fury's docs,
a NOTE); proof script re-run 49/49, 0 left; all 10 actions take the viewer
only from `getVerifiedUser()`; client code imports server-only files as
types only.

## Handoff log

- 2026-11-30: mission opened, branch `claude/quick-lists-l1-lists-3fc25b`
  synced with `main` (1183f2d). iPad mock published and sent to the
  planning chat for Bryce's yes. Banner dispatched.
- 2026-11-30: Banner's brief back. Contracts C1 and C2 written. Preflight:
  C1's one hard failure is `prisma/schema.prisma` over 650 lines, which
  STRUCTURE.md exempts ("the schema stays exempt"); C2's one is
  `src/lib/listVocabulary.ts`, which C1 creates. Both accepted. C1 dispatched
  to Stark.
- 2026-11-30: C1 reported DONE (tsc, eslint clean; Denver 2683 pass; UTC
  2673 pass, 10 skipped, Vision to check the skips predate this mission).
  `migrate diff --from-migrations` needs a shadow database, so Stark diffed
  against HEAD's schema instead; migration.sql equals that output. Fury read
  the SQL (two CREATE TABLE, two indexes, four FKs on the new tables only),
  checked the `ep-hidden-pine-` host and applied it with `npx prisma migrate
  deploy` (dev also holds another chat's `20261130185031_weekly_plan_topic_parts`,
  not ours). C1 committed; C2 dispatched.
- 2026-11-30: private-list proof (Fury, before the gates; Vision re-runs
  it). Script: `scratchpad/proof/private-list-proof.ts` in this session's
  scratchpad, run as `node --env-file=.env --import tsx <script>` from the
  repo (it stubs `server-only` in the require cache; the files under test are
  unchanged). It checks the `ep-hidden-pine-` host, reads User ids and roles
  only, makes one private list as an admin (owner) and one shared list, both
  named with a sentinel, and deletes both by id at the end (0 left). Result
  49/49: the owner adds, checks, sees, opens, renames and deletes; the
  second parent, the Tablet and a kid each get the list hidden from their
  lists, `loadListForViewer` null, and all 8 writes refused with the same
  words as an unknown id; the private list is unchanged afterwards; the
  Tablet and the kid may not create a private list; on the shared list
  every one of them sees it, adds and checks off (positive control), and
  the second parent clears done. First run was hollow for item writes (the
  script passed a string where `addItem` takes `{ text }`, so the owner's
  add failed and the item id was empty); caught by the owner-add positive
  control and fixed before the counted run. The Server Actions themselves
  cannot be called with a second login here (no test logins exist), so the
  action layer is proved by audit: each action builds the viewer from
  `getVerifiedUser()` and passes it to these same functions.
- 2026-11-30: Bryce said yes to the iPad mock and to Lists in "Open Marshee
  on" (relayed by the planning chat, quoted in C3). C3 written.
- 2026-11-30: C2 reported DONE: tsc, eslint clean, Denver 2683 pass, build
  ok, every new file under 350 (`QuickListView.tsx` 349). Contrast numbers
  in `globals.css` comments (script in this session's scratchpad,
  `contrast.mjs`). Stark's judgment calls for Strange: shared row card with
  SwipeActions' own rounding; a heavier `border-muted` check circle (passes
  3:1); a `--fg` ring plus a tick for the selected color and icon; icons in
  a 4-column grid; `EmptyState` takes an emoji (📝), which the shared
  component's API forces; Add list right-aligned under the card, not
  pinned. Two go to C3 (title wording, the 404 flash). C2 committed.
- 2026-11-30: C3 reported DONE: tsc, eslint clean, Denver 2684 pass, build
  ok. `ListsSplit.tsx` holds the one `@container` (two panes only), every
  sheet and the Undo bar portaled through `ListsPortal`; switch at
  `@min-[52rem]`; "My lists"; delete from the open list hands the id to
  `listUndo.ts` and Lists home runs it (no 404 flash); Lists offered in
  "Open Marshee on" with tests. NOTES: `QuickListView.tsx` 381 lines (over
  the 350 soft cap); the left pane's scroll is not kept between lists (no
  shared layout in the boundary); the hidden pane is still read on a phone.
  Fury wrote `docs/structure/lists.md`, the STRUCTURE.md entry and size log,
  the layout.md wide-pages lines and CLAUDE.md's Lists line (cut three
  bullets first; 250 lines). Committed; gates dispatched: Vision, Strange,
  Captain in parallel (Strange's temporary harness, if any, lives only in
  the working tree and is removed before the next commit).

- 2026-11-30: gate pass 1 back: Vision BLOCKED (1), Captain BLOCKED (4),
  Strange BLOCKED (3); all in the ledger. One fix batch written as two
  serial contracts, C4 (server side) then C5 (screens). Preflight: the
  cross-contract overlaps are serial dispatches (C1 to C5 never run
  together); C5's one other failure is `src/lib/lists/listSnapshot.ts`,
  which C4 creates. Accepted. Fury writes the record fixes (DESIGN.md
  amendment from Strange's draft, lists.md wording, slideshow.md,
  AGENTS.md's direct TZ command, STRUCTURE.md callers list and size log)
  while Stark builds. Optimistic deletes vs DESIGN.md's "Delete waits for
  the server" (Strange NOTE) go to Bryce as a follow-up; L1 keeps
  Grocery's behavior. C4 dispatched.

- 2026-11-30: C4 and C5 committed together (C4 alone failed tsc on the
  new required `canMakePrivate`, Fury's contract error). Fury's record
  fixes in the same commit: DESIGN.md (Dusty Blue's one job, the list
  colors entry, Strange's measured draft), lists.md (scoped claims, new
  homes, restore attribution line), slideshow.md start page line,
  AGENTS.md direct TZ command (+ lists, no directory count), STRUCTURE.md
  (`useOptimisticRun` callers, Layout map client-helper rule, Quick Lists
  size trend, lists.md 86). Synced with `origin/main` (5cb26f8): clean
  merge, no conflict; L2 not on main yet; `prisma migrate status` on the
  dev host: up to date. Gate pass 2 dispatched (Vision, Strange, Captain)
  on the merged tree.
- 2026-11-30: gate pass 2: Vision, Strange and Captain all PASS (ledger).
  Fury applied Captain's doc wording notes and wrote Bryce's phone test
  and the optimistic-delete question into `.avengers/status.md`.
- 2026-11-30: main moved (missions 93 follow-up, 104); merged again:
  `prisma/schema.prisma` and `.avengers/status.md` conflicted, both
  resolved by keeping both sides (two new models; two phone-test lines);
  schema diff against main is additions only; `prisma validate` ok;
  `migrate status` on dev up to date. Gauntlet on the merged tree: tsc,
  eslint clean, Denver 2757 pass, UTC 2747 + 10 old DST skips, LA 2757,
  build ok. Pushed; PR opened.

- 2026-11-30: merged (2b06248), production deploy READY, the quick_lists
  migration applied on production (build log). Delivery written on
  `claude/quick-lists-l1-records`.

## Delivery

- **Shipped:** PR https://github.com/brycemarsh6/family-hub/pull/173, merged
  2026-11-30 20:59 UTC as merge commit 2b06248 (GitHub merge-on-green,
  armed after Bryce said "Yes, turn it on", relayed by the planning chat).
  After the mission's first sync the branch was synced with main six more
  times (`git log --merges --first-parent 69681e2..` lists 552c75d,
  b7b84aa, 3acce89, 35328a3, c436dfa, eb0396c), bringing in missions 93,
  95, 104 and 105, the owner console plan and L2 #172; conflicts only in
  `prisma/schema.prisma` (two new models side by side), `.avengers/status.md`
  (phone-test lines, both kept), `src/app/(app)/lists/page.tsx` (main's
  login check on the old placeholder; ours already checks) and CLAUDE.md
  (L2's Calendar line taken, one line trimmed, 250). The last full local
  gauntlet (after L2 and Next 16.4): tsc, eslint clean, Denver 2784 pass,
  UTC 2774 + the 10 old DST skips, LA 2784, build ok.
- **Shipped check:** Vercel project family-hub, Production deployment
  `dpl_2qAt2ekR79KPbxoQgbyPMHFa1at2` for 2b06248: READY. Its build log
  shows `migrate-on-production` running `prisma migrate deploy` against the
  production host, "Applying migration `20261130100000_quick_lists`" and
  "The following migration(s) have been applied", and `/lists` and
  `/lists/[id]` in the route list. `git log origin/main..HEAD` on the
  mission branch after the merge: empty. Bryce's phone test is in
  `.avengers/status.md` ("Lists (Quick Lists L1)").
- **Deliberate leftovers:** (for L2 or later, none blocking) the
  optimistic-delete design question (status.md, waiting on Bryce);
  `router.replace` instead of `push` after deleting the open list; the
  slow-handover edge in `listUndo.ts`; null `fields` guards on
  `addItem`/`updateItem` and a Postgres-range check on `checkedAt`;
  `readListSnapshot` as the one snapshot home; `ITEM_SNAPSHOT_SELECT`
  reuse; one import path for the snapshot types; a pure `listTypes.ts`;
  the `globals.css` list comment pointing at DESIGN.md; New item input
  padding inside its focus ring; centring the one-screen pane from 820 to
  863; two Undo bars on wide; `ListIcon.tsx` rename.
