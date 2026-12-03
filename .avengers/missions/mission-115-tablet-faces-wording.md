# Mission 115: Who's viewing wording follow-up (after Build 4)

**Project:** family-hub (Marshee)
**Status:** GATING (C1 built)
**Started:** 2026-12-03 · **Updated:** 2026-12-03
**Plan:** `.avengers/plans/tablet-whos-viewing-v1.md` (a follow-up to Build 4, not a build of its own)
**Follows:** `.avengers/missions/mission-114-tablet-faces.md` (its gate log notes: "failed face tap has no words", "after a stale-view refresh the line still says Close Customize and try again", "the faces setting shows SAVE_FAILED")
**Branch:** `claude/tablet-faces-wording-2f9168`, from `origin/main` f0b6320d

## Brief

- **Goal:** three wording changes Bryce approved ("Yes, as suggested",
  2026-12-03, relayed by the planning chat):
  1. A face tap that fails (refused, or the Wi-Fi drops) shows a short warn
     line: "Couldn't switch to Emily. Try again." (the person's name from
     the data, never hard-coded). Today it snaps back silently.
  2. The tablet's Customize save refused for a stale view says "Couldn't
     save that. Try again." instead of "The tablet switched to another view.
     Close Customize and try again." (a retry now works). `staleView: true`
     and the refresh it triggers stay as they are.
  3. The faces setting with no internet already shows the app-wide
     `SAVE_FAILED` (`src/lib/useOptimisticRun.ts`). No change; confirm it.
- **Done means:** all three behave as above on `main`; unit tests pin the
  new strings and prove a failed tap (thrown and refused) yields the line
  while a good tap yields none; gauntlet green in both time zones; Vision and
  Strange pass; PR merged; production READY; a tablet check for Bryce in
  `.avengers/status.md`.
- **Out of scope:** Build 5 (filters per viewer); any other words; radio
  semantics for the faces; the header wrap at 820 upright.

## Calls Fury made

1. **Where the failed-tap line shows:** the app's one bar for "that just
   happened", `UndoBar` with `tone="warn"` (DESIGN.md "UndoBar": a failed
   save is warn, `role="alert"`, no action, 5 seconds). It is mounted by
   `TabletViewingProvider`, because a tap from the side menu closes the
   drawer and works on any page, so the line cannot live under the faces.
2. **The name in the line is the face's own label** (`firstNameOf`, the
   word on the face that was tapped), "Everyone" for the Everyone face.
   That matches the approved example ("Emily") and what the person tapped.
3. **One message for every failure** (refused or never reached the server),
   as approved. The faces still snap back by the refresh.
4. **The words live in `TABLET_FACES_WORDS`** (`src/lib/tabletFaces.ts`):
   `switchFailed(name)` and `staleViewSave`. `tabletLayout.ts` imports the
   second (it already imports nothing client-only from that file's
   neighbours; `tabletFaces.ts` is pure).
5. **The await half goes in a small new client-safe file**
   `src/lib/tabletFaceTap.ts` (`settleFaceTap`), so a node test can prove
   the tap's outcome without React. It calls `settleAction`; `choose` calls
   it instead of calling `settleAction` itself, so `settleAction` still has
   exactly one caller besides `run`. STRUCTURE.md's sentence follows.
   `tabletFaces.ts` cannot hold it: server actions import that file and
   `useOptimisticRun.ts` is `"use client"`.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev runs on the Neon `dev` branch only. A `DATABASE_URL` on any
  other host: stop. Builders never touch a database. No migration here.
- Never `npm run db:seed`, `db:reset`, `prisma migrate dev`, `migrate reset`, `db push`.
- The dev branch holds real family data: private.
- **Never type the Tablet's password and never create a test device user.**
  The device path is proven by unit tests and a tablet check for Bryce.
- Stage by explicit path, never `git add -A` / `git add .`; `git show --stat HEAD` after each commit.
- `npm test` pins Denver; UTC is proven only by the direct command below.
- A permission check testing `role === "device"` or `isDevice` inline
  outside `src/lib/tabletRules.ts` is a STRUCTURE.md BLOCKER.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test` (Denver)
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts src/lib/lists/*.test.ts src/lib/ownerSupport/*.test.ts`
- `npm run build`
- CI: the Gauntlet check on the PR

## Assembled

- Stark + Vision (always). Vision also carries the cheap structure subset
  (one new 20-line lib file, file lengths, no undeclared imports, the
  STRUCTURE.md `settleAction` sentence true), so Captain is not called.
- Strange: words a person sees, and a warn bar on the tablet.
- No Banner: Fury read the six files inline.

## Contracts

### C1: the three wording changes

- **Status:** DONE (Stark, 2026-12-03). tsc 0, eslint 0 errors, Denver 3005, UTC 2995 + 10 skipped, build 0; both greps clean. Fury read the diff. Item 3 confirmed by Fury: `TabletFacesSetting.tsx` saves through `run` (lines 20 and 26), so a network drop shows `SAVE_FAILED`.
- **Objective:** a failed face tap shows "Couldn't switch to {name}. Try
  again." in a warn UndoBar; the stale-view Customize refusal says
  "Couldn't save that. Try again."; tests pin both.
- **Boundaries:**
  - may touch: `src/lib/tabletFaces.ts`, `src/lib/tabletFaces.test.ts`,
    new `src/lib/tabletFaceTap.ts`, new `src/lib/tabletFaceTap.test.ts`,
    `src/components/TabletViewingProvider.tsx`,
    `src/app/actions/tabletLayout.ts`, `src/lib/dashboardLayoutGuards.test.ts`,
    `src/lib/useOptimisticRun.ts` (its doc comment only),
    `STRUCTURE.md` (only the `settleAction` sentence in the useOptimisticRun entry),
    `docs/structure/dashboard.md` (only a sentence about the failed tap or the stale-view words, if one exists or is needed).
  - must not touch: everything else, including `package.json` (the new
    test sits in `src/lib/`, already in the glob), `prisma/`, `CLAUDE.md`,
    the mission file, `.avengers/status.md`, `UndoBar.tsx`, `DashboardWidgetList.tsx`.
- **Detail:**
  1. `TABLET_FACES_WORDS` gains `switchFailed: (name: string) => "Couldn't
     switch to " + name + ". Try again."` and `staleViewSave: "Couldn't save
     that. Try again."`. Add pure `faceSwitchFailed(personId: string | null,
     faces: readonly HouseholdPerson[]): string` in `tabletFaces.ts`:
     `null` gives `switchFailed(TABLET_FACES_WORDS.everyone)`; a face gives
     `switchFailed(firstNameOf(face.displayName))` (import from
     `./personNames`); an id not among the faces gives `saveError`.
  2. New `src/lib/tabletFaceTap.ts` (no `"use client"` needed unless lint
     wants it; it must not import from `app/`): `settleFaceTap(personId,
     faces, action: () => Promise<{ error?: string }>): Promise<string |
     null>` awaits `settleAction(action, () => { failed =
     faceSwitchFailed(personId, faces) })` and returns the line, or null
     on success. One short header comment saying why it exists.
  3. `TabletViewingProvider`: `choose` calls `const failed = await
     settleFaceTap(personId, faces, () => setTabletViewing(personId))`;
     when `failed` is set, show it; then `router.refresh()` as today. Hold
     the bar with `useUndoBar()` (`src/lib/useUndoBar.ts`: `showBar({
     message, tone: "warn" })`) and render `{bar && <UndoBar key={bar.id}
     message={bar.message} tone={bar.tone} onClose={closeBar} />}` next to
     `children` inside the provider. Update the component's doc comment
     (a failed tap now says so).
  4. `tabletLayout.ts`: the stale-view refusal returns `{ error:
     TABLET_FACES_WORDS.staleViewSave, staleView: true }`. Nothing else in
     that function changes.
  5. `dashboardLayoutGuards.test.ts`: the regex that pins the refusal
     return matches the new form (`return { error:
     TABLET_FACES_WORDS.staleViewSave, staleView: true }`), still proving
     the refusal returns before the write.
  6. Tests. `tabletFaces.test.ts`: the two strings exactly ("Couldn't
     switch to Emily. Try again." from a face whose displayName is "Emily
     Marsh"; "Couldn't switch to Everyone. Try again." for null; `saveError`
     for an unknown id). `tabletFaceTap.test.ts`: positive control first (an
     action resolving `{}` gives null), then a resolved `{ error: "no" }`
     gives the line, then a rejected action (`new TypeError("Failed to
     fetch")`) gives the line (never SAVE_FAILED), and the Everyone case.
  7. `useOptimisticRun.ts` comment and STRUCTURE.md's sentence: `settleAction`'s
     one other caller is now `settleFaceTap` (`src/lib/tabletFaceTap.ts`),
     which `TabletViewingProvider`'s `choose` calls; it shows the failure in
     a warn UndoBar and refreshes. Keep "any further direct caller is a
     second shape and a BLOCKER".
- **Verification:** the full Gauntlet (tsc, eslint, `npm test`, the direct
  UTC command, `npm run build`); `grep -rn "settleAction(" src` shows only
  `useOptimisticRun.ts`, `useOptimisticRun.test.ts`, `tabletFaceTap.ts`;
  `grep -rn "switched to another view" src` is empty; `wc -l` of touched files.
- **Evidence required:** diff summary per item; test counts both zones; the two greps.
- **Done criteria:** Vision and Strange gate it.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|

## Log

- 2026-12-03: branch at origin/main f0b6320d. Fury read mission 114's
  leftovers, the provider, the layout action, useOptimisticRun, UndoBar and
  DESIGN.md's bar and error rules. C1 written.
