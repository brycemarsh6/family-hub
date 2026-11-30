# Mission: Quick Lists L1, Lists

**Project:** family-hub (Marshee)
**Status:** CONTRACTED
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

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|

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

## Delivery

- **Shipped:** (pending)
- **Shipped check:** (pending)
- **Deliberate leftovers:** (pending)
