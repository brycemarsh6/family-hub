# Mission 115: Who's viewing wording follow-up (after Build 4)

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR 199 merged 2026-12-03, production READY)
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

### F1: the bar sits above a pinned add bar

- **Status:** DONE (Stark, 2026-12-03). tsc 0, eslint 0 errors, Denver 3005, UTC 2995 + 10 skipped, build 0. Fury read the diff.
- **Objective:** on a page showing the pinned add bar (Shopping, Inventory),
  the provider's failed-tap bar sits above it (`abovePinnedBar`), as
  GroceryList's own bar does; everywhere else it is unchanged.
- **Boundaries:**
  - may touch: `src/components/TabletViewingProvider.tsx`,
    `src/components/AddItemBar.tsx` (a new exported reader and its comment,
    nothing else), `docs/structure/layout.md` (the faces paragraph's bar sentence only).
  - must not touch: everything else, `UndoBar.tsx`, `GroceryList.tsx`, `useUndoBar.ts`.
- **Detail:** the add bar is the one source of truth for "a pinned add bar
  is showing": it sets `--add-bar-height` on the root while mounted and
  removes it on unmount. Export from `AddItemBar.tsx` a small
  `addBarIsShowing(): boolean` that reads
  `document.documentElement.style.getPropertyValue("--add-bar-height") !== ""`
  (a read at the moment of the call, never in render), and update the
  existing comment there to name both readers (Shopping's UndoBar via the
  CSS variable, the tablet's failed-tap bar via this function). In
  `TabletViewingProvider`, when a tap fails, capture
  `addBarIsShowing()` into state (`useState(false)`) in the same update as
  `showBar`, and pass it as `abovePinnedBar` to the provider's `<UndoBar>`.
  Keep the bar's `key`, tone and words unchanged. One line in layout.md:
  the bar sits above a pinned add bar when one is showing.
- **Verification:** the full Gauntlet; `wc -l` of touched files;
  `grep -rn "addBarIsShowing" src` shows the definition and the provider only.
- **Done criteria:** Strange re-gates the Shopping case at 1180 and 820,
  light and dark; Vision re-runs the gauntlet on the diff.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | PASS | 0 | Gauntlet re-run green (tsc 0, eslint 0 errors, Denver 3005, UTC 2995 + 10 skipped, build 0). Boundaries clean. Seven scratch mutations all caught. Bar shows after a menu tap (provider wraps the drawer); stale refusal still returns before the write with `staleView: true`; tabletFaces.ts stays pure for server actions; structure subset clean. Notes: layout.md and dashboard.md did not mention the bar or `faceSwitchFailed` (Fury fixed both); a lost reply can say "Couldn't switch" while the refresh shows the switch (same ambiguity as every SAVE_FAILED); a failed screensaver reset raises an unseen bar; pinned-menu mode places the bar the same; two bars can overlap within 5 seconds; tabletFaceTap.ts has no "use client" (only a client file imports it). |
| 1 | Strange | BLOCKED | 1 | Rendered with the app's compiled CSS in headless Chrome at 1180x820 and 820x1180, light and dark (parent session, no saves). Warn tone, role alert, 5 seconds; contrast 4.53:1 light, 8.58:1 dark; clear of the faces and Customize. Customize line only a word change, passes. BLOCKER: on Shopping and Inventory the provider's bar sits on the pinned add bar, covering the input and Add (DESIGN.md UndoBar rule, `abovePinnedBar`); fix F1. Notes: two bars at once within 5 seconds (rare); unseen bar under the screensaver; for Bryce: after a stale-view refusal the sheet's title changes to the new view and the new line no longer says why; "Try again" also shows when the server refused a just-unticked face (the refresh removes it); header wrap at 820 (out of scope). |
| 2 (F1) | Vision | PASS | 0 | Gauntlet re-run green (tsc 0, eslint 0 errors, Denver 3005, UTC 2995 + 10 skipped, build 0). Boundaries clean. `addBarIsShowing()` true on Shopping and Inventory, false elsewhere and after leaving (AddItemBar's cleanup); `document` read only after the awaited action, never in render or on the server; AddItemBar import is harmless (small bundle cost). Docs true. Notes: the position is decided once, so a page change inside the 5 seconds can leave it wrong; on Shopping the provider's bar and GroceryList's bar now share one spot; UndoBar.tsx's comment names only Shopping; no unit test for the DOM read. |
| 2 (F1) | Strange | PASS | 0 | Pass 1 BLOCKER fixed. Headless Chrome with the fresh build CSS and AddItemBar's own height code: all 20 Shopping and Inventory scenes (1180x820 and 820x1180, light and dark, collapsed 66px and expanded 123px, rail and sidebar) sit 18px above the add bar, edges aligned 0px, never covering the input or Add. Dashboard unchanged. Notes: a failed tap then opening Shopping within 5 seconds leaves the bar over the add bar's right end (clears itself; later fix in UndoBar or close the bar on a page change); two bars in one spot on Shopping; contrast as pass 1. |

## Delivery

- **PR:** https://github.com/brycemarsh6/family-hub/pull/199, merged
  2026-12-03 23:25 UTC by auto-merge after the Gauntlet went green. Merge
  commit `3f632779`. The branch was rebased onto `origin/main` `4a74e0fe`
  (PR 198, mission 114's Delivery record) before the push. Branch commits:
  `c33e847c` (C1), `bb5afbab` (F1), `dcd62d4f` (gate log).
- **Production:** Vercel deployment `dpl_7r52CtcWpGzvabB4cupVZshQiNM4` for
  `3f632779` is READY, target production, aliased to the family's domain.
  No migration (the merge touches no `prisma/` file).
- **Shipped check:** `git log origin/main..HEAD` on the build branch was
  empty after the merge.
- **What the family has now:**
  1. A failed face tap on the Tablet shows a warn line for 5 seconds,
     "Couldn't switch to Emily. Try again.", with the name taken from the
     tapped face (`faceSwitchFailed` in `src/lib/tabletFaces.ts`). On
     Shopping and Inventory it sits above the pinned add bar.
  2. Customize after the tablet switched view says "Couldn't save that. Try
     again." (`TABLET_FACES_WORDS.staleViewSave`); `staleView: true` and
     the refresh behave as before.
  3. The faces setting with no internet already showed `SAVE_FAILED`
     (it saves through `useOptimisticRun`). Confirmed, no change.
- **Gates:** Vision PASS (pass 1 and pass 2), Strange PASS (pass 2, after
  one BLOCKER, the bar covering the pinned add bar, fixed in F1).
- **Bryce's tablet test:** at the top of `.avengers/status.md`, "Who's
  viewing wording (mission 115)". Not run by an agent: the Tablet login's
  password is real.
- **Wording notes for Bryce** (relayed to the planning chat; no change
  unless he asks):
  - After a stale-view refusal the new line no longer says why the
    Customize list changed; the sheet's title shows the new view.
  - "Try again" also shows when the server refused a just-unticked face;
    the refresh then removes that face.
- **Left on purpose (for a later touch):**
  - The bar's position is decided once, so opening Shopping or Inventory
    within its 5 seconds can leave it over the add bar's right end (it
    clears itself). Fix in UndoBar, or close the bar on a page change.
  - On Shopping the provider's bar and GroceryList's Undo bar share one
    spot if both show within 5 seconds.
  - `UndoBar.tsx`'s comment names only Shopping as a pinned-bar page.
  - A lost reply can say "Couldn't switch" while the refresh shows the
    switch (the same as every `SAVE_FAILED`).
  - A failed screensaver reset raises a bar nobody sees under the
    screensaver.
  - No unit test for `addBarIsShowing()` (a DOM read; Node tests have no
    DOM).

## Log

- 2026-12-03: branch at origin/main f0b6320d. Fury read mission 114's
  leftovers, the provider, the layout action, useOptimisticRun, UndoBar and
  DESIGN.md's bar and error rules. C1 written.
- 2026-12-03: C1 built; Vision pass 1 PASS, Strange pass 1 BLOCKED (bar on
  the pinned add bar). F1 built; Vision pass 2 PASS, Strange pass 2 PASS.
  Rebased onto `4a74e0fe`, pushed, PR 199 opened with auto-merge.
- 2026-12-03: PR 199 merged (`3f632779`); production
  `dpl_7r52CtcWpGzvabB4cupVZshQiNM4` READY. Delivery written.
