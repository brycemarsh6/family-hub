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
  `canSeeList`, `canUsePrivate`, `showsPrivateSwitch`, `mayChangePrivacy`
  and `visibleListsWhere`. A shared list is the whole family's: every
  login, kids and the Tablet included, sees, changes and deletes it. A
  private list is its maker's alone (not admins, not the Tablet, not
  Winnie); with its maker gone (`createdById` null) no one sees it. Only a
  parent or admin may turn Private on, and only on a new list or one they
  made. A second copy of any of these tests, in a page, a component or an
  action, is a BLOCKER.
- Every query that returns lists builds its where-clause from
  `visibleListsWhere`; a single list is also checked with `canSeeList`.

## Reads, writes and actions

- `src/lib/listsRead.ts` (`server-only`) is the only reader of both tables:
  `loadListsForViewer` (the home's rows with items left) and
  `loadListForViewer` (one list and its items, or null for unknown and
  hidden alike, which the page turns into the same 404).
- `src/lib/listWrites.ts` (`server-only`, no session, no
  `revalidatePath`) is the only writer. Every function takes the viewer
  first and checks the list through `access.ts` before it writes; an
  unknown id and a hidden list answer the same `LIST_NOT_ALLOWED` words,
  so a private list's existence never leaks. Restores (`restoreList`,
  `restoreItems`) treat the snapshot as untrusted: re-narrowed, re-capped,
  new ids, Private only for its own maker.
- `src/app/actions/lists.ts` holds one Server Action per write. Each opens
  with `getVerifiedUser()` (guard form a; the Tablet is not refused),
  builds the viewer from the session, calls the write and refreshes
  `/lists` with `revalidatePath("/lists", "layout")`. A Winnie route, when
  it comes, calls the same writes behind its own gate.
- Caps and counts: `src/lib/lists/listRules.ts` (`LIST_NAME_MAX`,
  `ITEM_TEXT_MAX`, `ITEM_NOTE_MAX`, `MAX_LISTS`, `MAX_ITEMS_PER_LIST`, the
  cleaners, `itemsLeft`, `splitItems`, `nextSortOrder`). Colors and icons:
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
- Undo: the shared `useUndoBar` hook and one `UndoBar` per screen. A list
  deleted from its own page is handed to Lists home through
  `src/components/listUndo.ts` (a tiny client store read with
  `useSyncExternalStore`), which runs the delete and raises the bar.
- Colors: the `--list-*` token family in `globals.css` (DESIGN.md, Color
  semantics, "List colors"). A list color is never used for small text.
