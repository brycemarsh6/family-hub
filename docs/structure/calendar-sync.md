# STRUCTURE.md companion: Calendar sync

Part of [STRUCTURE.md](../../STRUCTURE.md)'s "One source of truth" list,
cut from it word for word at commit e62056c on 2026-11-09 by mission 59.
Every rule here binds exactly like STRUCTURE.md; a second definition is a
BLOCKER. Each entry continues the headline kept in STRUCTURE.md.

## One source of truth

### Google calendar link, copying events to Google and bringing them back

  `src/lib/calendarSyncVocabulary.ts` (no imports, beside `constants.ts`
  under the `navMode.ts` precedent) is the only home of `SYNC_DIRECTIONS`,
  `ACCOUNT_STATUSES`, `SYNC_FAIL_REASONS`, `SYNC_ROW_STATUSES`, their labels,
  hints and repairers, `isReadOnlyRole` (the only test of whether Google's
  role lets Marshee write to a calendar), the Synced calendars page's words,
  the event form's and detail sheet's sync words, `linkErrorMessage` (the
  only wording for a callback `?error=` code), the pull's words
  (`PULL_WORDS`, `relinkLine`, `fromGoogleLine`, `lastSyncedLine`,
  `alreadySyncedThrough`), and Marshee's "For: ..." line both ways:
  `forLine` writes it and `withoutForLine` is the only code that strips it.
  `src/lib/tokenCryptoCore.ts` is pure, with the key passed in, and
  `src/lib/tokenCrypto.ts` (`server-only`) is the only reader of
  `TOKEN_ENCRYPTION_KEY`; nothing else encrypts or decrypts a stored Google
  token. In `src/lib/google/`, `oauth.ts` (`server-only`, no auth) is the only
  reader of `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and the only caller
  of Google's auth endpoints; `calendarApi.ts` (`server-only`, no auth) is the
  only file that gives the Calendar API a real `fetch`.
  `calendarEventCalls.ts` is pure, takes `fetch` as a parameter (the
  `winnieEvents.ts` shape), holds the event insert, update (a full payload or
  `shiftParentTimes`'s times patch), get, delete, list and `listInstances`
  (each list with its page cap), and is imported only by `calendarApi.ts` and its
  own test. `eventPayload.ts` is pure and is the only mapping of a Marshee
  event to Google's shape and the only builder of a Google event id.
  `eventFromGoogle.ts` is pure and is the only mapping of a Google event back
  to Marshee's fields: `marsheeIdOf` is the only reader of the Marshee id a
  Google event carries back, and `textFromDescription` the only turning of a
  Google HTML description into text. `oauthState.ts`, `idToken.ts`,
  `redirectUri.ts` and `scopes.ts` are pure. `redirectUri.ts` is the only
  builder of the redirect URI, because Google compares it letter by letter
  and the start and return must match; a second copy is a BLOCKER.
  `src/lib/linkedCalendarWrites.ts` (`server-only`, no auth, no
  `revalidatePath`) is the domain write module and the only writer of
  `LinkedAccount` and `LinkedCalendar`, including a calendar's `syncToken`,
  its pull lease (`claimCalendarForPull`, one conditional update) and an
  account's `needs-relink`. Its callers are `actions/linkedCalendars.ts` and
  the callback route, each carrying its own gate, and `calendarEventPull.ts`,
  which runs only under a guarded caller. `src/lib/linkedCalendarsRead.ts`
  (`server-only`, no auth) is the only reader of both tables for pages,
  actions, routes and lib modules, including `loadSyncTargets`,
  `loadPushCalendars`, `loadPullCalendars`, `loadAccountCalendarIds`,
  `loadCalendarPullState`, `loadSeriesCalendar`, `loadSiblingCalendars` and `hasAnyLinkedAccount` (mission-94);
  `loadSyncedCalendarsPage` never selects `encryptedRefreshToken`, and
  `loadRefreshToken` is the one read that decrypts. The exceptions are
  `EVENT_SYNC_SELECT` (a calendar's `name`; the sync row's own
  `linkedCalendarId` is its own column, not a read of `LinkedCalendar`) and `EVENT_SOURCE_SELECT` (a
  source calendar's `id` and `name`) in `calendarEventQuery.ts`, read through
  the relation, and nothing else of those tables; no other file filters or
  selects through a `linkedCalendar` relation. A second reader or writer is a
  BLOCKER (scoped `prisma/` scripts are outside this rule).
  **One link per Google calendar (mission-60, Bryce).** Two `LinkedCalendar`
  rows may share a `googleCalendarId` (a shared calendar linked by two
  people), but only one may be set to anything but "off". `canTurnOn` in
  `calendarSyncRules.ts` is the only home of that rule. `setCalendarDirection`
  in `actions/linkedCalendars.ts` checks it, through `loadSiblingCalendars`,
  before it writes, and any new code that turns a calendar on does the same;
  that action and `loadSyncedCalendarsPage` (`syncedThrough`, shown as
  `alreadySyncedThrough` on a row with no control) only pick which email to
  show. Because of the rule, the pull never reads another link's rows or
  adopts its events: a sibling lookup in the pull is a BLOCKER, and `runPull`'s
  once-per-`googleCalendarId` skip stays only as a guard. A new copy of the
  rule elsewhere is a BLOCKER. When a calendar is switched to "Both ways",
  `setCalendarDirection` hands the switched-off siblings' pulled events and
  sync rows to it through `adoptSiblingPulls` in `linkedCalendarWrites.ts`
  (one transaction; rows are moved, never copied, and `planHandover` picks
  which), so a handover never imports twice. `lastPulledOkAt` is set only by
  `saveSyncToken` and is what "Last synced" shows; `lastPulledAt` is the
  pull lease only. `turnedOnAt` (mission-61) is written only by
  `setCalendarDirection` in `linkedCalendarWrites.ts` (cleared on "off",
  stamped once when turned on), read by that writer itself (to stamp once,
  and returned for `raceWinner`) and by `loadSiblingCalendars`; the pull never
  reads or writes it.
  **The push (mission-56).** `src/lib/calendarSyncRules.ts` is pure (no `db`,
  no env read, no `server-only`) and is the only home of the sync decisions:
  `isPushable`, `startsTicked`, `cleanRequestedIds`, `busyColumn`,
  `tokenFailReason`, `sortedPersonNames`, `planSync` (with the source
  calendar kept and `exceptLinkedCalendarId` left out of create, update and
  remove), `canTurnOn`, `planHandover` and `raceWinner`. `src/lib/calendarSyncPlan.ts` is pure, with its
  Google calls, token source and row writes passed in as parameters, and is
  the only home of the push steps (`syncEventCopies`, `removeAllCopies`) and
  the 409, 412 and 404 handling.
  `src/lib/calendarEventPush.ts` (`server-only`, no auth, no `revalidatePath`)
  binds it to the real database and Google, and makes no decision beyond the
  "not configured" early returns and its guards for a missing row or a caught
  error. It and `calendarEventPull.ts` are the only writers of
  `CalendarEventSync`: the push for copies, the pull for the rows of pulled
  events (scoped `prisma/` scripts are outside this rule). Its guarded callers
  today are `actions/calendar.ts` and `calendarEventPull.ts`; like a domain
  write module it may have more, each carrying its own gate, and any new code
  path that writes a `CalendarEvent` calls it rather than re-implementing it.
  `CalendarEventSync.googleSeriesId` is Google's `recurringEventId` (the
  series parent's id) for a pulled instance of a repeating event, null for
  anything else. Only the pull fills it (`planPull`): on every insert and
  update, and, for a row whose etag is unchanged, through a `seriesFills`
  entry that `writeSeriesFill` in `calendarEventPull.ts` saves as that one
  field on the sync row (never the event, its `updatedAt` or the etag). A
  fill never counts as a change, and a failed fill leaves the sync token
  unsaved so the next pull tries again. A handover (`adoptSiblingPulls`)
  moves it with its row. The push never reads or writes it. Besides the
  pull itself (`loadKnown` in `calendarEventPull.ts`, so `planPull` can tell
  when a fill is due), its readers are `EVENT_SYNC_SELECT`, only for `toCalendarEventView`'s `seriesId`
  (`toEventSyncViews` leaves it out), and `moveCalendarSeries` (rules:
  docs/structure/calendar.md, "A repeating series belongs to Google").
  Mission 71 added it (the migration also cleared the "Both ways" sync
  tokens so one full pull backfills old rows).
  `exceptLinkedCalendarId` is passed only by `calendarEventPull.ts`: its
  push out, with the event's source calendar, so Google's original is never
  patched with Marshee's fields; its delete (`writeDelete(del, calendarId)`,
  also used by the series move's cleanup through `deletePulledEvent`), with
  the pulled calendar, whose copy Google already removed; and
  `removePulledEvents`, with each event's source calendar, whose copy is
  Google's own. A push back (Marshee won) passes none.
  **The pull (mission-60).** `src/lib/calendarSyncPull.ts` is pure (no `db`,
  no network, no clock: `now` is passed in) and is the only home of the pull
  decisions: `planPull` (inserts, updates, deletes, conflicts, skipped Google
  kinds, `pushOut`) and `PULL_SKIP_REASONS`. `src/lib/calendarPullRun.ts` is
  pure, with every database and Google call injected (`PullRunDeps`); it holds
  the steps in order, `PULL_WINDOW_DAYS`, `PULL_LEASE_MS`,
  `PULL_FORCE_LEASE_MS`, the once-per-Google-calendar guard and the
  `onlyCalendarId` and `ignoreLease` options, passed only by the series move
  (`ignoreLease` claims the lease whatever its stamp, and still stamps it),
  and never
  logs or returns a token. `src/lib/calendarEventPull.ts` (`server-only`, no
  auth, no `revalidatePath`) binds it to the database and Google, makes no
  decision, and through `pullCalendars`, `removePulledEvents` and
  `deletePulledEvent` (the pull's own delete, for the series move's cleanup)
  is the only writer of pulled events (a `CalendarEvent` with `sourceLinkedCalendarId`).
  Its guarded callers are `actions/calendarPull.ts`,
  `api/cron/calendar-pull/route.ts`, the unlink in `actions/linkedCalendars.ts`
  the callback route and `actions/calendarSeries.ts` (which also uses its
  `getAccountAccessToken`, the pull's own token step, so a revoked grant
  marks the account the same way); it may have more, each carrying its own gate. A
  copy of a pull decision (`planSeriesCleanup` in `calendarSeriesRules.ts`
  is the series move's own decision, not a copy), a second writer of pulled events, or a token in a
  log or an answer is a BLOCKER.
  `EVENT_SYNC_SELECT`, `EVENT_TICKED_SYNC_SELECT` (the edit form's ticks:
  `linkedCalendarId` only, never a `removing` row), `EVENT_SOURCE_SELECT` and
  `toEventSyncViews` in `calendarEventQuery.ts` are the only sync-row and
  source selects and view mapping for screens;
  `CalendarEventSyncView` is built field by field and never carries a Google
  id, an etag or `previousJson`. A second writer, a second view mapping or a
  copy of a push decision is a BLOCKER.
  **Dependency direction:** `src/lib/google/` imports only its own files, node
  built-ins and the pure `constants.ts`, `householdDate.ts` and
  `calendarSyncVocabulary.ts`, never `db`, `tokenCrypto.ts` or a `*Read` or
  `*Writes` module; a token reaches it as an argument.
  `calendarSyncRules.ts` imports only the vocabulary. `calendarSyncPlan.ts`
  and `calendarSyncPull.ts` import only the pure files of `src/lib/google/`,
  `calendarSyncRules.ts` and the vocabulary; `calendarPullRun.ts` imports only
  `calendarSyncPull.ts` and `google/types.ts`. None of these imports `db`, a
  `*Read` or `*Writes` module or a `server-only` file.
  `calendarSeriesRules.ts` imports only `householdDate.ts`,
  `calendarMoveRules.ts` and `google/types.ts`; `calendarSeriesMove.ts` only
  `calendarSeriesRules.ts`, `calendarPullRun.ts`, and types from
  `calendarSyncPull.ts` and `google/types.ts`. Neither imports `db`, a `*Read`
  or `*Writes` module or a `server-only` file.
  `linkedCalendarsRead.ts` may import `calendarSyncRules.ts` and types from
  `calendarPullRun.ts`, never the reverse. `calendarEventPush.ts` is imported
  only by Server Actions and `calendarEventPull.ts`; `calendarEventPull.ts`
  only by Server Actions, the cron route and the callback route. Shared fakes
  for these tests live in `src/lib/testing/` (`calendarSyncPlanHarness.ts`
  for the push plan, `calendarPullRunHarness.ts` for the pull run).
  `src/lib/google/*.test.ts` is in `package.json`'s test script and both CI
  timezone steps.
  **Syncing without a button (mission-75, Bryce).** There is no Refresh
  button anywhere. `src/lib/autoPullRules.ts` is pure (clock and visibility
  passed in) and the only home of `AUTO_PULL_EVERY_MS` (5 minutes, the
  server's own unforced lease), `TABLET_TOUCH_WINDOW_MS` (10 minutes),
  `shouldTimerPull` (never hidden; the Tablet only if touched inside the
  window) and `shouldTouchPull` (the Tablet, after a full quiet window).
  `CalendarAutoPull.tsx` holds the only automatic pulls: `CalendarPullProvider`
  (Calendar page) and `useOpenPull` (the widget, once on mount). The provider
  pulls unforced, one at a time, on mount, when the page becomes visible,
  on the timer (stopped while hidden) and on a Tablet touch after the
  window, and refreshes the page only when something changed. A second
  timer or focus listener that calls `pullGoogleEvents` is a BLOCKER. The
  only forced pull is `SyncNowButton` on `/settings/calendars` (parents and
  admins; shown when Google is set up and some "Both ways" calendar sits on an account that still works, with "Last synced" from
  the newest `lastPulledOkAt` of those).
  (Added 2026-11-08, mission-55, on Captain's ruling; Bryce approved. Widened
  2026-11-09, mission-56, on Captain's ruling; Bryce approved. Widened
  2026-11-09, mission-60, on Captain's ruling; Bryce approved. Widened
  2026-11-09, mission-61, on Captain's ruling; for Bryce to review.) (Story:
  docs/history/structure-rationale.md, "One link per Google calendar".)

The Google link guide (mission-93, family copies PR 8) is the one carve-out
from the Synced calendars page's words: `src/lib/googleLinkGuide.ts` (pure,
no imports) is the only home of the guide sheet's words, including the page's
"How linking works" button and the "Step N of M" line, of `guideAddress` (the
only turning of a Host header into the name the guide shows; it never builds
an origin or a redirect URI, which stay `redirectUri.ts`'s) and of
`shouldAutoOpenGuide`. `GoogleLinkGuideSheet.tsx` and
`GoogleLinkGuidePictures.tsx` hold no words of their own. A guide word in
`calendarSyncVocabulary.ts` or in a component is a BLOCKER. (Added
2026-11-26, mission-93, on Captain's ruling.)
