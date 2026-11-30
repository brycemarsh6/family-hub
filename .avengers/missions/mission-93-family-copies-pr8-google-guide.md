# Mission 93: Family copies PR 8, Google link guide

Branch `claude/family-copies-pr8-google-guide`, cut from `origin/main` at d85d5b0.
Plan: `.avengers/plans/family-copies-v1.md` ("PR 8").

## Status

Mock signed off by Bryce 2026-11-26 ("Yes to all", relayed by the planning
chat). C1 built; all three gates passed 2026-11-30. Delivering.

## Done means

On `/settings/calendars`, tapping "Link a Google account" can show a one-sheet,
step-by-step guide (pick account, the unverified warning with Advanced and
"Go to ... (unsafe)", tick every box, choose each calendar's sync direction)
before Marshee sends the person to Google. It can be skipped, and it can be
reopened. Gauntlet, `npm test` and the direct `TZ=UTC` run pass.

## Out of scope

No Google API or OAuth change (`startGoogleLink`, `src/lib/google/*`, the
callback route stay as they are). No sync code. No schema change.

## Danger register

From AGENTS.md: no `db:seed`/`db:reset`, no direct pushes to `main`, stage by
explicit path. This mission touches no database writes.

## Team

Stark + Vision; Strange (visible change); Captain (a new component file).

## Questions for Bryce (sent 2026-11-26)

1. Wording of each step (in the mock).
2. Where it shows: a sheet on tapping Link (recommended).
3. When it shows: automatically until this person has linked an account of
   their own, then straight to Google, with "How linking works" always there
   (recommended).
4. The "Go to ___ (unsafe)" name: each copy's own web address (recommended).

## Bryce's answers (2026-11-26, "Yes to all")

All four as recommended: wording as drafted in the mock; a sheet opened by
"Link a Google account"; it opens on its own until this person has linked an
account of their own, then the button goes straight to Google, with a "How
linking works" button always there in place of the old grey unverified hint;
step 2 names this copy's own web address.

## Contracts

### C1. The guide sheet

- **Objective:** build the signed-off guide sheet and wire it into the Synced
  calendars page, with no change to how linking itself works.
- **May touch:** new `src/lib/googleLinkGuide.ts` (words + pure helpers),
  new `src/lib/googleLinkGuide.test.ts`, new
  `src/components/GoogleLinkGuideSheet.tsx`, new
  `src/components/GoogleLinkGuidePictures.tsx`,
  `src/components/SyncedCalendarsList.tsx`,
  `src/app/(app)/settings/calendars/page.tsx`,
  `src/lib/calendarSyncVocabulary.ts` (only to remove `unverifiedHint` if
  nothing else uses it) and its test if it names that key.
- **Must not touch:** `src/lib/google/**`, `src/app/api/google/**`,
  `src/app/actions/linkedCalendars.ts`, any sync code, `prisma/**`,
  `package.json`.
- **Verification:** `npx tsc --noEmit`, `npm run lint`, `npm test`, the
  direct `TZ=UTC` line from AGENTS.md, `npm run build`.
- **Evidence:** each command's tail; the test names added.
- **Done:** words match the mock exactly; sheet follows the house sheet
  pattern; skip and reopen both work; no file under must-not-touch changed.


## Gate verdicts

- **Vision: PASS** (pass 1). Notes: `pending` dips before navigation so a
  double tap can start two links (existed before); the whole step 2 action
  line is bold where the mock bolded only tap targets; Escape listens on
  window; no focus trap, same as the other sheets.
- **Captain: pass 1 BLOCKER** (guide words were a second home for the Synced
  calendars page words). Fixed in ff5f7f7: carve-out in
  `docs/structure/calendar-sync.md`, "Step N of 4" moved into `guideStepOf()`.
  **Pass 2 BLOCKER**: a hard-coded "Google" in the picture frame header. Fixed
  by `GUIDE_WORDS.frameLabel`. **Pass 3: PASS** (2026-11-30).
- **Strange: PASS** (2026-11-30, a fresh run; the first froze for hours
  because the Browser pane was hidden, so `preview_start` never returned).
  Checked phone, iPad portrait and landscape, light and dark, every step,
  Back chain, backdrop and Escape close, reopen. Words match the mock.
  Notes: no visible close (X) button (none in the mock either; Bryce's call,
  asked in the PR 8 report, not built); drawn Google
  screens use house tokens so they look like real Marshee controls (watch on
  the phone test); number tags sit a little away from their targets.

## Delivery

- Accepted deviations from the mock: accent rings instead of orange; step 2's
  whole action line bold; no inline bold in steps 3 and 4.
- Gauntlet after merging origin/main: tsc, lint and build clean; `npm test`
  2445 pass, 0 fail; direct `TZ=UTC` run 0 fail (10 Denver-only skips).
- Bryce's phone test: open Synced calendars on a phone, walk the guide, link
  for real once.

## Follow-up: X close button (2026-11-30)

Bryce, relayed by the planning chat: "yes, auto-merge 166 and add the X".
Strange's NOTE (no visible close button) becomes a small follow-up PR on
branch `claude/family-copies-pr8-guide-close`: a 48px Lucide `X` in the
sheet header (HoursLogSheet's pattern), labelled `GUIDE_WORDS.closeLabel`,
disabled while the hand-off is in flight. Backdrop and Escape still close it.
Gates: Vision, plus a quick Strange look.

Gates on the follow-up: **Vision PASS** (gauntlet re-run, 2698 pass, 0 fail
both timezones; boundary clean). **Strange PASS** (phone light and dark, iPad
landscape; X is 48x48 top right on every view, closes the sheet; backdrop
still closes). Notes: the backdrop and the X are both announced as "Close" by
a screen reader (already true before this change); Strange's first try hit
another worktree's server on port 3000, so check which build a port serves
before tapping anything that hands off to Google.
