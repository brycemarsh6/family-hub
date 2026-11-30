# Mission 95: family copies PR 10, the runbook

**Status:** DELIVERING (Captain PASS, Vision PASS pass 2; PR 8 merged as #166).
**Branch:** `claude/family-copies-pr10-runbook`, cut from `origin/main` at dc549a5 (PR 7 merged).
**Plan:** `.avengers/plans/family-copies-v1.md`, section "PR 10", "To check before the first family", "Verification".

## Team

Stark + Vision as always, plus Captain (a new doc file and a mission file). Banner left out:
Fury read the code inline (the runbook is mostly env var names, and they are a few greps).
Strange left out: nothing a family sees changes. Stark left out on purpose: a docs-only
mission where the writing is the work, so Fury writes it and Vision checks every name and
step against the code (the doctrine's "don't ceremonialize trivial edits"; recorded here so
the gates know no Stark report exists).

## Done means

- `docs/new-family-copy.md` exists: numbered, plain-English steps Bryce can follow in about
  15 minutes without Claude, covering Neon, Vercel (production only, every setting), Blob,
  domain and DNS, Google redirect and consent mode, deploy and checks, the database safety
  check, the setup link and deleting `SETUP_CODE`, pricing and switching AI by hand, undoing
  or retiring a copy, and a dress rehearsal checklist with the attack checks.
- Every setting name in it matches what the code reads (Vision greps each one).
- The plan's "To check before the first family" items are answered with cited sources, or
  marked as Bryce's decision.
- The Google section matches what PR 8 actually shipped (PR 8 merged first).
- Gauntlet green (docs only, so the code checks must simply stay green), Vision and Captain PASS.

## Out of scope

- Any app code. If a real gap turns up, ask Bryce first.
- Running the dress rehearsal itself (Bryce does that from the runbook after this merges).

## Danger register

- Never read, print or paste any secret value. Vercel env vars are listed by **name only**
  (no decrypt). No connection string ever goes in chat, git or the runbook.
- No changes to Bryce's Vercel project, Neon, Google Cloud or DNS. Research is read-only.
- No `db:seed` / `db:reset`. No database writes at all.
- Stage by explicit path. Never push to `main`.

## Gauntlet

- `npx tsc --noEmit`, `npx eslint .`, `npm test`, the direct `TZ=UTC` line from AGENTS.md
  (docs only, so these prove nothing broke), and the Gauntlet check on the PR.

## Facts gathered (Fury, 2026-11-26)

- Settings the code reads (grep of `process.env` in `src/` and `prisma/`): `DATABASE_URL`,
  `SESSION_SECRET`, `CRON_SECRET`, `TOKEN_ENCRYPTION_KEY` (must be **standard base64 of
  exactly 32 bytes**, `src/lib/tokenCryptoCore.ts` `parseKey`; a hex string fails),
  `NEXT_PUBLIC_HOUSEHOLD_TIME_ZONE`, `MARSHEE_OWNER_COPY`, `SETUP_CODE`, `AI_ALLOWANCE_CENTS`,
  `STRIPE_PAYMENT_LINK_URL` (https only), `FAMILY_NAME`, `FEEDBACK_FORWARD_URL`,
  `FEEDBACK_FORWARD_KEY` (32+ characters, `KEY_MIN_LENGTH`), `FEEDBACK_INBOX_KEY` (owner only),
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Read by SDKs, not by name in `src/`:
  `ANTHROPIC_API_KEY`, `BLOB_STORE_ID` (+ OIDC). Owner only, never on a relative's copy:
  `WINNIE_WEBHOOK_URL`, `WINNIE_WEBHOOK_KEY`, `VOICE_API_TOKEN`, `ALEXA_SKILL_ID`,
  `ASSISTANT_API_TOKEN_HASH`, `ASSISTANT_OWNER_USER_ID`.
- Bryce's Vercel project `family-hub` (team "Marsh Team") lives at
  `marshee.themarshandco.com`. The domain is **themarshandco.com** (DNS at Cloudflare), not
  the plan's example `marshandco.com`. `FEEDBACK_INBOX_KEY` is already set there (Production).
- Connecting a Blob store added `BLOB_STORE_ID` and `BLOB_WEBHOOK_PUBLIC_KEY` per environment
  automatically (seen on Bryce's project).
- Empty sign-in page words: `RECOVERY_WORDS.emptyLogin` in `src/lib/setupVocabulary.ts`.
- Google redirect path: `GOOGLE_CALLBACK_PATH = "/api/google/callback"`
  (`src/lib/google/redirectUri.ts`). Scopes: `calendar.calendarlist.readonly`,
  `calendar.events.owned`, `openid`, `email`. Bryce's Google app is "In production",
  unverified (`.avengers/plans/calendar-sync-v1.md`).
- `vercel.json` crons (briefing twice, calendar pull once) run on every copy; the briefing
  returns early off the owner copy.

## Progress log

- 2026-11-26 Fury: branch renamed, mission 95 taken (shared notes), facts above gathered,
  research subagent dispatched for Vercel / Google / Neon / Anthropic / Stripe limits.
- 2026-11-26 Fury: research subagent back (Vercel terms, Hobby/Pro, cron, Blob, Ignored
  Build Step, Google testing mode and the 100-user cap, Neon free plan and direct URL,
  Anthropic workspace spend limits, Stripe links); answers and sources are in the runbook's
  "Checked before the first family". Biggest find: Hobby's allowance is per plan, so every
  copy shares one pot with Bryce's copy, and going over pauses for 30 days.
- 2026-11-26 Captain pass 1: **PASS**, notes only. Taken: no hard-coded settings count;
  a `docs/` row in STRUCTURE.md's layout map; a rule in `docs/structure/family-copies.md`
  that a new `process.env` read or owner-only setting updates the runbook's tables in the
  same PR. Left: naming the vocabulary file beside each quoted sentence (the rehearsal
  already says to fix the page when words differ).
- 2026-11-26 Vision pass 1: **BLOCKED**, 3 blockers. (1) `/api/voice` in a browser is a
  405 on both copies, so the check proved nothing: now a `curl -X POST` that must print 404
  (owner copy prints 401). (2) The Google walkthrough doesn't exist until PR 8 merges: held,
  section 5 step 6 and rehearsal check 19 are rewritten after PR 8 merges. (3) One import
  can leave the usage bar at 0% (whole percents of $3): now "three or four more imports".
  Notes taken: `FAMILY_NAME` is only a fallback once setup saves a name; reload (not
  re-open) for the rate limit; Upgrade shows for admins only; a Blob photo check added to
  the rehearsal; only send the themarshandco.com address (Google redirect is built from the
  browser's host); new recovery code shows before sign-in. Gauntlet green (tsc, eslint,
  Denver 2433, UTC 2423), recordcheck 0 hard failures.
- 2026-11-26 Bryce's answers (relayed by the planning chat): Marsh Team is already on
  Vercel Pro; start free with AI on (300), no setup fee, still make the $5 Stripe link;
  `<family>.themarshandco.com` approved; unsure whether `FEEDBACK_INBOX_KEY` is saved.
  Runbook: a new "Once, before the first family" section (Pro note, a fresh feedback key
  made with the base64 command and set on his own copy, Google secret check, rehearsal);
  "If you lost the feedback key" shortened to "If you lose the feedback key later";
  section 9 records the current pricing choice. The Google client secret answer is still
  coming from the planning chat. These edits go to Vision pass 2 with the PR 8 wording.
- 2026-11-26 Bryce: the Google client secret is saved in his password manager. The
  runbook's Google secret check and the "missing secret" fallback are removed; the env
  table says to paste it from the password manager.
- 2026-11-30 Fury: PR 8 merged (brycemarsh6/family-hub#166). Merged origin/main (one
  `.avengers/status.md` conflict, both sides kept). Section 5 step 6 and rehearsal check 19
  rewritten to the shipped guide: `GUIDE_WORDS` and `guideStepWords` in
  `src/lib/googleLinkGuide.ts`, auto-open rule `shouldAutoOpenGuide`, button words in
  `src/lib/calendarSyncVocabulary.ts`, wiring in `src/components/SyncedCalendarsList.tsx`.
- 2026-11-30 Vision pass 2: **PASS**, no blockers. Gauntlet after `npx prisma generate`
  (the merge brought new Weekly Planning models): tsc 0, eslint 0, Denver 2698 pass, UTC
  2688 pass + 10 skipped, recordcheck 0 hard failures. Notes taken: the guide opens by
  itself "until a person has linked an account" (not "first tap"); only steps 2 and 3 show
  the address. Note left: main already has a different mission 95
  (`mission-95-weekly-planning-b1-topics.md`); file names differ, so cite this one as
  "family copies PR 10".
