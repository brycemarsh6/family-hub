# Owner support door

Owner console PR A. A locked, read-only API in a relative's copy that Bryce's
copy calls: `GET /api/owner/v1/status` and `GET /api/owner/v1/accounts`.
Accounts only, never family data.

## Rules

- **Homes.** `src/lib/ownerSupport/rules.ts` (key length, refusal order, rate
  window, household-zone day) and `answers.ts` (the two answers and their
  allowed field lists) are pure: no database, env read or Next import.
  `door.ts` is `server-only`.
- **The only key check** is `supportKeyMatches` in `door.ts`: constant time,
  against `OWNER_SUPPORT_KEY`, read at call time. The key and the header are
  never logged. A second check, or a second reader of the key, is a BLOCKER.
- **The only gate** is `supportDoorGate` in `door.ts`, called first by both
  routes. The order lives once in `refusalStatus`: 404 on Bryce's copy or with
  no key (or one under 32 characters), 401 for a missing or wrong key, 429 over
  the limit, then the loader. The gate does no database work. Refusals have
  empty bodies.
- **The routes** are GET only, exact `PUBLIC_ROUTES` entries (never a prefix),
  and send `Cache-Control: no-store`.
- **Privacy line.** The builders copy fields one by one and never spread an
  input. `answers.test.ts` pins every answer's keys to the allowed lists. No
  ids, emails or hashes ever. A new field needs the list, the builder and the
  test changed together.
- **Reads** go through each table's owning reader: `householdSettingsRead.ts`,
  `loginRateLimit.ts` (`newestSuccessfulSignIns`, read only),
  `linkedCalendarsRead.ts`. The password hash becomes a yes or no inside the
  loader and goes no further.
- **The family label** is `familyName(savedFamilyName() ?? FAMILY_NAME)` in
  `loadStatusAnswer`, the same expression `sendFeedback`'s `after()` uses
  (docs/structure/feedback.md).

## Two honest limits

- **Last sign-in can be unknown.** There is no last-sign-in column. The only
  record is `LoginAttempt` success rows, and every successful sign-in deletes
  rows older than 24 hours. The household's newest success always survives, so
  `status.lastSignInDay` is right. One adult's newest success can be swept by
  someone else's sign-in a day later: their `lastSignInDay` is then null, which
  means "not known". A durable per-person day needs an additive column (a later PR).
- **The rate limit is per instance.** 30 requests per rolling 60 seconds across
  both routes, counted in memory, and only for requests that passed the key
  check. Vercel can run several instances, so the real ceiling is 30 per
  instance. A durable limit needs a table (a later PR).
