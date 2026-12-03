# Mission 114: Who's viewing faces and each person's dashboard (Who's viewing, Build 4)

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR 197 merged 2026-12-03; production READY, migration applied)
**Started:** 2026-12-02 · **Updated:** 2026-12-03
**Plan:** `.avengers/plans/tablet-whos-viewing-v1.md`, "Build 4"
**Branch:** `claude/tablet-faces-6969c3`, rebased onto `origin/main` 567342f4 (after PRs 195 and 196).
**Approved mock:** https://claude.ai/artifact/Dy7xCWd5122EiDs7nZVBnA
**Questions mock (this build):** https://claude.ai/artifact/RG8sJGbydUWbr25GU3srdL (file `.avengers/mocks/tablet-faces-mock.html`)

## Brief

- **Goal:** On the wall tablet (role `device`), faces in the dashboard header
  (to the left of Customize), a small face on the floating menu button and on
  the rail's menu button, and a "Who's viewing" row at the top of the side
  menu. Tapping a face sets a lens (a cookie, not a sign-in): the dashboard
  shows that person's tablet layout and that person's things. Everyone goes
  back to the family view. The screensaver coming on clears the lens. A
  "Who's viewing" setting on `/settings/wall-tablet` unticks people who get
  no face.
- **Done means:**
  - Unit tests prove a private habit, a private goal and a private list of
    the viewed person return nothing through the lens, after a positive
    control proves the same items show for their owner.
  - The lens is null for any login but the device, and for a person who is
    deactivated, not a household member, or unticked.
  - Under a face the dashboard reads that person's tablet layout row (or a
    copy of their phone layout, read only), shows their Habits and Chores
    tiles, and Customize saves to their tablet row, never to
    `UserPreferences`. Everyone works as today.
  - Writes are unchanged: a check-off under a face goes through the Tablet's
    existing rights (`canLogFor` with the device actor).
  - Gauntlet green in both time zones; three gates pass; PR merged with the
    migration applied; production READY.
- **Out of scope:** per-viewer filters on Calendar and Habits (Build 5), To-do
  by person (Build 6); narrowing the Calendar or To-do tiles to the person
  (they show the family under a face until those builds); the Everyone
  tile's "left today" per person (mission 39 C8); nudges, shout-outs and
  plan-the-day notes under a face (they act as the person, plan call 2).

## Bryce's decisions

From the plan (approved 2026-12-01): faces in the dashboard header left of
Customize; a face on the menu button on other pages; faces first in the menu;
each person's tablet layout separate from their phone; which faces show is a
tablet setting, new people ticked, no names hard-coded; back to Everyone when
the screensaver comes on; private never shows.

Answered 2026-12-02, relayed by the planning chat, Bryce's words quoted:
"Yes to all three." So my three picks below are his decisions.

Sent to the planning chat 2026-12-02 with my picks:
1. Who may change the faces setting (pick: parents and the tablet, no PIN).
2. "Your dashboard" words on the tablet (pick: "this dashboard"; title
   "Customize Emily's dashboard" plus "Only the tablet changes. Emily's phone
   stays the same." under a face).
3. A "Viewing as Emily" line above the tiles (pick: none).

## Calls Fury made (structure)

1. **Each area gets one explicit lens rule in the file that owns its
   privacy.** Habits: the lens actor is `{ userId: person, role: "device" }`;
   `canSeeHabit` already hides private habits from a device. Goals: `Viewer`
   gains `throughTablet?: true`; `canSee` hides every private goal for it,
   `canEdit` is false for it, `canLog` allows only Together goals for it (the
   Tablet's real rights, so the tile never offers a button the server
   refuses). Lists: `ListViewer` gains `throughTablet?: true`; `canSeeList`
   and `visibleListsWhere` hide every private list for it.
2. **One pure file decides the lens:** `src/lib/tabletLens.ts` (cookie name,
   the "is this cookie a valid lens" decision over plain values, and
   `dashboardReaders`, the one function that builds every loader's viewer
   for a login plus lens). One server reader, `src/lib/tabletLensRead.ts`.
3. **The faces setting is a column** `hiddenFaceIds TEXT[]` on Build 3's
   `TabletSettings` (additive `ALTER TABLE ... ADD COLUMN` with a default),
   read and written only through `tabletSettingsRead.ts` /
   `tabletSettingsWrites.ts` (STRUCTURE.md, mission 113).
4. **`saveTabletLayout` moves** to `src/app/actions/tabletLayout.ts`
   (preferences.ts is 332 lines, Captain's note) and reads the lens on the
   server; the client never says whose row to write.
5. **The cookie** is httpOnly, sameSite lax, secure in production, path `/`,
   12 hours max age (a backstop; the screensaver clears it sooner). Its value
   is a person id and is re-checked against the database on every read.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev runs on the Neon `dev` branch only (`ep-hidden-pine-a6ajzk11-pooler`,
  checked 2026-12-02 in the main checkout's `.env`, copied to the worktree).
  A `DATABASE_URL` on any other host: stop.
- Never `npm run db:seed`, `db:reset`, `prisma migrate dev`, `migrate reset`,
  `db push`. Builders never touch a database. Fury reads the migration SQL and
  applies it to the dev branch with `npx prisma migrate deploy` after checking
  the host. Migration additive only.
- The dev branch holds real family data, including password hashes: private.
- **Never type the Tablet's password and never create a test device user**
  (no clean script for `User`). The device path is proven by unit tests and a
  tablet test for Bryce in `.avengers/status.md`.
- Never set or change the real parent PIN on the dev database.
- Stage by explicit path, never `git add -A` / `git add .`; `git show --stat HEAD` after each commit.
- `npm test` pins Denver; UTC is proven only by the direct command below.
- A permission check that tests `role === "device"` or `isDevice` inline
  outside `src/lib/tabletRules.ts` is a STRUCTURE.md BLOCKER (mission 39).
  (`canSeeHabit`'s existing device test is grandfathered.)

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`
- `npx prisma validate`
- CI: the Gauntlet check on the PR (it also builds an empty Postgres from every migration)

## Assembled

- Stark + Vision (always).
- Strange: new faces in the header, menu and settings, and Customize words.
- Captain: new lib files, a new action file, a moved action, a schema column.
- Banner: ran once (2026-12-02) for the loaders and privacy rules; brief
  summarized below.

## What exists today (Banner's brief, checked by Fury)

- `(home)/page.tsx` (300 lines): `isDevice` picks the layout row (:81-94);
  loaders in one `Promise.all` (:107-126): `loadGoalsTile({userId,isDevice})`,
  `loadDashboardHabits({userId,role})` only for a person,
  `loadCalendarWidget({userId,role})`, `loadListsWidget({userId,role})`,
  `loadSetupChecklist`, `loadHabitReport` only for a person; the notes
  (nudges, shout-out, planned today) need `habitsData` (:262-273); `save`,
  `addableKinds`, `defaultLayout`, `customizeGate` at :289-294.
- Goals: `findGoals()` reads every goal, privacy in code via `canSee`
  (`goalsRead.ts:89,112`); `canSee` lets the owner see a private goal, so a
  lens using the person's id alone would leak it.
- Lists: `visibleListsWhere` lets the maker see a private list; same leak.
- Habits: `loadTodayPage` reads the person's habits by participant id,
  private ones dropped by `canSeeHabit` in `habitsToday.ts`; a device actor
  never sees one. `checkHabit(habitId, forUserId?)` checks `canLogFor`, which
  lets the device log for any participant.
- Calendar events and Tasks have no privacy field.
- `householdPeople.ts` `HOUSEHOLD_PERSON_WHERE` excludes the device and
  deactivated people. `AvatarBadge` takes `displayName`, `avatarColor`, `size`.

## Contracts

### C1 — the lens, the privacy rules and the faces setting (server only, no screens)

- **Status:** DONE (Stark, 2026-12-02). tsc 0, eslint 0 errors (1 old warning
  in `WeeklyPlanSession.tsx`), Denver 2970 to 2988 pass, UTC 2988 (2978 pass,
  10 skipped), build ok, prisma validate ok. Fix round: `visibleListsWhere`
  keeps the OR shape through the lens (`{ OR: [{ isPrivate: false }] }`, no
  overloads); one faces reader `loadTabletFaceList` in `tabletLensRead.ts`,
  used by the action. Fury mutation-tested six rules by hand (goal `canSee`,
  goal `canLog`, list `canSeeList`, `visibleListsWhere`, the lens habit role,
  the lens goal flag): each removal fails its test. Migration SQL read (one
  `ALTER TABLE "TabletSettings" ADD COLUMN "hiddenFaceIds" TEXT[] DEFAULT
  ARRAY[]::TEXT[]`), host checked, applied to dev with `prisma migrate deploy`.
  `migrate diff` flags in Prisma 7.9 are `--from-schema` / `--to-schema`.
- **Objective:** Add the lens (pure decision, server reader, set/clear
  action), the three explicit privacy rules with tests, and the faces
  setting's column, read, write and action, with no screen changes.
- **Boundaries:**
  - may touch: `prisma/schema.prisma` (one field on `TabletSettings`); new
    `prisma/migrations/20261202120000_tablet_faces/migration.sql`;
    `src/lib/tabletRules.ts` + `src/lib/tabletRules.test.ts` (append);
    new `src/lib/tabletLens.ts`, new `src/lib/tabletLens.test.ts`,
    new `src/lib/tabletLensRead.ts`; `src/lib/tabletSettingsRead.ts`,
    `src/lib/tabletSettingsWrites.ts`; `src/lib/goals.ts` + `src/lib/goals.test.ts`;
    `src/lib/lists/access.ts` + `src/lib/lists/access.test.ts`;
    `src/lib/habits/access.test.ts` (append lens tests only);
    new `src/app/actions/tabletViewing.ts`; `src/app/actions/tabletSettings.ts`
    (append `saveTabletFaces`); new `src/lib/tabletFaces.ts` +
    new `src/lib/tabletFaces.test.ts` (pure: words for the setting, `facesFor`).
  - must not touch: any component, any page, `src/app/(app)/layout.tsx`,
    `src/app/actions/preferences.ts`, `src/lib/dashboardPicks.ts`,
    `src/lib/habits/access.ts`, `package.json`, any other migration, any
    database.
- **Detail:**
  - Schema: `hiddenFaceIds String[] @default([])` on `TabletSettings`, with a
    `///` comment: people who get no face on the tablet; new people start with
    one. Migration exactly:
    `ALTER TABLE "TabletSettings" ADD COLUMN "hiddenFaceIds" TEXT[] DEFAULT ARRAY[]::TEXT[];`
    (generate it with `npx prisma migrate diff --from-schema-datamodel <temp copy of git show HEAD:prisma/schema.prisma> --to-schema-datamodel prisma/schema.prisma --script`, no database).
  - `tabletRules.ts`: `tabletMayChooseViewer(role)` (device only; the faces
    and the lens) and `tabletMayChangeFaces(role)` (device only; parents and
    admins by the manager rule, as `tabletMayChangeWallTablet`). Tests: true
    only for `device` across `ROLES`.
  - `tabletFaces.ts` (pure): `TABLET_FACES_WORDS` (title "Who's viewing",
    help "Untick anyone who shouldn't get a face on the tablet. New people
    start ticked.", everyone "Everyone", saveError "Couldn't save. Try
    again.", notAllowed "Only a parent or the wall tablet can change this.");
    `facesFor(people: readonly HouseholdPerson[], hiddenIds: readonly string[]): HouseholdPerson[]`
    keeps order and drops hidden; `cleanHiddenFaceIds(input: unknown, peopleIds: readonly string[]): string[] | null`
    (array of strings, each a known person, de-duplicated; anything else null).
  - `tabletLens.ts` (pure, imports only types and `tabletRules`):
    - `TABLET_VIEWING_COOKIE = "marshee_tablet_viewing"`,
      `TABLET_VIEWING_MAX_AGE_SECONDS = 12 * 60 * 60`.
    - `type LensPerson = HouseholdPerson`.
    - `lensFromCookie(role: Role, cookieValue: string | undefined, faces: readonly HouseholdPerson[]): LensPerson | null`:
      null unless `tabletMayChooseViewer(role)` and the value is the id of
      someone in `faces` (faces = active household people with a face).
    - `dashboardReaders(user: { userId: string; role: Role; isDevice: boolean }, lens: LensPerson | null)`
      returns `{ habits: HabitActor | null; goals: Viewer; lists: ListViewer; calendar: HabitActor; personNotes: boolean; logFor: string | null }`:
      - no lens: exactly what the page passes today (habits null for the
        device, else `{userId, role}`; goals `{userId, isDevice}`; lists and
        calendar `{userId, role}`; `personNotes: !isDevice`; `logFor: null`).
      - lens: habits `{ userId: lens.id, role: "device" }`; goals
        `{ userId: lens.id, isDevice: false, throughTablet: true }`; lists
        `{ userId: lens.id, role: "device", throughTablet: true }`; calendar
        `{ userId: lens.id, role: "device" }`; `personNotes: false`;
        `logFor: lens.id`.
      Comment why each is safe (the rule each relies on).
  - `tabletLensRead.ts` (`server-only`): `readTabletLens(user: VerifiedUser): Promise<LensPerson | null>`:
    returns null without any db read unless `tabletMayChooseViewer(user.role)`
    and the cookie exists; else loads `loadHouseholdPeople()` and
    `loadTabletFaces()` and returns `lensFromCookie(...)` over
    `facesFor(...)`. Also `loadTabletFacesFor(user)` returning
    `{ faces: HouseholdPerson[]; viewingId: string | null } | null` (null for
    any login but the device) for the chrome in C3. One read path, no copies.
  - `tabletSettingsRead.ts`: `loadTabletFaces(client = db): Promise<{ hiddenFaceIds: string[] }>` (missing row: `[]`).
    `tabletSettingsWrites.ts`: `writeHiddenFaces(ids: string[], userId: string)` (upsert, as `writeCustomizeNeedsPin`).
  - `goals.ts`: `Viewer = { userId: string; isDevice: boolean; throughTablet?: true }`;
    `canSee`: a private goal is never seen `throughTablet`; `canEdit` false
    `throughTablet`; `canLog` `throughTablet` only for `ownerId === null`.
    Update the comments. No other goal rule changes.
  - `lists/access.ts`: `ListViewer = { userId: string; role: string; throughTablet?: true }`;
    `canSeeList` false for a private list `throughTablet`;
    `visibleListsWhere` returns `{ isPrivate: false }` `throughTablet`. Header
    comment: the lens.
  - `actions/tabletViewing.ts` (`"use server"`): `setTabletViewing(personId: unknown): Promise<{ error?: string }>`:
    `getVerifiedUser`; refuse unless `tabletMayChooseViewer(user.role)`;
    `null` clears the cookie; a string is accepted only if it is a face
    (same `facesFor` over `loadHouseholdPeople` + `loadTabletFaces`), else an
    error and no cookie change; sets the cookie with the options above;
    `revalidatePath("/", "layout")`. Never throws.
  - `actions/tabletSettings.ts`: `saveTabletFaces(hiddenIds: unknown): Promise<{ error?: string }>`:
    login; allowed for `MANAGER_ROLES` or `tabletMayChangeFaces(role)`;
    `cleanHiddenFaceIds` against `loadHouseholdPeople()` ids (null: error);
    `writeHiddenFaces`; `revalidatePath("/settings/wall-tablet")` and
    `revalidatePath("/", "layout")`.
  - **Privacy tests (the core):**
    - `habits/access.test.ts`: a private habit with participant `emily`:
      positive control `canSeeHabit({userId:"emily",role:"parent"})` true;
      `canSeeHabit(dashboardReaders(device, emilyLens).habits!, habit)` false.
      Also `canLogFor(deviceActor, "emily", sharedHabit)` true (the write
      path is unchanged).
    - `goals.test.ts`: Emily's private goal: owner sees it; the lens viewer
      from `dashboardReaders` does not; a private Together goal neither;
      her shared goal and a Together goal still show through the lens;
      `canEdit` false and `canLog` only Together through the lens.
    - `lists/access.test.ts`: Emily's private list: owner sees it, lens
      viewer does not; `visibleListsWhere(lensViewer)` deepEquals
      `{ isPrivate: false }`, and evaluated with the matcher from
      `listsTile.test.ts` (copy the tiny matcher, or import it if exported)
      it rejects her private list and keeps a shared one.
    - `tabletLens.test.ts`: `lensFromCookie` null for each non-device role,
      for undefined, for an unknown id, for a hidden person (not in faces);
      returns the person for the device. `dashboardReaders` with no lens
      equals today's shapes for a person and for the device (positive
      control), and every lens viewer is one of the safe shapes above.
    - `tabletFaces.test.ts`: `facesFor`, `cleanHiddenFaceIds` (non-array,
      non-string, unknown id, duplicates).
- **Preflight (2026-12-02):** one hard failure accepted: `prisma/schema.prisma` is over the 650 cap, as the one schema file always is (STRUCTURE.md exempts it). The "test imports must-not-touch" review line is a false match (`lists/access.test.ts` imports `lists/access.ts`, which is in bounds).
- **Verification:** the full Gauntlet; `npx prisma validate`; `wc -l` of every touched file.
- **Evidence required:** the diff; the migration SQL; test counts before and after in both zones; tsc, lint and build tails; `grep -rn 'role === "device"\|isDevice' ` over the new files (only `dashboardReaders` passes `isDevice` through, no new permission test).
- **Done criteria:** Fury reads the SQL (additive only) and applies it to dev; Fury re-runs the privacy tests and breaks each rule once by hand to see its test fail.

### C2 — the dashboard under a face (server page and the layout save)

- **Status:** DONE (Stark, 2026-12-02). tsc 0, eslint 0 errors, Denver 2992
  pass, UTC 2992 (2982 pass, 10 skipped), build 0. Page 299 lines with the
  layout read moved to `src/lib/dashboardViewRead.ts`; preferences.ts 272.
  Fury read the three login branches (person: own prefs, `readers` as
  before; Tablet Everyone: Everyone row, habits null; Tablet face: own tablet
  row else a read-only copy of the phone layout, lens readers, no notes) and
  confirmed the hours sheet's `viewerId` is `viewer.userId` (habitsToday.ts
  :312), the lens person under a face. Mutation: building the save key from
  the input fails the guard test.
- **Objective:** Under a face the dashboard reads that person's tablet
  layout, loads every tile through `dashboardReaders`, checks things off for
  that person with the Tablet's rights, and Customize saves to that person's
  tablet row; Everyone and phones behave exactly as today.
- **Boundaries:**
  - may touch: `src/lib/dashboardPicks.ts` + `src/lib/dashboardPicks.test.ts`;
    new `src/app/actions/tabletLayout.ts`; `src/app/actions/preferences.ts`
    (remove `saveTabletLayout` and its now-unused imports, header comment);
    `src/lib/dashboardLayoutGuards.test.ts`; `src/app/(app)/(home)/page.tsx`;
    new `src/lib/dashboardViewRead.ts` (server-only, if the page would pass
    300 lines: the layout read and the lens); `src/app/(app)/(home)/HabitsWidgetTile.tsx`;
    `src/components/HabitsTile.tsx`, `src/components/ChoresTile.tsx`,
    `src/components/HabitRingsTile.tsx` (only to thread `logFor` into the
    check, uncheck, skip and unskip calls); `docs/structure/dashboard.md`
    (the lens paragraph); `src/lib/tabletLens.ts` (only if `dashboardReaders`
    needs a field the page lacks; say why).
  - must not touch: `src/lib/goals.ts`, `src/lib/lists/access.ts`,
    `src/lib/habits/access.ts`, `src/lib/tabletRules.ts`, any chrome
    component, `DashboardWidgetList.tsx` and the Customize sheet components
    (C4), any migration or the schema, `package.json`, any database.
- **Detail:**
  - `dashboardPicks.ts`: `type DashboardView = "everyone" | "person"` (a
    phone and a person's tablet view are both "person"; only the tablet's
    Everyone view leaves out kinds with `onTablet: false`). Change in place:
    `layoutForViewer(layout, view)`, `kindsForViewer(view)`,
    `layoutFromStore(stored, view)`, all through one private
    `showsFor(kind, view)`. Add `tabletViewKey(personId: string | null): { viewKey: string; personId: string | null }`
    (null: `{ viewKey: TABLET_EVERYONE_LAYOUT_KEY, personId: null }`; an id:
    `{ viewKey: id, personId: id }`), the only builder of both columns.
    Update every caller (grep), and the tests (Everyone equals the old
    `true`, person equals the old `false`; `tabletViewKey` both ways).
  - `actions/tabletLayout.ts` (`"use server"`): `saveTabletLayout(input, pin?)`
    moved word for word, then: after the PIN step, `const lens = await readTabletLens(user)`;
    `const key = tabletViewKey(lens?.id ?? null)`; layout through
    `layoutForViewer(parse(input), lens ? "person" : "everyone")`; upsert
    `where { viewKey: key.viewKey }`, create `{ ...key, layout }`, update
    `{ layout }`. Never writes `userPreferences`. Guard order unchanged:
    login, `tabletMayCustomizeDashboard`, PIN, then lens, parse, write.
  - `dashboardLayoutGuards.test.ts`: read the new file for
    `saveTabletLayout`, keep every existing assertion (and its negative
    control), add: the write's key comes from `tabletViewKey(` and the lens
    from `readTabletLens(` (not from the input), and `preferences.ts` no
    longer defines `saveTabletLayout`.
  - Page: `const lens = await readTabletLens(user)`; `const readers = dashboardReaders(user, lens)`;
    `const view = isDevice && !lens ? "everyone" : "person"`. Layout text:
    device with lens: the `tabletDashboardLayout` row for `tabletViewKey(lens.id).viewKey`,
    else that person's `userPreferences.dashboardLayout` (read only), else
    null; device without lens: the Everyone row (as today); a person: their
    own preferences (as today). Then `layoutFromStore(text, view)`.
    Loaders: goals `readers.goals`, habits `readers.habits` (non-null for a
    person and for a lens), calendar `readers.calendar`, lists
    `readers.lists` (load when `readers.habits` is non-null or a Lists
    widget is on the layout), setup checklist and week report only when
    `readers.personNotes`. The notes block (nudges, shout-out, planned today,
    plan-the-day) only when `readers.personNotes`. `save`: the device always
    `saveTabletLayout`, a person `saveDashboardLayout`. `addableKinds={kindsForViewer(view)}`,
    `defaultLayout={layoutFromStore(null, view)}`. Pass `logFor={readers.logFor}`
    to the Habits and Chores tiles. Update the page's comments (the
    decision-138 one: Everyone never has Habits or Chores; a face does).
    If the page passes 300 lines, move the layout read into
    `dashboardViewRead.ts` (`loadDashboardLayoutText(user, lens)`).
  - Tiles: `HabitsWidgetTile` takes `logFor: string | null`. When the style
    is Week or Week report and `habitReport` is null (a face: the tablet
    never reads a Report), it renders the plain `HabitsTile` instead of
    nothing, so the widget keeps its tile and is never dropped from a saved
    layout. `habitRowTaps` and the rings tile pass `logFor ?? undefined` as
    `forUserId` to every check, uncheck, skip and unskip; `ChoresTile`
    threads it to `HabitTileRows`. Phones pass null: no change in behaviour.
    The hours sheet already uses `logging.viewerId` (the lens person's id
    under a face): leave it, and confirm it in the report.
  - `docs/structure/dashboard.md`: a "Who's viewing lens" paragraph (where
    the lens is decided, the three privacy rules, the row key helper, that
    the save reads the lens on the server).
- **Verification:** the full Gauntlet; `grep -rn "saveTabletLayout" src`
  (defined only in `actions/tabletLayout.ts`); `grep -rn "layoutForViewer\|kindsForViewer\|layoutFromStore" src`
  (no boolean argument left); `wc -l` of every touched file.
- **Evidence required:** the diff; tsc, lint, both test runs and build tails; the two greps.
- **Done criteria:** Fury reads the page's branch for each of the three
  logins (person, tablet Everyone, tablet face); the guard test fails when
  the write key is built from the input (mutation by hand).

### C3 — faces in the chrome and the screensaver reset

- **Status:** DONE (Stark, 2026-12-02). tsc 0, eslint 0 errors, Denver 2992
  pass, UTC 2992 (2982 pass, 10 skipped), build ok, `appChrome.ts`
  unchanged. `useOptimistic` + transition for the tap, one effect for the
  screensaver reset (one `exhaustive-deps` disable, reason in a comment).
  The badge and the "viewing as" label live in `TabletFaces.tsx`. Not yet
  rendered: Strange's check.
- **Objective:** On the Tablet only: faces in the dashboard header left of
  Customize, a small face on the floating menu button and on the rail's menu
  button, a "Who's viewing" face grid at the top of the side menu (drawer and
  pinned sidebar), all agreeing at once on a tap; the lens clears when the
  screensaver comes on. Every other login renders exactly as today.
- **Boundaries:**
  - may touch: `src/app/(app)/layout.tsx` (load `loadTabletFacesFor(user)`,
    pass it to AppChrome); `src/components/AppChrome.tsx`; new
    `src/components/TabletViewingProvider.tsx` (client context + the
    screensaver reset); new `src/components/TabletFaces.tsx` (the face
    buttons, two looks: `header` and `menu`); `src/components/HamburgerButton.tsx`
    (badge only); `src/components/PinnedNav.tsx` (rail button badge only);
    `src/components/NavList.tsx` (the face grid at the top, non-compact
    only); `src/lib/tabletFaces.ts` + test (words only, if a word is
    missing); `docs/structure/layout.md` (a short "Who's viewing" note);
    `docs/structure/slideshow.md` (the screensaver signal now also clears
    the lens).
  - must not touch: `NavDrawer.tsx` (the context reaches NavList without
    threading), `src/lib/appChrome.ts` (the button's size and
    `HAMBURGER_ROW_HEIGHT` must not change), `ScreensaverHost.tsx`,
    `src/lib/screensaverSignal.ts`, any action file, any lib rule file
    (`tabletLens.ts`, `tabletRules.ts`, the access files), the dashboard page
    and tiles, `package.json`, any database.
- **Detail:**
  - Layout: `const tabletFaces = user ? await loadTabletFacesFor(user) : null`
    (null for every login but the Tablet; a comment says it is display
    data, the lens is re-checked on the server). AppChrome gets
    `tabletFaces?: { faces: HouseholdPerson[]; viewingId: string | null } | null`
    and, when it is non-null and has at least one face, wraps the page in
    `TabletViewingProvider`. With no faces (all unticked) nothing new renders.
  - `TabletViewingProvider` (client): context `{ faces, viewingId, choose(id | null) }`.
    `viewingId` is optimistic: a tap sets it at once, then calls
    `setTabletViewing(id)` and `router.refresh()` inside a transition; on an
    error it goes back to the server's value. The server prop wins after a
    refresh (derive from props plus a pending override, no setState in an
    effect body). Screensaver: `useScreensaverCount()`; when the count moves
    past the value seen at mount (or last handled) and a person is being
    viewed, `choose(null)`. Export `useTabletViewing()` returning the context
    or null (null outside the provider, so every consumer renders nothing
    extra for other logins).
  - `TabletFaces` `look="header"`: a group labelled "Who's viewing" (visible
    label at `md` and up), Everyone first (Lucide `Users` on the sage
    avatar, as the approved mock) then each face (`AvatarBadge` plus first
    name); 48px tall targets, the selected one `aria-pressed="true"` with the
    mock's soft sage fill and sage border; wraps onto its own row below the
    wordmark under `md` rather than overflowing. `look="menu"`: the mock's
    "Who's viewing" heading and a 4-column grid of avatar over name, the
    selected one lit; tapping a face calls `choose` and then `onNavigate`
    (closes the drawer; stays on the same page).
  - AppChrome header (dashboard only): the faces sit between the wordmark
    and the `WORDMARK_HEADER_ACTIONS_ID` slot (which stays the Customize
    slot, at the far right). The header's own button gets no badge (the
    approved mock shows none there).
  - Badge: the floating `HamburgerButton` and the rail's menu button in
    `PinnedNav` show the viewed person's `AvatarBadge` (22px) on the
    bottom-right corner, a 2px ring in `--bg`, `aria-hidden`, and the button's
    `aria-label` adds the name ("Menu, viewing as Emily"). No badge on
    Everyone. The button's own box (h-12 w-12) does not change.
  - NavList (non-compact only): the `menu` faces at the very top, then a
    divider, then the sections, as the mock's frame 2. Compact (rail) shows
    none; the rail's drawer (non-compact) does.
  - Text size: sizes in rem except inside the pinned menu, which already
    resets text size (`data-text-size-reset`).
- **Verification:** the full Gauntlet; `grep -rn "TabletViewingProvider\|useTabletViewing" src`;
  `wc -l` of every touched file; `git diff src/lib/appChrome.ts` empty.
- **Evidence required:** the diff; tails; counts.
- **Done criteria:** Fury and Strange check, as a parent login in the
  preview, that nothing changed for a person; the Tablet's look is checked
  from code plus Strange's render of `TabletFaces` in both looks (the
  preview cannot sign in as the Tablet).

### C4 — the faces setting and the Customize words

- **Status:** DONE (Stark, 2026-12-02). tsc 0, eslint 0 errors, Denver 2998, UTC 2988 + 10 skipped, build 0, prisma valid; page.tsx 296 (the Customize gate reads moved to `loadCustomizeGate` in `dashboardViewRead.ts`). The stale-view check also hides the PIN pads.
- **Objective:** The "Who's viewing" tick list on `/settings/wall-tablet`;
  Customize on the tablet says "this dashboard" and, under a face, names the
  person; Customize cannot save one view's layout into another view's row.
- **Boundaries:**
  - may touch: `src/app/(app)/settings/wall-tablet/page.tsx`; new
    `src/components/TabletFacesSetting.tsx`; new `src/lib/dashboardAudienceWords.ts`
    + new `src/lib/dashboardAudienceWords.test.ts`; `src/lib/tabletFaces.ts`
    + test (words only); `src/components/DashboardWidgetList.tsx`,
    `src/components/DashboardCustomizeSheet.tsx`, `src/components/DashboardAddWidget.tsx`;
    `src/app/(app)/(home)/page.tsx` (props to DashboardWidgetList only; stay
    at or under 300 lines, by moving a block into `src/lib/dashboardViewRead.ts`
    if needed); `src/app/actions/tabletLayout.ts` + `src/lib/dashboardLayoutGuards.test.ts`
    (the view check below); `docs/structure/dashboard.md`.
  - must not touch: `src/lib/dashboardWidgets.ts`, `src/lib/habitVocabulary.ts`,
    `src/lib/goalVocabulary.ts` (compose their words, don't edit them), the
    chrome components, any rule file (`tabletRules.ts`, `tabletLens.ts`, the
    access files), any migration or the schema, `package.json`, any database.
- **Detail:**
  - Faces setting (Bryce, decision 1): a section card titled
    `TABLET_FACES_WORDS.title` ("Who's viewing") with the help line, between
    `TabletCelebrationsSetting` and `WallTabletSettings`, shown to whoever
    the page already admits (parents, admins, the Tablet), no PIN. One row
    per household person (`loadHouseholdPeople()`, household order):
    `AvatarBadge` 32px, name, a checkbox on the right; the whole row is the
    48px tap target; ticked = has a face. Optimistic (`useOptimistic` +
    transition), calls `saveTabletFaces(hiddenIds)`, shows the error line
    on failure and reverts. Match the look of the questions mock frame 1
    (https://claude.ai/artifact/RG8sJGbydUWbr25GU3srdL) and the other cards
    on that page (same card classes as `TabletCelebrationsSetting`).
  - Words (Bryce, decision 2): `dashboardAudienceWords.ts` (pure) exports
    `dashboardWordsFor(audience: { tablet: false } | { tablet: true; personName: string | null })`
    returning `{ customizeTitle, sheetNote, onDashboard, emptyTitle, full, habitsPickerTitle, goalsPickerTitle }`.
    Phone: today's exact words (from `DASHBOARD_WIDGET_WORDS`,
    `HABITS_PICKER_TITLE`, `GOALS_PICKER_TITLE`), `sheetNote` null. Tablet:
    "On this dashboard", "This dashboard is empty.", "This dashboard is full.
    Remove a widget to add another.", "Habits on this dashboard", "Goals on
    this dashboard"; title "Customize dashboard" on Everyone and
    "Customize Emily's dashboard" under a face (first name via
    `firstNameOf`); `sheetNote` null on Everyone and "Only the tablet
    changes. Emily's phone stays the same." under a face. Tests pin every
    string both ways. The page passes the result to `DashboardWidgetList`,
    which hands it down; the sheet shows `sheetNote` as a muted line under
    its title. Decision 3: no "Viewing as" line anywhere on the dashboard.
  - View check (Vision pass-1 note): the page passes the lens id it
    rendered (`lens?.id ?? null`) to `DashboardWidgetList`. On the tablet,
    every save sends it, and `saveTabletLayout` refuses when it differs
    from the server's lens ("The tablet switched to another view. Close
    Customize and try again."), checked after the lens read and before the
    write; the guard test pins it (with a negative control). On the client,
    when `useTabletViewing()?.viewingId` differs from the rendered id, the
    sheet does not render (derived, no effect) so a stale layout is never
    edited. Phones are unchanged (`saveDashboardLayout` untouched).
- **Verification:** the full Gauntlet; `wc -l` of touched files.
- **Evidence required:** per-file diff summary; tails; counts.
- **Done criteria:** Strange renders the faces setting as a parent and checks
  phone Customize words are unchanged; Vision re-checks the save guard.

### F1 — gate fixes, pass 1

- **Status:** DONE (Stark, 2026-12-02). tsc 0, eslint 0 errors, Denver 2992, UTC 2982 + 10 skipped, build 0; page.tsx 300. Fury read the notes block: phones unchanged (planned card when `personNotes`), a face shows only Planned today with `logFor`.
- **Objective:** Under a face the Planned today card shows, its taps logging
  for the person with the Tablet's rights; the duplicate first-name helper
  goes.
- **Boundaries:**
  - may touch: `src/components/PlannedTodayCard.tsx`, `src/app/(app)/(home)/page.tsx`,
    `src/components/TabletFaces.tsx`, `src/lib/tabletLens.ts` + `src/lib/tabletLens.test.ts`
    (only if a field is renamed or added), `docs/structure/dashboard.md`.
  - must not touch: everything else.
- **Detail:** `PlannedTodayCard` takes optional `logFor?: string | null` and
  passes `logFor ?? undefined` as `habitRowTaps`' fifth argument. The page
  renders it when `readers.personNotes` OR `readers.logFor` is set (under a
  face: with `logFor`); nudges, the shout-out and `PlanDayCard` stay
  `personNotes` only. Update the page's comments and the dashboard.md lens
  paragraph (planned rows show under a face; the cards that act as the
  person do not). `TabletFaces.tsx` imports `firstNameOf` from
  `src/lib/choreChart.ts` (confirm that file is safe to import in a client
  component: no `server-only`, no db) and drops its own copy; if it is not
  safe, leave it and say so.
- **Verification:** the full Gauntlet; `wc -l` of touched files (page.tsx stays at or under 300).

### F2 — gate fixes, pass 2

- **Status:** DONE (Stark, 2026-12-03). tsc 0, eslint 0 errors, Denver 2999, UTC 2989 + 10 skipped, build 0; the three greps clean. Fury read the diff.
- **Objective:** Clear the five gate blockers (Vision 1, Captain 2, Strange 2)
  and the batched notes, with no change to what a phone shows.
- **Boundaries:**
  - may touch: `src/lib/tabletFaces.ts` + `src/lib/tabletFaces.test.ts`,
    `src/app/(app)/settings/wall-tablet/page.tsx`,
    `src/components/TabletFacesSetting.tsx`, `src/components/TabletFaces.tsx`,
    `src/components/TabletViewingProvider.tsx`,
    `src/components/DashboardWidgetList.tsx`, `src/app/actions/tabletLayout.ts`,
    the `save` prop type wherever it is declared for the tablet path,
    `src/lib/habits/access.test.ts`, `src/lib/tabletLens.test.ts`,
    new `src/lib/personNames.ts`, `src/lib/choreChart.ts`,
    `src/lib/dashboardAudienceWords.ts`, `src/lib/habitsReport.ts`,
    `src/app/(app)/habits/manage/page.tsx`, `docs/structure/habits.md`
    (only the `firstNameOf` sentences), `docs/structure/dashboard.md` (only
    the lines naming `firstNameOf`'s home or `hiddenAmong`).
  - must not touch: everything else, `STRUCTURE.md`, the mission file,
    `prisma/`, `package.json`.
- **Detail:**
  1. *Vision BLOCKER.* Add pure `hiddenAmong(people, hiddenIds)` to
     `tabletFaces.ts`: the stored hidden ids that are still household people,
     in stored order. Test: stored `["grandpa","emily"]` with people `[emily]`
     gives `["emily"]`, and that result passes `cleanHiddenFaceIds`. The
     wall-tablet page passes `hiddenIds={hiddenAmong(people, faces.hiddenFaceIds)}`.
     The server's strict refusal stays.
  2. *Captain BLOCKER 1.* `TabletFacesSetting` uses
     `const { run, error } = useOptimisticRun<string[]>(setOptimisticHidden)`
     and `toggle` calls `run(next, () => saveTabletFaces(next))`. No
     hand-written transition, try/catch or error state left.
  3. *Captain BLOCKER 2.* Move the "lens: a private habit shows for its
     participant..." test from `habits/access.test.ts` into
     `tabletLens.test.ts` (importing `canSeeHabit` from `./habits/access`,
     types from `./habits/types`). Drop the `../tabletLens` import from the
     habits test. The `canLogFor` lens test stays where it is.
  4. *Strange BLOCKER 1.* `TabletFacesSetting`: the unticked box is
     `border-accent bg-surface` (as Bryce's approved mock draws it) and the
     name span gets `text-muted` when unticked.
  5. *Strange BLOCKER 2.* `TabletFaces` menu look: the selected cell adds
     `ring-2 ring-inset ring-accent`.
  6. *Notes.* (a) `TABLET_FACES_WORDS.viewingAs(name)` returns
     `", viewing as " + name`; `useViewingAsLabel` uses it. (b) `firstNameOf`
     moves to new `src/lib/personNames.ts` (no imports); `choreChart.ts`
     imports it from there and does not re-export it; the four other callers
     import from `personNames`; habits.md's two `firstNameOf` mentions and
     the habitsReport import list follow. (c) `choose` in
     `TabletViewingProvider` awaits through `settleAction(() =>
     setTabletViewing(personId), () => {}, ...)` and refreshes in both cases,
     so a thrown network failure never reaches the error page and a refused
     tap snaps back. No new words on screen. (d) `saveTabletLayout`'s view
     refusal also returns `staleView: true`; `DashboardWidgetList` calls
     `router.refresh()` when it sees it, so the page follows the lens.
- **Verification:** the full Gauntlet (tsc, eslint, `npm test`, the direct
  UTC command, `npm run build`); `grep -rn "useTransition" src/components/TabletFacesSetting.tsx`
  is empty; `grep -rn "tabletLens" src/lib/habits/` is empty; `grep -rn
  "firstNameOf" src` shows one definition, in `personNames.ts`; `wc -l` of
  touched files.
- **Evidence required:** per-item diff summary; test counts both zones; the
  three greps.
- **Done criteria:** Vision, Captain and Strange re-gate it.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 (C1-C3) | Vision | BLOCKED | 1 | Gauntlet re-run green (tsc 0, eslint 0 errors, Denver 2992, UTC 2982 + 10 skipped, build 0, prisma valid; migration equals an offline schema diff). Boundaries clean. Privacy trace: no private habit, goal or list reaches the tablet through a face (goals via `canSee` in `toParts`/`habitsOf`, habits via `visibleInOrderOf`, lists via `visibleListsWhere`, Customize pickers from the same data). Writes unchanged. BLOCKER: a habit planned for today leaves the Habits tile (decision 145) and the Planned today card was hidden under a face, so it showed nowhere (contract fault; F1). Notes: Customize sheet open while the lens changes could save one view's layout to the other row (C4: close the sheet on a lens change); screensaver reset needs live JS (cookie backstop); phone-layout copy sends raw pick ids (ids only); Week style without a report now shows the list (phones too, an improvement); `firstName` duplicates `firstNameOf` (F1); two reads per Tablet navigation (performance only); rebase before push. |
| 2 (F1, C4) | Vision | BLOCKED | 1 | Gauntlet re-run green (tsc 0, eslint 0 errors, Denver 2998, UTC 2988 + 10 skipped, build 0, prisma valid). Pass 1 BLOCKER fixed (planned today shows under a face through the filtered rows; phones unchanged). Boundaries clean. View-check guard order right; its test fails on three hand mutations (moved, removed, return replaced). `saveTabletFaces` gate right. No privacy leak, no new inline device permission test. BLOCKER: the wall-tablet page passes the raw stored hidden ids; once a hidden person is deactivated, `cleanHiddenFaceIds` refuses every later save and nobody can clear the id (fix F2: `hiddenAmong` in tabletFaces.ts, page passes the filtered list). Notes: a server-side lens change without a refresh makes "Close Customize and try again" repeat (F2: refresh on that refusal); a stale view hides the sheet but leaves it open, so it returns on the new view (correct). |
| 1 (whole branch) | Captain | BLOCKED | 4 | Tablet rules one home PASS (no new inline device permission test); TabletSettings one reader and one writer PASS; `tabletViewKey` sole builder PASS; `firstNameOf` single copy PASS; placement, server-only split, test glob and additive migration PASS; page.tsx 296. BLOCKERS: (1) `TabletFacesSetting.tsx` hand-writes the optimistic tap wrapper (use `useOptimisticRun`, F2); (2) `habits/access.test.ts` imports `tabletLens` against habits.md's import list (move that test to `tabletLens.test.ts`, F2); (3) `docs/structure/dashboard.md` tablet-layouts text contradicts the code (writer file, `view` params, faces writer, habits under a face; Fury); (4) STRUCTURE.md has no headline or pointer for the mission 114 companion entries, and the trend record needs a line (Fury). Notes: goals.ts 358 and goals.test.ts 373 past the soft cap (split the test on next touch); ", viewing as " typed in TabletFaces.tsx (F2: into TABLET_FACES_WORDS); `firstNameOf` from choreChart pulls the chore graph into the chrome bundle (F2: move to `personNames.ts`); `choose` has no catch (F2: `settleAction`); TabletCelebrationsSetting has the same hand shape (left for its next touch); two places derive the view (left); two reads per tablet navigation (performance, left); habits lens privacy rests on canSeeHabit's grandfathered device test (doc sentence, Fury). |
| 1 (whole branch) | Strange | BLOCKED | 2 | Rendered the faces setting as a parent on the dev branch (no saves; all five still ticked after) and the tablet parts as injected markup of the real components with the app CSS (the preview cannot sign in as the Tablet). BLOCKERS: (1) the unticked box in the faces setting is `border-line`, 1.40:1 light and 1.31:1 dark, so an unticked person barely shows (F2: `border-accent`, name muted, as the approved mock); (2) the selected cell in the menu face grid is only `bg-accent-soft` (1.24:1), so in dark the always-sage Everyone disc reads as the choice (F2: `ring-2 ring-inset ring-accent`). Notes: header faces fit at 1180 with 8px to spare, wrap to two rows at 820 upright (check at the real Text size); a failed face tap snaps back with no words (F2 makes it safe; words are a Bryce follow-up); radio semantics would be truer than `aria-pressed` (left); menu badge keeps the button 48x48; EveryoneBadge px size copies AvatarBadge (move both to rem later); phone Customize words unchanged; tablet Customize words under a face match mock frame 2; header pill contrast passes; faces twice in sidebar mode agree. |
| 3 (F2) | Vision | PASS | 0 | Gauntlet re-run green (tsc 0, eslint 0 errors, Denver 2999, UTC 2989 + 10 skipped, build 0, prisma valid). Pass 2 BLOCKER fixed: the page passes `hiddenAmong(...)` from the same people list the save checks; the test refuses the raw list, and a scratch mutation (no filter) fails it. `choose` cannot reach the error page and still snaps back. `staleView` keeps the guard order; phones untouched. Moved habits lens test fails under a role mutation. `firstNameOf` move inert. Notes: the two mission-file status lines in F2's commit are Fury's (committed with F2 by Fury, not Stark); the faces setting shows SAVE_FAILED on a network drop (clearer); after a stale-view refresh the line still says "Close Customize and try again" (wording, Bryce follow-up); failed face tap has no words (Bryce follow-up). |
| 2 (F2) | Captain | BLOCKED | 2 | All four pass 1 BLOCKERS fixed; every name the new docs claim resolves in the code; F2 notes landed (`personNames.ts` sole `firstNameOf`, `viewingAs`, `settleAction` in `choose`, `staleView`, `hiddenAmong` with control). BLOCKERS (wording only, fixed by Fury in the next commit): (1) habits.md's choreChart import list lacked `personNames.ts`; (2) STRUCTURE.md said `run` is `settleAction`'s only caller (amended to name `choose` as the one other caller; useOptimisticRun.ts comment matched). Notes: `TabletFacesSetting` added to the useOptimisticRun list (done); tabletFaces.ts header said two rules (now three, done); moved test's `emily` shadows the file's top-level name (left); goals.ts/goals.test.ts soft cap, TabletCelebrationsSetting hand shape, two reads per navigation (left). |
| 2 (F2) | Strange | PASS | 0 | Both pass 1 BLOCKERS fixed in the rendered app, light and dark (dev branch, parent session, no saves; all five still ticked after). Unticked box border 5.75:1 light, 8.39:1 dark; unticked name muted 5.38:1 / 6.12:1. Selected menu cell ring 5.75:1 / 8.39:1 against the drawer; only the chosen face is outlined, so Everyone's disc no longer reads as the choice. No new words. Notes: the faces setting's network-down line is now the app-wide SAVE_FAILED (truer, tell Bryce); the active page row has no ring while the selected face does (different meanings, fine); radio semantics, header wrap at 820 upright, failed-tap words still follow-ups. |
| 3 (wording) | Captain | PASS | 0 | Both pass 2 BLOCKERS fixed and true against the code: choreChart's real imports match the amended list; `settleAction`'s only callers are `run`, `choose` and its test, as STRUCTURE.md now says; `TabletFacesSetting` in the wrapper list; tabletFaces.ts names three rules. tsc 0. Open notes unchanged (goals soft cap, TabletCelebrationsSetting hand shape, two reads per navigation, shadowed `emily` in a test). |

## Delivery

- **PR:** https://github.com/brycemarsh6/family-hub/pull/197, merged
  2026-12-03 23:00 UTC by auto-merge after the Gauntlet went green. Merge
  commit `f0b6320d`. Branch commits: `1467ed70` (C1), `153c8789` (C2),
  `89e51530` (C3), `a3878722` (F1), `e92d2ec3` (C4), `aa182e63` (gate
  records, F2 contract, structure docs, Bryce's tablet check), `62cecc70`
  (F2), `55e645ff` (Captain pass 2 wording), `e6c0308f` (gates pass).
- **Production:** Vercel deployment `dpl_6xtYcDFbwjoyMnUspekxGT5BMYH5` for
  `f0b6320d` is READY on the production domain. Its build log shows
  "Applying migration `20261202120000_tablet_faces`" against the production
  database.
- **Shipped check:** `git log origin/main..HEAD` on the build branch was empty
  after the merge.
- **Gates:** Vision PASS (pass 3, after BLOCKERS fixed in F1 and F2), Strange
  PASS (pass 2, after two BLOCKERS fixed in F2), Captain PASS (pass 3, after
  four BLOCKERS fixed in F2 and Fury's doc commits, then two wording lines).
- **Bryce's tablet test:** at the top of `.avengers/status.md`, "Who's viewing
  faces (Who's viewing build 4, mission 114)". Not run by an agent: the
  Tablet login's password is real.
- **Approved for a separate small follow-up build** (Bryce, relayed by the
  planning chat on 2026-12-03, quoted: "Yes, as suggested"; not built here,
  the planning chat starts it as its own session):
  1. A failed face tap shows "Couldn't switch to Emily. Try again." (today it
     snaps back with no words; `choose` in `TabletViewingProvider.tsx`).
  2. Customize after a stale-view refresh says "Couldn't save that. Try
     again." instead of "Close Customize and try again"
     (`src/app/actions/tabletLayout.ts` view refusal).
  3. The faces setting with no internet keeps the app-wide "Couldn't save
     that. Check your connection and try again." (`SAVE_FAILED`). No change.
- **Left on purpose (for a later touch):**
  - Face buttons are `aria-pressed` toggles; `role="radiogroup"` with radios
    would describe the pick-one choice more truly (Strange).
  - Header faces wrap to two rows at 820 upright, and could at a larger Text
    size; check on the real tablet (Strange).
  - `EveryoneBadge` and `AvatarBadge` size in px; move both to rem together.
  - `goals.ts` (358) and `goals.test.ts` (373) are past the 350 soft cap:
    split the test on its next touch (Captain).
  - `TabletCelebrationsSetting` still hand-writes the optimistic tap wrapper
    (Captain).
  - Two database reads per Tablet navigation (lens and faces; performance
    only).
  - The moved lens test in `tabletLens.test.ts` declares a local `emily`
    that shadows the file's top-level one (Captain).
  - GroceryRow, AddToGroceriesSheet and TaskCard use the same faint unticked
    box Strange blocked here (not this mission's files).

## Log

- 2026-12-02: branch at origin/main 842432cc. Banner's brief in. Questions
  mock published and sent to the planning chat. C1 written.
- 2026-12-02: rebased onto 567342f4. C1 to C4 and F1 built. Vision pass 1
  BLOCKED (planned today, F1); Bryce approved the three C4 questions through
  the planning chat.
- 2026-12-03: Vision pass 2, Captain pass 1 and Strange pass 1 BLOCKED (5
  blockers); Fury fixed Captain's two doc blockers, F2 fixed the rest.
  Vision pass 3 PASS, Strange pass 2 PASS, Captain pass 2 BLOCKED on two
  wording lines (Fury fixed), Captain pass 3 PASS. Pushed, PR opened with
  auto-merge.
- 2026-12-03: PR 197 merged (`f0b6320d`); production READY with the migration
  applied; Delivery written on `claude/mission-114-delivery`.
