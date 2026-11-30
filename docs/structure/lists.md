# Quick Lists structure rules

Part of STRUCTURE.md's One source of truth list: a second definition of
anything here is a BLOCKER. Plan: `.avengers/plans/quick-lists-v1.md`.
L1 built the lists (mission file `mission-quick-lists-l1-lists.md`); the
To-do list (L3) and the dashboard tile (L4) add their sections here.

## Tables

- `QuickList` (name, `color` key, `icon` key, `isPrivate`, `sortOrder`,
  `createdById` SetNull) and `QuickListItem` (`listId` Cascade, `text`,
  `note`, `checkedAt`, `checkedById` SetNull, `sortOrder`, `createdById`
  SetNull). Named so nothing collides with the many "list" words in the
  code. Colors and icons are stored as keys, never a hex or a component
  name.

## Who sees and changes a list

- `src/lib/lists/access.ts` (pure, tested) is the only home of the rule:
  `canSeeList`, `canUsePrivate`, `showsPrivateSwitch`, `mayChangePrivacy`,
  `mayRestorePrivate` and `visibleListsWhere`. A shared list is the whole family's: every
  login, kids and the Tablet included, sees, changes and deletes it. A
  private list is its maker's alone (not admins, not the Tablet, not
  Winnie); with its maker gone (`createdById` null) no one sees it. Only a
  parent or admin may turn Private on, and only on a new list or one they
  made. A second copy of any of these tests, in a page, a component or an
  action, is a BLOCKER.
- Every query in `listsRead.ts` builds its where-clause from
  `visibleListsWhere`; a single list is also checked with `canSeeList`.
  `listWrites.ts` finds one list by id and checks it with `canSeeList`; its
  `MAX_LISTS` count also uses `visibleListsWhere`, so the cap never counts
  someone else's private lists.
- A client component never gets the viewer or a role. The reader adds a
  per-row `canMakePrivate` boolean and each page passes one `canUsePrivate`
  boolean for a new list; the server check (`mayChangePrivacy`) stays the
  real gate.

## Reads, writes and actions

- `src/lib/listsRead.ts` (`server-only`) is the only reader for screens:
  `loadListsForViewer` (the home's rows with items left) and
  `loadListForViewer` (one list and its items, or null for unknown and
  hidden alike, which the page turns into the same 404).
- `src/lib/listWrites.ts` (`server-only`, no session, no
  `revalidatePath`) is the only writer. Every function takes the viewer
  first and checks the list through `access.ts` before it writes; an
  unknown id and a hidden list answer the same `LIST_NOT_ALLOWED` words,
  so a private list's existence never leaks. Restores (`restoreList`,
  `restoreItems`) treat the snapshot as untrusted: items re-narrowed by
  `src/lib/lists/listSnapshot.ts` (pure, tested), the list's own fields by
  the shared cleaners and narrowers, re-capped, new ids,
  Private only for its own maker (`mayRestorePrivate`). A restore keeps the
  snapshot's maker and checker when those accounts still exist: that only
  records who made or checked something, it never gives anyone a private
  list, so it is not a `validatedPeople` case.
- `src/app/actions/lists.ts` holds one Server Action per write. Each opens
  with `getVerifiedUser()` (guard form a; the Tablet is not refused),
  builds the viewer from the session, calls the write and refreshes
  `/lists` with `revalidatePath("/lists", "layout")`. A Winnie route, when
  it comes, calls the same writes behind its own gate.
- Caps and counts: `src/lib/lists/listRules.ts` (`LIST_NAME_MAX`,
  `ITEM_TEXT_MAX`, `ITEM_NOTE_MAX`, `MAX_LISTS`, `MAX_ITEMS_PER_LIST`, the
  cleaners and `listNameProblem` / `itemTextProblem`, `LIST_ROW_ORDER`,
  `itemsLeft`, `splitItems`, `nextSortOrder`). The screens' optimistic item
  changes and the `temp-` id prefix: `src/lib/lists/listItemChanges.ts`. Colors and icons:
  `src/lib/lists/listLook.ts` (the six color keys and the seven icon keys,
  their narrowers, `listColorVar`); the key-to-Lucide map lives only in
  `src/components/ListIcon.tsx`. Words: `src/lib/listVocabulary.ts`.
- Tests: `src/lib/lists/*.test.ts`, in the test glob in `package.json` and
  in both TZ legs of `.github/workflows/ci.yml`.

## Screens

- `/lists` (`ListsHome`) and `/lists/[id]` (`QuickListView`, with a
  `BackLink` on a phone). Rows: `QuickListRow`, `QuickListItemRow` (which
  also holds the New item line). Sheets: `QuickListSheet` (new and edit,
  one component) and `QuickListItemSheet` (name and note).
- Saves: every save tap goes through the shared `useOptimisticRun`; a failure
  shows a warn bar through its `onError`.
- Undo: the shared `useUndoBar` hook and one `UndoBar` per pane (on a wide
  screen the two panes can each show one). The open list deleted from its
  own page, or from its row in the left pane, is handed to Lists home
  through `src/lib/listUndo.ts` (a tiny client store read with
  `useSyncExternalStore`), which runs the delete and raises the bar, so the
  404 never shows.
- Colors: the `--list-*` token family in `globals.css` (DESIGN.md, Color
  semantics, "List colors"). A list color is never used for small text.
