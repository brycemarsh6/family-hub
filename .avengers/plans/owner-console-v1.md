# Owner console: helping every family from Bryce's own Marshee

Status: **screens approved by Bryce** (2026-11-30). Nothing is built.
Mock: `.avengers/mocks/owner-console-v1-mock.html`.

## Context

Family copies (`.avengers/plans/family-copies-v1.md`) are all merged: each
relative's family gets a private copy with its own address, database and
secrets. What is missing is a way for Bryce to look after those copies
without opening Claude Code. Today, three ordinary support jobs need a code
chat or a Vercel setting:

1. A family loses both their admin password and their recovery code.
2. Switching a family's AI on, off or to a different allowance
   (`AI_ALLOWANCE_CENTS` is a Vercel setting, changed by hand, then a redeploy).
3. Seeing whether each copy is up, set up, on the latest version and how much
   AI it has spent.

Big apps solve this with an "admin console": private screens only the company
can open. They usually keep every customer in one shared database. Marshee
chose separate copies for privacy, so its console works differently: Bryce's
copy asks each family's copy a few fixed questions over a locked door.

**Decided with Bryce (2026-11-30):**

- Build the console **before** the soft launch.
- **Privacy line: accounts only, never family data.** Bryce can see that a
  family's accounts exist and help with sign-in. He can never see their
  calendar, pantry, recipes, lists, goals, habits or photos. The door has no
  way to ask for those, so this is a fact of the code, not a promise.
- The practice run (dress rehearsal) goes ahead now; it does not wait for this.
- This chat stays the parent chat. Each PR gets its own chat and branch.

## How it works

Two halves, both in the same codebase:

**The support door (in every relative's copy).** A small private API at
`/api/owner/v1/`. It answers only when all of these are true: the copy is
not Bryce's (`isOwnerCopy()` is false), the copy has an `OWNER_SUPPORT_KEY`
setting of at least 32 characters, and the request carries that key. Anything
else gets a plain 404 or 401 before any work happens, the same order of
checks as `/api/feedback-inbox`. It is rate limited and every request that
changes something is written to a support log the family can read.

**The console (in Bryce's copy only).** New screens under
`/settings/families`, for admins on the owner copy. Bryce's copy keeps a
short list of families (name, web address, that family's key stored
encrypted with the existing `TOKEN_ENCRYPTION_KEY`, the same way Google
tokens are stored). When Bryce opens the console, his server asks each
family's door for its status. Keys never reach his phone's browser.

Each family gets its **own** key, so one leaked key opens one door, not all
of them.

### What the door can answer (and nothing else)

| Request | What comes back |
|---|---|
| `GET /status` | Family name, app version (the build's commit), whether setup is finished and when, the day of the last sign-in, AI spend this month and the allowance, how many Google calendars are linked (a count only), counts of adults and kids |
| `GET /accounts` | The adults: name, role, whether they have a password, whether they are turned off, day of last sign-in. Kids as a count (see question 3) |
| `POST /recovery-code` | Makes a fresh recovery code for the family and returns it once. The old code stops working |
| `POST /ai-allowance` | Sets the family's monthly AI allowance (0 means AI is locked) |
| `GET /support-log` | The list of changes Bryce has made through the door |

There is deliberately no request that returns events, items, recipes, photos,
feedback text or anything a family typed.

### Lost password: a new recovery code, not a new password

Bryce taps "New recovery code" for a family. The console shows the code once.
He texts or reads it to the family. They use the existing "Forgot password?"
screen to choose their own new password. Bryce never knows anyone's password,
and no new screens are needed on the family's side.

### AI switch

The allowance moves from a Vercel setting into the family's own database
(`HouseholdSettings.aiAllowanceCents`, a new optional column). If the column
is empty the copy keeps using `AI_ALLOWANCE_CENTS`, so nothing changes for
existing copies until Bryce uses the switch. A change takes effect on the
family's next AI request, with no redeploy.

### What the family sees

A "Support" card in their Settings (admins): one line explaining that Bryce
can help with sign-in and AI but cannot see their family's information, and
a log of every change he made, with the date.

## Data changes (all additive)

- `HouseholdSettings.aiAllowanceCents Int?`
- New table `OwnerSupportLog` (action, detail, createdAt): written in the
  family's copy by the door.
- New table `FamilyCopy` (name, baseUrl, keyCiphertext, note, archivedAt,
  createdAt): used in Bryce's copy only; it stays empty everywhere else.

## The builds (one PR each, one chat each, through `/avengers`)

**PR A. The support door, read-only.** `src/lib/ownerSupport/` (pure rules
and tests: key check, rate limit, what each answer may contain) and
`src/app/api/owner/v1/status` and `/accounts`. Exact entries in
`src/proxy.ts`. A test that fails if the door's answers ever include a field
outside the allowed list. The new test folder goes into the `package.json`
test glob in the same commit. No screens.

**PR B. The console.** Migration for `FamilyCopy`. `/settings/families`
(list) and `/settings/families/[id]` (one family), admin and owner copy only;
a real 404 anywhere else. Add, rename and archive a family. Server-side calls
through `safeFetch` with a short timeout, so one family that is down shows as
"Not answering" and never blocks the page. **Bryce signs off the screens
(mock first).**

**PR C. Actions and the family's log.** Migrations for `aiAllowanceCents`
and `OwnerSupportLog`. Door: `POST /recovery-code`, `POST /ai-allowance`,
`GET /support-log`. Console buttons for both. The "Support" card in the
family's Settings. `meteredCreate` reads the saved allowance first. Runbook
(`docs/new-family-copy.md`) gains the `OWNER_SUPPORT_KEY` step and "add the
family in your console"; the dress rehearsal list gains console checks.
**Bryce signs off the wording.**

**PR D. Announcements** (Bryce, 2026-11-30: "yes lets go"). Bryce writes
one short message in the console and sends it to all families or to one.
Door: `POST /announcement`. New additive table `Announcement` in the
family's copy, plus a per-person "closed it" record. Decided:

- It shows as a card at the top of the dashboard with an X to close it.
- **Adults only.** Kids and the Tablet login never see it.
- It stays until each person closes it, or 14 days, whichever comes first.
- Up to 280 characters, plus an optional link (`https` only).
- One way: no replies. Send feedback is how families talk back.
- Each send is written to the family's Support log.

**Bryce signs off the screens (mock first):** the compose screen in the
console and the card on the family's dashboard.

Each PR is invisible on Bryce's live copy until used, and the door does not
exist on a family's copy until that copy has its key.

## Security notes for the builders

- The door is the most powerful public address in the app. Same discipline
  as `/api/feedback-inbox`: refuse in order (not this copy, no key, wrong
  key, too many requests, bad body), constant-time key check, capped body,
  no key or code ever logged.
- Recovery codes are returned once and stored hashed, as today.
- The console's actions are Server Actions that call `requireRole("admin")`
  and `isOwnerCopy()` themselves.
- `baseUrl` must be `https` and is fetched with `safeFetch` (no private
  addresses, no redirects followed).
- Attack checks for the gates: wrong key, right key on Bryce's copy (404),
  another family's key, a replayed request after the limit, a body over the
  cap, and a console request from a parent (not admin) login.

## Not in this plan

- Creating a new copy from the console. That stays the 15-minute runbook; it
  would need powerful Vercel and Neon keys inside the app.
- Reading or editing any family content, ever.
- Email password reset, and signing a family's other devices out.
  Candidates for a later plan.
- The security review's open items 3 and 5 (sign out other devices after a
  password change; stale README and AGENTS.md lines). Tracked here so they
  are not lost; they are separate small PRs.

## Verification

- Every PR: Gauntlet green, `npm test` plus the direct `TZ=UTC` run from
  AGENTS.md, Vision and Captain gates, Strange for anything visible.
- After PR C: on the rehearsal copy, do each job from Bryce's phone: see the
  family in the list, make a new recovery code and reset with it, switch AI
  off and on, and read the log in the family's Settings.

## Screen decisions (Bryce, 2026-11-30: "All of those look great")

All seven mock questions were approved as recommended:

1. A "Families" row in the owner's Settings opens a list with status pills:
   All good, Needs update, Not set up yet, Not answering.
2. One family's page has three cards: Status, AI, Accounts. "Last used"
   shows the day only, never a time.
3. Adults show by name and role. Kids show as a count only.
4. Lost password: Bryce makes a new recovery code; the family picks their
   own password. Never a temporary password.
5. The family's Settings gets a "Support" card with the promise and a log
   of every change. No off switch.
6. AI allowance is four taps: Off, $3, $5, $10 a month.
7. Add a family: name, web address, support key, optional note.
