# Mission 113: Tablet permissions and the PIN switch (Who's viewing, Build 3)

**Project:** family-hub (Marshee)
**Status:** DELIVERED (PR 194 merged 2026-12-02, production READY)
**Started:** 2026-12-01 · **Updated:** 2026-12-02
**Plan:** `.avengers/plans/tablet-whos-viewing-v1.md`, "Build 3: Tablet permissions and the PIN switch"
**Branch:** `claude/tablet-permissions-f164d2`, at `origin/main` a0fbc791 (PR 193, after Build 2's PR 192)
**Mock:** https://claude.ai/artifact/8kqViTAhnpQEXr9DcT7J24 (file `.avengers/mocks/tablet-permissions-mock.html`)

## Brief

- **Goal:** an optional lock on the tablet's Customize. A new one-row
  `TabletSettings` table holds "Ask for a parent PIN to customize" (off by
  default). `/settings/wall-tablet` gets a Permissions section: a parent on
  their phone flips it freely; on the tablet the section opens only after the
  parent PIN. With the switch on, Customize on the tablet asks for the PIN
  once per opening of the sheet, and the server refuses a tablet layout save
  without the right PIN.
- **Done means:** with the switch off, the tablet customizes exactly as
  today. With it on, `saveTabletLayout` from the device refuses with no PIN
  or a wrong one, and saves with the right one (unit tests over the gate, a
  source-order guard test over the action). The switch cannot be turned on
  while no parent PIN exists (server refuses; page says where to set one).
  The device cannot change the switch without the PIN. Closing the sheet or
  the screensaver coming on forgets the PIN. Gauntlet green in both time
  zones, PR merged, production deploy READY, migration applied.
- **Out of scope:** faces and "who gets a face" (Build 4); per-viewer filters
  (Build 5); any change to the Rewards PIN rules or its own "Ask for the PIN"
  switch; a second PIN.

## Bryce's decisions (from the planning chat, 2026-12-01)

- Off by default; reuses the one parent PIN Rewards already has; on the
  tablet, changing the setting needs the PIN first. Each family copy chooses
  for itself.
- Mock (relayed by the planning chat, quoted): "Yes, as shown" and "Yes, add
  Change PIN and send it". So: the Permissions section sits at the bottom of
  the Wall tablet page; the words are exactly the mock's (already in
  `src/lib/tabletPermissions.ts`); with no PIN, a parent's phone gets a Set
  PIN button in the section (the tablet only the hint); the tablet shows a
  Locked row with Unlock.
- **Change PIN (added by Bryce):** on a parent's phone, once a PIN exists, the
  section always shows a Change PIN button that opens the same `SetPinSheet`
  Rewards uses (`setRewardPin`: no old PIN needed, clears the wrong-try lock).
  Before any PIN it stays Set PIN. Never on the tablet. Words:
  `PIN_CHANGE_LABEL` / `PIN_SET_LABEL` from `rewardVocabulary.ts`. His reason:
  the parent's password is the real security, so the PIN should be easy to
  change from the parent's own login.

## Calls Fury made (structure)

1. **The server checks the PIN on every tablet save.** While the Customize
   sheet is open the tablet holds the PIN in memory and sends it with each
   `saveTabletLayout` call; the server runs it through the same
   `checkRewardPin` (same 5-try lock). No unlock token or cookie: nothing new
   to sign, expire or leak. Closing the sheet, or the screensaver coming on,
   drops it.
2. **A PIN-only check action** (`checkTabletPin`) lets the PIN pad say
   "wrong" before the sheet opens. It is device only, and it counts wrong
   tries like every other check, so it is no easier to guess through.
3. **Gates are pure** in `src/lib/tabletGates.ts`, combining `tabletRules.ts`
   with `pinPolicy.ts` the way `rewardGates.ts` does; the role answer stays a
   `tabletMay...` function in `tabletRules.ts`.
4. **`passGate` moves** out of `src/app/actions/rewards.ts` into
   `src/lib/parentPinGate.ts` (server-only), used by Rewards and the tablet.
5. **A new table**, not a column on `ScreensaverSettings` (a change there
   restarts a running slideshow) and not `RewardSettings` (Build 4's face
   ticks belong to the tablet, not to Rewards).
6. **The screensaver tells the page it came on** through a tiny browser-only
   store (`src/lib/screensaverSignal.ts`, read with `useSyncExternalStore`);
   Build 4 reuses it to drop the lens.

## Danger register

From AGENTS.md, absolute for every agent:
- Local dev runs on the Neon `dev` branch only (`ep-hidden-pine-a6ajzk11-pooler`,
  checked 2026-12-01 in the main checkout's `.env`, copied to the worktree).
  A `DATABASE_URL` on any other host: stop.
- Never `npm run db:seed`, `db:reset`, `prisma migrate dev`, `migrate reset`,
  `db push`. Builders never touch a database. Fury reads the migration SQL and
  applies it to the dev branch with `npx prisma migrate deploy` after checking
  the host. Migration additive only.
- The dev branch holds real family data, including password hashes: private.
- **Never type the Tablet's password and never create a test device user**
  (no clean script for `User`). The device path is proven by unit tests and a
  tablet test for Bryce in `.avengers/status.md`.
- **Never set or change the real parent PIN** on the dev database from a
  browser check: it is the family's copy of a real setting's shape, and the
  PIN is shared with Rewards.
- The PIN is never logged, never sent back in a result, never put in a URL
  or storage.
- Stage by explicit path, never `git add -A` / `git add .`; `git show --stat HEAD` after each commit.
- `npm test` pins Denver; UTC is proven only by the direct command below.
- A permission check that tests `role === "device"` or `isDevice` inline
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
- Strange: a new settings section and a PIN step in front of Customize.
- Captain: a new table, new lib files, a helper moved between files.
- Banner: out. Fury read the code inline.

## What exists today (Fury, 2026-12-01)

- `src/app/actions/rewards.ts:56-67` private `passGate(gate, pin)`; used by
  `saveReward`, `deleteReward`, `redeemReward`. `RewardRefusal` type at :49.
- `src/lib/rewardWrites.ts:243` `checkRewardPin(pin, now)` (transaction, wrong
  count, lock). `src/lib/rewardSettingsRead.ts` `loadPinStatus()`.
- `src/lib/rewards/pinPolicy.ts` `pinGate(asked, required, set)`.
- `src/lib/rewardGates.ts` `Gate` type and the reward gates (pattern to copy).
- `src/app/actions/preferences.ts:70` `saveTabletLayout(input)`: guard order
  `getVerifiedUser`, `tabletMayCustomizeDashboard`, parse, write. Pinned by
  `src/lib/dashboardLayoutGuards.test.ts`.
- `src/components/DashboardWidgetList.tsx`: `save` prop, `open` state opens
  `DashboardCustomizeSheet`; `(home)/page.tsx:283` passes `saveTabletLayout`
  for the device.
- `src/components/PinPad.tsx`, `SetPinSheet.tsx`, `RedeemSheet.tsx` (a PIN
  pad inside a sheet). `src/components/ScreensaverHost.tsx` `setShow`.
- `/settings/wall-tablet/page.tsx`: StartPage, Celebrations, then
  `WallTabletSettings` (Slideshow, Overlay, Sleep sections).

## Contracts

### C1: server groundwork (no screens)

- **Objective:** the table, the reads and writes, the shared PIN gate, the
  pure gates, the two new actions, and `saveTabletLayout`'s PIN check.
- **May touch:** `prisma/schema.prisma` (add model only),
  `prisma/migrations/20261201220000_tablet_settings/migration.sql` (new),
  `src/lib/tabletSettingsRead.ts` (new), `src/lib/tabletSettingsWrites.ts`
  (new), `src/lib/parentPinGate.ts` (new), `src/lib/tabletGates.ts` (new),
  `src/lib/tabletGates.test.ts` (new), `src/lib/tabletPermissions.ts` (new,
  words), `src/lib/tabletPermissions.test.ts` (new, pins words),
  `src/lib/tabletRules.ts`, `src/lib/tabletRules.test.ts`,
  `src/app/actions/rewards.ts`, `src/app/actions/tabletSettings.ts` (new),
  `src/app/actions/preferences.ts` (only `saveTabletLayout` and imports),
  `src/lib/dashboardLayoutGuards.test.ts`, `src/lib/parentPinGuards.test.ts`
  (new, optional source-order guards for the new actions).
- **Must not touch:** any component, any page, `package.json`, any other
  migration, `rewardWrites.ts`, `pinPolicy.ts`, `rewardGates.ts` (import only).
- **Verification:** the gauntlet, minus `npm run build` if Fury runs it.
- **Done:** see the dispatch prompt (kept there in full).

### C2: screens (after Bryce's yes on the mock)

- **Objective:** the Permissions section on `/settings/wall-tablet`, the PIN
  step in front of Customize on the tablet, and the "screensaver came on"
  signal that forgets an unlock.
- **May touch:** `src/lib/screensaverSignal.ts` (new), its test
  `src/lib/screensaverSignal.test.ts` (new, optional),
  `src/components/ScreensaverHost.tsx` (emit only),
  `src/components/TabletPermissionsSetting.tsx` (new),
  `src/components/TabletPinSheet.tsx` (new: a PinPad in a sheet, shared by
  Unlock and Customize), `src/components/DashboardWidgetList.tsx`,
  `src/app/(app)/settings/wall-tablet/page.tsx`, `src/app/(app)/(home)/page.tsx`
  (only the props passed to DashboardWidgetList and the two loads it needs),
  `src/lib/tabletPermissions.ts` + its test (only if a word is missing),
  `src/lib/tabletUnlock.ts` + test (new, optional: a pure helper for "is the
  held PIN still good"), `docs/structure/rewards.md` (a short note that the
  tablet shares the parent PIN through `src/lib/parentPinGate.ts`).
- **Must not touch:** any action file, any migration or the schema,
  `package.json`, `PinPad.tsx`, `SetPinSheet.tsx`, `RewardsSettings.tsx`,
  `DashboardCustomizeSheet.tsx`, `rewardVocabulary.ts`, `pinPolicy.ts`,
  `tabletGates.ts`, `tabletRules.ts`.
- **Design:** see the dispatch prompt (kept there in full); the mock is the
  look.
- **Verification:** the gauntlet, plus `npm run build`.

## Gate log

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | PASS | none | Re-ran the gauntlet (tsc 0, eslint 0 errors, Denver 2969/2969, UTC 2959 pass + 10 skipped, build 0, prisma validate ok); boundaries clean; migration SQL identical to an offline schema-to-schema diff; mutation-tested the guard tests 3 ways, each caught. Notes: after a PIN refusal the error only shows after the next unlock, and `pinAsked` stays on until reload (UX only; server rule intact); a parent's Change PIN while the tablet is unlocked costs the tablet one wrong try on the shared counter before the pad returns (never a wrong save); the home page's `isDevice ? load...` lines choose data, not permissions; each tablet save with the switch on runs a bcrypt check (fine for one tablet); the build's `@min-[Nrem]` CSS warning comes from two old mission markdown files, not this diff. |
| 1 | Captain | PASS | none | Placement, naming (PR 193 rule), dependency direction, one source of truth, sizes and test glob all hold. Notes (taken into F1): STRUCTURE.md pointer for the shared PIN gate and table; dashboard.md guard order + "Tablet permissions" paragraph; slideshow.md screensaver signal; rewards.md components and pinPolicy wording; one `pinRejected` helper instead of three copies; `checkTabletPin` guard first; stale comments in rewards.ts, tabletPermissions.ts, preferences.ts, ScreensaverHost.tsx. Left for a later touch: drop `RewardRefusal` alias (RewardSheet imports `PinRefusal` directly); `preferences.ts` is 330 lines, so its next growth moves `saveTabletLayout` to its own action file. |
| 1 | Strange | BLOCKED | 1 | Checked as a parent on dev (no PIN set, so the switch stayed Off and was never flipped; Set PIN opened and cancelled, nothing saved) at 1180x820 and 375x812, light and dark, and xxl text in-page only; phone Customize unchanged. BLOCKER: after the right PIN, Customize could show a stale "Enter the PIN." / "That PIN isn't right." from the refused save (fix F1). Notes taken into F1 (Fury: Bryce said "as shown", so match the mock): Lock icon on the switch row, Unlock as the primary button, the no-PIN hint in the soft amber box with Set PIN below it, one voice on the tablet's not-set screen, clear the error on unlock in the Permissions card too. |
| 2 | Vision | PASS | none | F1 only: full gauntlet re-run incl. build (tsc 0, eslint 0 errors, Denver 2970/2970, UTC 2960 pass + 10 skipped, build 0, prisma valid); boundaries clean; `pinRejected` matches RedeemSheet's old three values exactly; `checkTabletPin` guard order fine. Note: closing Customize now also clears an old error line on phones (a small improvement Fury accepts; saves are called exactly as before). |
| 2 | Strange | PASS | none | BLOCKER fixed (error cleared on unlock and on close). Permissions card matches mock frame 3 at 1180x820 and 375x812, light and dark (amber hint 4.53:1, no role, Set PIN below). Tablet states from code match frames 4 to 7. Switch never flipped (dev has no PIN); dev server stopped. Note: the On/Off line should sit under the label, not the icon (Fury applied `pl-[2.125rem]`, a one-class change, after the gate). |

### F1: gate fixes (dispatched 2026-12-01)

All of the above "taken into F1" items, in one Stark dispatch (boundaries in the dispatch prompt). Re-gate: Vision and Strange.

## Delivery

- **PR:** https://github.com/brycemarsh6/family-hub/pull/194, merged
  2026-12-02 06:09 UTC by auto-merge after the Gauntlet went green. Merge
  commit `842432cc`. Branch commits: `6b32745c` (C1), `d9dd081f` (Bryce's
  answer and the C2 contract), `0f9f2657` (C2), `c5553b87` (F1), `1d3d7676`
  (pass 2 log, help line indent, Bryce's tablet test).
- **Production:** Vercel deployment `dpl_6zWhQCYbZE9uP2K68muaYk3p6q4L` for
  `842432cc` is READY. Its build log shows "Applying migration
  `20261201220000_tablet_settings`" against the production database. The
  `marshee-rehearsal` project canceled its build of the same commit, as it
  does for every commit (its usual pattern, not a failure).
- **Shipped check:** `git log origin/main..HEAD` on the build branch was empty
  after the merge.
- **Gates:** Vision PASS (passes 1 and 2), Captain PASS (pass 1), Strange
  PASS (pass 2, after one BLOCKER fixed in F1).
- **Bryce's tablet test:** at the top of `.avengers/status.md`, "Parent PIN
  for the tablet's Customize (Who's viewing build 3, mission 113)". Not run
  by an agent: the Tablet login's password is real.
- **Left on purpose (for Build 4 or a later touch):**
  - `pinAsked` stays true until the page reloads (look only; the server rule
    holds).
  - After a parent's Change PIN, an unlocked tablet spends one wrong try on
    the shared 5-try counter before the pad comes back.
  - Drop the `RewardRefusal` alias in `src/app/actions/rewards.ts`.
  - `src/app/actions/preferences.ts` is over 330 lines: its next growth
    moves `saveTabletLayout` to its own action file (Captain).
  - `saveDashboardLayout`'s refusal words still say a shared device can't
    customize (crafted POST only; from mission 112).
  - Build 4 reuses `src/lib/screensaverSignal.ts` to send the tablet back to
    Everyone when the screensaver comes on.

## Log

- 2026-12-01: branch fast-forwarded to origin/main a0fbc791. Mock published
  and sent to the planning chat with four questions. C1 dispatched.
- 2026-12-01: C1 DONE (Stark): tsc clean, eslint 0 errors (1 old warning in
  WeeklyPlanSession.tsx), npm test 2966/2966, UTC run 2956 pass + 10 skips,
  0 fail. Fury read the migration SQL (one CREATE TABLE, additive), checked
  the host (dev branch) and applied it with `npx prisma migrate deploy`.
  Committed. Waiting on Bryce's answer before C2 (screens).
- 2026-12-01: Bryce approved the mock as shown, plus Change PIN (quoted
  above). `origin/main` had not moved past a0fbc791, so no rebase needed
  yet. C2 written and dispatched.
- 2026-12-01: C2 committed. Gates pass 1: Vision PASS, Captain PASS, Strange BLOCKED (one stale error line). F1 dispatched with every fix and record note batched.
- 2026-12-01: F1 committed. Pass 2: Vision PASS, Strange PASS. Fury indented the switch's help line (Strange's note) and added Bryce's tablet test to `.avengers/status.md`.
- 2026-12-02: PR 194 merged (`842432cc`); production READY with the migration applied; Delivery written on `claude/mission-113-delivery`.
