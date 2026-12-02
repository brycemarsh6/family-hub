# Mission 112: Customize on the tablet (Who's viewing, Build 2)

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR 192, merged 2026-12-02)
**Started:** 2026-12-01 · **Updated:** 2026-12-02
**Plan:** `.avengers/plans/tablet-whos-viewing-v1.md`, "Build 2: Customize on the tablet"
**Branch:** `claude/tablet-customize-ce1268`, at `origin/main` c8783f23 (PR 191)
**Replaces:** mission 39's contract C5 (`.avengers/missions/mission-39-tablet-login.md`)

## Brief

- **Goal:** The wall tablet (the `device` login) gets the Customize button on
  its dashboard. Its layout is saved in a new database table, one row for
  "Everyone" now and one per person later (Build 4). Phone layouts are never
  written from the tablet.
- **Done means:** signed in as the Tablet, the dashboard shows Customize;
  rearranging, resizing, adding or removing a tile saves and survives a
  reload and a different browser; Customize never offers Habits or Chores on
  the Tablet; every person's phone layout is unchanged (a person login still
  saves to `UserPreferences.dashboardLayout`, and `saveDashboardLayout` still
  refuses the device). Unit tests prove both refusals and the tablet layout's
  read and fallback. Gauntlet green, PR merged, production deploy READY with
  the migration applied.
- **Out of scope:** the parent PIN switch (Build 3); faces and per-person
  tablet layouts (Build 4; the table is shaped for them, nothing reads or
  writes a person row yet); per-viewer filters (Build 5); any change to a
  person's own dashboard.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev runs on the Neon `dev` branch only (`ep-hidden-pine-a6ajzk11-pooler`,
  checked 2026-12-01 in the worktree's `.env`, copied from the main checkout).
  A `DATABASE_URL` on any other host: stop.
- Never `npm run db:seed`, `db:reset`, `prisma migrate dev`, `migrate reset`,
  `db push`. Builders never touch a database. Fury reads the migration SQL and
  applies it to the dev branch with `npx prisma migrate deploy` after checking
  the host. Migration additive only.
- The dev branch holds real family data, including password hashes: private.
- **Never type the Tablet's password and never create a test device user**
  (no clean script for `User`). The device path is proven by unit tests; the
  browser check runs as a parent login already signed in to the preview.
- Stage by explicit path, never `git add -A` / `git add .`; `git show --stat HEAD` after each commit.
- `npm test` pins Denver; UTC is proven only by the direct command below.
- A new permission check that tests `role === "device"` or `isDevice` inline
  outside `src/lib/tabletRules.ts` is a STRUCTURE.md BLOCKER (mission 39).

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`
- CI: the Gauntlet check on the PR (it also builds an empty Postgres from every migration)

## Assembled

- Stark + Vision (always).
- Strange: the Tablet's dashboard gains a Customize button and its Add list
  changes; a parent's Customize must look and work exactly as before.
- Captain: a new table, a new action, a new test file and a shared
  component's props change across three components.
- Banner: out. Fury read the code inline (below).

## What exists today (Fury, 2026-12-01)

- `src/app/actions/preferences.ts:32-55` `saveDashboardLayout`: refuses
  `user.isDevice` (line 37, grandfathered device test), parses through
  `parseDashboardLayout`, upserts `UserPreferences.dashboardLayout`.
- `src/app/(app)/(home)/page.tsx:76-85`: reads the stored layout only for a
  non-device; the Tablet gets `DEFAULT_DASHBOARD_LAYOUT` through
  `layoutForViewer(layout, isDevice)`; line 278 `canCustomize={!isDevice}`.
  Habits data is null for the device, so Habits and Chores tiles never render
  there; `renderable` drops widgets with no tile.
- `src/lib/dashboardPicks.ts:27` `layoutForViewer` drops kinds whose registry
  `onTablet` is false (`habits`, `chores`, `src/lib/dashboardWidgets.ts:68,71`).
- `src/components/DashboardWidgetList.tsx`: imports `saveDashboardLayout`
  (line 10) and calls it in `change` (line 89); Reset saves
  `DEFAULT_DASHBOARD_LAYOUT` (line 145), which holds Habits and Chores.
- `src/components/DashboardCustomizeSheet.tsx` hands `DashboardAddWidget`
  no kind list; `src/components/DashboardAddWidget.tsx:89` lists every kind
  in `DASHBOARD_WIDGET_KINDS`.
- `src/lib/tabletRules.ts`: one pure `tabletMay...(role)` check per rule
  (STRUCTURE.md "Tablet rules have one home").
- "Decision 138" (tablet: default layout, no Habits/Chores, no Customize) is
  named in `docs/structure/dashboard.md:85`, `src/lib/dashboardPicks.ts:5,26`,
  `src/lib/dashboardWidgets.ts:54` and `(home)/page.tsx:75`. DESIGN.md and
  STRUCTURE.md do not name it by number. Its "no Habits/Chores on the tablet"
  half stays (the Tablet has no habits of its own); only "no Customize" retires.

## Design (Fury's, structure)

- **Table** `TabletDashboardLayout` (new, additive):
  - `viewKey String @id`: `"everyone"` for the Everyone view. Build 4 uses
    the person's user id as the key for their row. The `@id` is what makes
    "one Everyone row" true (a nullable unique column would allow many nulls
    in Postgres).
  - `personId String? @unique` with `person User? @relation(..., onDelete: Cascade)`:
    null for Everyone; Build 4 sets it to the same id as `viewKey`, so a
    person's tablet row goes when the person does.
  - `layout String`: the serialized layout (`serializeDashboardLayout`), read
    only through `parseDashboardLayout`.
  - `updatedAt DateTime @updatedAt`.
  - `User` gets the back relation `tabletDashboardLayout TabletDashboardLayout?`
    (Prisma only, no SQL on `User`).
  - Shared by every device login (one household tablet layout, not per device).
- **Rights:** new `tabletMayCustomizeDashboard(role)` in `tabletRules.ts`
  (true only for `device`). `saveTabletLayout` opens with the DAL guard and
  then this check, before any read or write. `saveDashboardLayout` is not
  edited: its device refusal stays exactly as it is.
- **Pure read rule** in `dashboardPicks.ts`:
  `TABLET_EVERYONE_LAYOUT_KEY = "everyone"` and
  `layoutFromStore(stored: string | null | undefined, isDevice: boolean)`:
  parse when stored, else the default, then `layoutForViewer`. The page uses
  it for both kinds of login, each from its own table.
  `kindsForViewer(isDevice)`: `DASHBOARD_WIDGET_KINDS`, minus `onTablet: false`
  kinds for the device. The Add list and the Reset layout come from these.
- **Save on the tablet:** parse, then `layoutForViewer(..., true)` (a Habits or
  Chores widget sent by a crafted POST is dropped, never stored), then upsert
  the Everyone row.
- **Component:** `DashboardWidgetList` loses `canCustomize` (everyone can
  customize now) and gains `save` (the Server Action), `addableKinds` and
  `defaultLayout` props. The page chooses `saveTabletLayout` for the device and
  `saveDashboardLayout` otherwise; the server re-checks either way.

## Contracts

### C1 - The table, the rule, the action and their tests
- **Status:** DONE (Stark, 2026-12-01). Denver 2933 to 2948 pass, UTC 2948
  (2938 pass, 10 skipped), tsc 0, eslint 0 errors (1 old warning in
  `WeeklyPlanSession.tsx`), build 0, `prisma validate` ok. Fury read the SQL:
  CREATE TABLE, one unique index on `personId`, one foreign key to `User`
  (cascade); nothing touches an existing table. Applied to the dev branch
  (`ep-hidden-pine`, host re-checked) with `npx prisma migrate deploy`.
- **Objective:** Add the `TabletDashboardLayout` table and migration, the
  `tabletMayCustomizeDashboard` rule, the pure read helpers and the
  `saveTabletLayout` Server Action, each with tests.
- **Boundaries:**
  - may touch: `prisma/schema.prisma` (the new model after `UserPreferences`, and one back-relation line on `User`); new `prisma/migrations/20261201200000_tablet_dashboard_layout/migration.sql`; `src/lib/tabletRules.ts` (append one rule); `src/lib/tabletRules.test.ts` (append its tests); `src/lib/dashboardPicks.ts` (add `TABLET_EVERYONE_LAYOUT_KEY`, `layoutFromStore`, `kindsForViewer`; update the decision-138 comments to say Habits and Chores stay off the tablet); `src/lib/dashboardPicks.test.ts` (append); `src/app/actions/preferences.ts` (add `saveTabletLayout` after `saveDashboardLayout`, and update the file's header comment; do not change `saveDashboardLayout`'s body); new `src/lib/dashboardLayoutGuards.test.ts`
  - must not touch: any component, any page, `src/lib/dashboardLayout.ts`, `src/lib/dashboardWidgets.ts`, `src/lib/dal.ts`, `package.json`, any other migration, any database (no `prisma migrate dev`, `deploy`, `reset`, `db push`, seed). Write the SQL by hand or with `npx prisma migrate diff --from-schema-datamodel <temp copy of git show HEAD:prisma/schema.prisma> --to-schema-datamodel prisma/schema.prisma --script` (no database needed).
- **Detail:**
  - `saveTabletLayout(input: unknown): Promise<PreferencesResult>`:
    `getVerifiedUser()`; no user gives "Not signed in."; then
    `if (!tabletMayCustomizeDashboard(user.role)) return { error: "Only the wall tablet can change its dashboard." }`;
    then `serializeDashboardLayout(layoutForViewer(parseDashboardLayout(input), true))`;
    upsert `where { viewKey: TABLET_EVERYONE_LAYOUT_KEY }`, create
    `{ viewKey, layout }`, update `{ layout }`; catch logs
    `"saveTabletLayout failed"` and returns "Couldn't save the tablet's dashboard. Try again.";
    `revalidatePath("/")`; `{}`.
  - `layoutFromStore`: `layoutForViewer(stored ? parseDashboardLayout(stored) : DEFAULT_DASHBOARD_LAYOUT, isDevice)`.
  - `src/lib/dashboardLayoutGuards.test.ts` reads `src/app/actions/preferences.ts`
    as text, cuts out each function body (from `export async function NAME` to the
    next `export async function` or end of file), strips `//` and `/* */`
    comments, and asserts: in `saveDashboardLayout` the text
    `if (user.isDevice)` followed by a `return { error` comes before the first
    `db.`; in `saveTabletLayout` the text `if (!tabletMayCustomizeDashboard(user.role))`
    comes before the first `db.`, and the body writes only
    `db.tabletDashboardLayout` (never `db.userPreferences`); and
    `saveDashboardLayout` never mentions `tabletDashboardLayout`. Each assert
    has a negative control in the same file: the cutter applied to a small
    inline string with the guard after the write, or only in a comment, fails.
  - `tabletRules.test.ts`: `tabletMayCustomizeDashboard` is true for `device`
    and false for every other entry of `ROLES`.
  - `dashboardPicks.test.ts`: `layoutFromStore(null, true)` and `(undefined, true)`
    equal the default minus Habits and Chores; `(null, false)` equals the
    default; a stored layout with Habits, Chores and Calendar keeps only
    Calendar for the device and all three for a person; a garbage string
    falls back the way `parseDashboardLayout` repairs it (assert equal to
    `layoutForViewer(parseDashboardLayout(garbage), true)`, and that it has no
    Habits or Chores); `kindsForViewer(true)` has no `habits`/`chores` and keeps
    the registry order; `kindsForViewer(false)` equals `DASHBOARD_WIDGET_KINDS`;
    `TABLET_EVERYONE_LAYOUT_KEY === "everyone"`.
  - Migration SQL: `CREATE TABLE "TabletDashboardLayout"`, its primary key,
    the unique index on `personId`, the foreign key to `User` with
    `ON DELETE CASCADE ON UPDATE CASCADE`. Nothing else: no ALTER or DROP of an
    existing table.
- **Preflight (2026-12-01):** two hard failures, both accepted: (1) the
  `npx prisma migrate diff ...` command was read as a file path; (2)
  `prisma/schema.prisma` is over the 650 code cap, as the one schema file
  always is (every migration mission meets it). No model registry needs the
  new table: `grep` finds no list of all models outside generated code.
- **Verification:** the full Gauntlet; `npx prisma validate`; `wc -l` of every touched file.
- **Evidence required:** the diff; the full migration SQL; test counts before and after in both zones; tsc, lint and build tails.
- **Done criteria:** Fury reads the SQL (additive only); Fury re-runs the new tests; the action's guard order is as written.

### C2 - The dashboard page and the Customize components
- **Status:** DONE (Stark, 2026-12-01). tsc 0, eslint 0 errors, Denver 2948
  pass, UTC 2948 (2938 pass, 10 skipped), build 0. `canCustomize` gone;
  `saveDashboardLayout` named only in preferences.ts, page.tsx, the guard
  test and a `tabletRules.ts` comment.
- **Objective:** The Tablet reads its Everyone row and gets Customize, with an
  Add list and Reset that never include Habits or Chores; the save action is
  a prop.
- **Boundaries:**
  - may touch: `src/app/(app)/(home)/page.tsx`, `src/components/DashboardWidgetList.tsx`, `src/components/DashboardCustomizeSheet.tsx` (thread `addableKinds` to the Add view only), `src/components/DashboardAddWidget.tsx` (list the kinds it is given instead of `DASHBOARD_WIDGET_KINDS`)
  - must not touch: everything C1 touched, `src/lib/dashboardLayout.ts`, `src/lib/dashboardWidgets.ts`, `src/app/(app)/(home)/loading.tsx`, any other component, `package.json`, any database.
- **Detail:**
  - page: for the device read `db.tabletDashboardLayout.findUnique({ where: { viewKey: TABLET_EVERYONE_LAYOUT_KEY }, select: { layout: true } })`; for a person, the existing `UserPreferences` read unchanged; `layout = layoutFromStore(stored?.…, isDevice)`. Pass `save={isDevice ? saveTabletLayout : saveDashboardLayout}`, `addableKinds={kindsForViewer(isDevice)}`, `defaultLayout={layoutFromStore(null, isDevice)}`; drop `canCustomize`. Update the page's doc comment and the decision-138 comment and the `renderable` comment (the Tablet can customize now; its Habits/Chores are never in its layout, so nothing is dropped from a layout it saves). No other change to loads.
  - `DashboardWidgetList`: remove the `saveDashboardLayout` import and `canCustomize`; new props `save: (layout: DashboardLayout) => Promise<{ error?: string }>`, `addableKinds: readonly DashboardWidgetKind[]`, `defaultLayout: DashboardLayout`; `change` calls `save(next)`; Reset is `change(defaultLayout)`; the button and sheet render whenever the header slot exists (as for a person today). Update the doc comment (the `pickable` prop line too: empty Habits for the Tablet, which has no habits).
  - `DashboardCustomizeSheet`: new prop `addableKinds`, handed to `DashboardAddWidget` as `kinds`.
  - `DashboardAddWidget`: new prop `kinds: readonly DashboardWidgetKind[]`, mapped instead of `DASHBOARD_WIDGET_KINDS` (drop that import if unused).
- **Verification:** the full Gauntlet; `grep -rn "canCustomize\|saveDashboardLayout" src` (only preferences.ts, page.tsx and the guard test); `wc -l` of every touched file.
- **Evidence required:** the diff; tsc, lint, both test runs and build tails.
- **Done criteria:** Fury's browser check as a parent (Customize unchanged, a change saves and survives reload); the device path covered by C1's tests plus a read of the page's branch.

## Fury's browser check (2026-12-01, dev branch, 1180x820)

Preview from `.claude/launch.json`, the pane already signed in as a person
login (Fury typed no password). Dashboard shows Customize at the header's
right end. Add a widget lists all nine kinds, Habits and Chores included.
Added a Small Grocery (row "Grocery 2"), full reload (window marker gone):
still there. Removed it, reload: gone, layout back as it was. Console: only
the old pg SSL-mode warning. **Not driven: the Tablet login** (real
password, no test device user). Its path is the page's `isDevice` branch
plus C1's tests; Bryce's tablet test is in `.avengers/status.md`.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | PASS | none | Re-ran the Gauntlet (tsc 0, eslint 0 errors, Denver 2948 pass, UTC 2948 with 2938 pass + 10 skipped, build 0, prisma validate ok); boundaries clean; SQL from a schema-to-schema diff identical to the migration; mutation-tested the guard test 4 ways, each caught. Notes: dashboard.md said `kindsForViewer` runs through `layoutForViewer` (fixed: both use `onTablet`); `saveDashboardLayout`'s refusal words "A shared device can't customize the dashboard." are now untrue (crafted POST only; frozen by C1, later tidy-up); tablet Lists "Shows" offers only To-do until the page refreshes after adding a Lists widget (self-healing); Build 4 must set `viewKey` and `personId` from one value; DESIGN.md sentence lacked a full stop (fixed). |
| 1 | Strange | PASS | none | Person Customize unchanged at 1180x820 and 375x812, light and dark, and at 150% root text; tablet path judged from code. Notes: DESIGN.md "never a phone's" should be "never a person's", Reset is an action not a list (both fixed); "your dashboard" words on a shared screen are a Build 4 question; until Build 3's PIN anyone at the wall can rearrange; the Lists "Shows" edge case. |
| 1 | Captain | PASS | none | Placement, imports, one source of truth, Tablet-rules home all hold. Notes: the "tablet appears only in..." naming clause, read literally, would catch `TabletDashboardLayout`/`saveTabletLayout` (precedent `saveTabletStartPage`, `saveTabletCelebrations`); proposed amendment left for Bryce. Build 4: one helper builds both `viewKey` and `personId`, ignore a deactivated person's row, make `layoutForViewer`/`kindsForViewer`/`saveTabletLayout` view-aware in place. Guard test's regex comment stripper is fine for one caller. preferences.ts header comment stale (fixed). STRUCTURE.md pointer and the companion's size line (added). |

## Delivery

Written by the planning chat on 2026-12-02: the build chat merged and checked
production but left this heading empty.

- **PR:** https://github.com/brycemarsh6/family-hub/pull/192, merged
  2026-12-02 00:31 UTC by auto-merge after the Gauntlet went green. Merge
  commit `6cf30640`. Branch commits: `65263728` (C1), `063d1f4a` (C2),
  `1762affa` (records), `4093a1f9` (C2 done, browser check), `62b098d1`
  (gate notes folded in).
- **Production:** Vercel deployment `dpl_F8X4yaSkV6v7heLmPSAirofsmi31` for
  `6cf30640` succeeded. Its build log shows "Applying migration
  `20261201200000_tablet_dashboard_layout`" against the production database.
- **Shipped check:** every branch commit above is on `origin/main`.
- **Gates:** Vision, Strange and Captain all PASS on pass 1 (Gate log above).
- **Bryce's tablet test:** in `.avengers/status.md`, "Customize on the tablet
  (Who's viewing build 2, mission 112)". Not run by an agent: the Tablet
  login's password is real.
- **Left on purpose:**
  - `saveDashboardLayout`'s refusal words "A shared device can't customize
    the dashboard." are now untrue (crafted POST only).
  - The words "your dashboard" on a shared screen: a Build 4 question.
  - The tablet Lists "Shows" option offers only To-do until the page
    refreshes after a Lists widget is added (self-healing).
  - The STRUCTURE.md naming clause Captain flagged: loosened by Bryce
    (PR 193).
