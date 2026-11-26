# Mission 93: Family copies PR 8, Google link guide

Branch `claude/family-copies-pr8-google-guide`, cut from `origin/main` at d85d5b0.
Plan: `.avengers/plans/family-copies-v1.md` ("PR 8").

## Status

**Waiting on Bryce's sign-off of the mock** (`.avengers/mocks/family-copies-pr8-google-guide-mock.html`).
Nothing visible is built yet.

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

## Contracts

(Written after sign-off.)

## Gate verdicts

(None yet.)
