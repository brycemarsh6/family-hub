# STRUCTURE.md — Marshee

Captain's constitution for this repo. It codifies the layout and boundaries
the project already holds (full reasoning in docs/history/claude-md-archive-2026-10-31.md); Captain gates
structural changes against it.
The story behind each rule (why it exists, which mission added it, its
corrections) is in docs/history/structure-rationale.md under the same
section and rule names; a rule here keeps a one-line pointer.
The long single-feature entries under One source of truth continue in
companion files in docs/structure/, one per feature; the text there
binds exactly like this file, and the entry here keeps its headline and
a one-line pointer.

## Layout map

| Path | What lives here | What never lives here |
|---|---|---|
| `src/app/(app)/` | Authenticated routes, wrapped in `AppChrome` (drawer, hamburger, and the wordmark header on `/` and `/login`). `/login` deliberately lives here too and gets no drawer (`AppChrome` is handed no user), rather than moving to a separate layout. `/welcome` keeps the chrome but shows no menu (`hidesMenu` in `src/lib/appChrome.ts`). A server component used by one page only, that reads server-only modules, sits beside that page (the dashboard's `(home)/HabitsWidgetTile.tsx`); a page-private client component may sit there too (`login/LoginForm.tsx`) | Pages needing a genuinely chrome-free root layout; those get their own top-level folder beside `(app)`, as `src/app/share/`, `src/app/privacy/` and `src/app/setup/` do |
| `src/app/privacy/` | The one public static policy page (own root layout, no chrome, indexable) | Anything session-dependent |
| `src/app/share/` | Public token-gated pages (own root layout, no chrome, `noindex`) | Anything session-dependent |
| `src/app/setup/` | A relative's first-run setup page (own root layout like `/privacy`, no chrome, `noindex`; `notFound()` unless `isSetupOpen()`; no `loading.tsx`, so the 404 is a real HTTP 404 and not a 200 with a not-found screen) | A `loading.tsx`; any session read |
| `src/app/api/` | Route Handlers for non-browser clients (e.g. `/api/voice`, `/api/assistant/v1/`), plus **session-gated GET routes for bytes a page cannot inline** (an `<img src>`), where a Server Action cannot serve the response: `/api/feedback/[id]/screenshot` (mission-38) and `/api/slideshow/[id]/image` (mission-57) are the two instances. Such a route calls `getVerifiedUser()` itself, answers 404 to anyone not allowed (the same answer as an unknown id), reads through the domain's one reader, never writes, and is never added to proxy.ts's public lists. It sends `Cache-Control: private, no-store` by default. It may send `private, max-age=31536000, immutable` only when the bytes behind a URL can never change: the id in the path is made by the server, and the stored file is written once with overwrite refused (the slideshow image). That choice accepts that a copy stays in one device's own cache after sign-out or delete, so it is for household photos, never for anything a person reports or edits. Also **browser return routes**, where a third party sends a person's browser back and a Server Action cannot receive the GET: `/api/google/callback` is the one instance (mission-55; rules under "Browser return routes" below). A handler may run its own reads the way a page does — one `Promise.all`, a narrow `select`, shaped by a lib serializer; every write, and any rule the app also applies (a threshold, a bucket, a filter), is a lib call | Logic that belongs in an action or lib — writes and shared rules above all |
| `src/app/actions/` | Server Actions — **every exported action opens with a DAL guard, except `auth.ts`'s `login`/`logout`/`resetPasswordWithRecoveryCode` and `setup.ts`'s `checkSetupLink`/`createFamily`** (`logout` reads the session only to send a device login back to `/settings`; the tablet signs out through `logoutWithAdminPassword`, which is guard form (a) and not part of the exception) — a login action can't require the session it exists to create. The recovery and setup actions are reachable with no session by design: the recovery code and the setup code are their gates, each rechecked, rate limited and refused before any write (`src/lib/recoveryFlow.ts`, `src/lib/setupFlow.ts`); `prisma/setup-attack-smoke.ts` proves it in CI. Two forms, chosen by who can reach the trigger, never by taste (see the guard-form rule below) | Unguarded exports outside those named exceptions; pure logic (goes in lib); hiding a control instead of guarding its action; **type re-exports** (mission-53, A-L3-10: a component takes a type from its lib home, never through a `"use server"` file, because Turbopack dev threw `HabitInput is not defined` on `export type { HabitInput };`. A new one is a BLOCKER; existing debt to fix on the next touch: `groceriesRecipes.ts:35`, `groceriesPutAway.ts:28-33`) |
| `src/proxy.ts` | The Next 16 proxy — redirect-to-login UX, plus the narrow public routes (`/login`, `/privacy`, `/api/voice`, `/api/alexa`, `/api/cron/briefing`, `/api/cron/calendar-pull`, `/api/cron/api-announce`, `/api/google/callback`, `/api/feedback-inbox`, `/api/owner/v1/status`, `/api/owner/v1/accounts`, `/setup` — exact matches) and prefixes (`/share/recipe/`, `/share/cookbook/`, `/api/assistant/v1/`) | A second `middleware.ts` file (won't run under Next 16); treating this as the real auth gate — that's the in-action `getVerifiedSession()` guard, this is only UX |
| `src/lib/` | Pure helpers, `server-only` AI/external-call wrappers (no auth checks of their own — the wrapping Server Action guards), and the auth/db infrastructure itself (`dal.ts`, `session.ts`, `db.ts`) | Anything importing from `app/` or `components/` |
| `src/components/` | Shared client components, flat directory, PascalCase. A client helper (a store or hook, camelCase) lives here only when it must import a component or an action; one that imports only `lib` lives in `src/lib/` (Quick Lists L1 moved `listUndo.ts` there, beside `useUndoBar.ts`) | Server-only logic |
| `src/generated/` | Generated Prisma client — never hand-edited, exempt from all caps | Everything else |
| `prisma/` | Schema, **additive-only** migrations, the Vercel build hook (`migrate-on-production.mjs` — applies migrations to production at release time, and nowhere else, after first refusing a bad `NEXT_PUBLIC_HOUSEHOLD_TIME_ZONE` on every build), the CI-only empty-database checks (`fresh-db-smoke.ts`, and `setup-attack-smoke.ts`, which also refuses a non-empty `User` table and deletes only `LoginAttempt` rows; both refuse any host but localhost), scoped seed/clean scripts, and `bootstrap-*` scripts — interactive, prompt-driven, idempotent (upsert-keyed) creators of *real* household data, which deliberately have **no** clean counterpart | Blanket `deleteMany` seed scripts; any clean/reset script targeting a table that holds real hand-entered household data — the `User` table above all |
| `brand/` | Master brand vectors (`marshee-mark.svg`, `marshee-wordmark.svg`, `marshee-app-icon.svg`) — the source every other brand asset is generated from. Committed so the artwork and the generated files can't silently drift; **never imported by app code** (the components in `src/components/` carry their own copy of the path data, generated from these) | Generated output — the icon PNG/ICO files live in `src/app/` as Next's file conventions require; anything the app imports at build or runtime |
| `public/` | Static files served as is. `public/icons/` holds the manifest's sized PNGs, resized (never redrawn) from `src/app/icon.png` (mission-94) | Anything imported by code; new brand artwork (that is `brand/`) |
| `alexa/` | Alexa skill configuration data (the interaction model), committed so the developer console and the repo can't silently drift. Hand-copied into Amazon's console; never imported by app code | Anything the app imports at build or runtime |
| `docs/` | Runbooks Bryce follows by hand at the top (`new-family-copy.md`, mission 95); `docs/structure/` binding rule companions; `docs/history/` stories | App rules outside `docs/structure/`, session diaries |

## Boundary rules

- **The guarded-action / pure-call split.** Every AI or external-service call
  is a pure `server-only` function in `src/lib/` with *no* auth check, wrapped
  by a Server Action in `src/app/actions/` that calls `getVerifiedSession()`
  first (`voice/parse.ts`, `mealSuggest.ts`, `recipeExtract.ts`,
  `ingredientParse.ts`, `nutritionEstimate.ts` all follow it, each calling
  Anthropic only through `meteredCreate`, mission-92). New calls
  follow the same split — auth lives next to the data, once, in the action.
  For non-browser clients that cannot hold a session, the guard may instead
  be a Route Handler in `src/app/api/` whose own auth check (a shared token,
  a bearer secret, or a platform signature plus skill ID) runs before the
  body is parsed and before any lib call — `/api/voice`, `/api/alexa`,
  `/api/assistant/v1/` (whose gate is the shared `assistantRoute` wrapper;
  its first step is the owner-copy check)
  and `/api/cron/briefing` (mission-48: Vercel's cron, gated by a
  constant-time `Authorization: Bearer ${CRON_SECRET}` check that runs first
  and answers 401 when the secret is missing) are the instances. `/api/feedback-inbox`
  (mission-90) is a further instance: its first line answers 404 unless
  `isOwnerCopy()` and `FEEDBACK_INBOX_KEY` are both set, then
  `inboxKeyMatches` (constant time, in `src/lib/feedbackInbox.ts`) answers
  401 before the body is read. The body is read with a byte cap
  (`FORWARD_BODY_MAX_BYTES`) and parsed only by `parseForwardedFeedback`.
  It is POST only and an exact `PUBLIC_ROUTES` entry. `/api/owner/v1/status`
  and `/api/owner/v1/accounts` (owner console PR A) are GET-only instances
  whose one gate is `supportDoorGate` (`src/lib/ownerSupport/door.ts`; rules:
  docs/structure/owner-support.md). A new cron
  job is its own route under `src/app/api/cron/<job>/`, carries the same
  first-line `CRON_SECRET` check, and gets its own exact entry in
  `PUBLIC_ROUTES`; `/api/cron/` is never a public prefix (A-48-1).
  `src/lib/cronAuth.ts` (`server-only`) is the one `CRON_SECRET` check;
  `/api/cron/briefing`, `/api/cron/calendar-pull` (mission-60) and
  `/api/cron/api-announce` (mission-104) call it first, and a second copy
  of the check is a BLOCKER.
  The invariant is the same either way: the pure `server-only` call carries
  no auth, and exactly one guarded caller does.
  **Domain write modules** (added 2026-10-09, mission-21; Bryce-approved). A
  `server-only` lib module that owns a domain's database writes —
  `pantryWrites.ts` is the first; the Assistant API plan adds
  `groceryWrites.ts`, `putAway.ts`, `recipeWrites.ts`, `mealPlanWrites.ts`,
  `calendarWrites.ts`, `taskWrites.ts` — may have **several guarded
  callers** (a Server Action and an `/api/assistant/v1/` route); "exactly one
  guarded caller" above governs AI/external calls. Each caller carries its
  own gate; the module carries none, never receives a session or role for
  gating, and never calls `revalidatePath` (that stays in the action, per the
  revalidation rule). Once extracted, the module is the **only** home of its
  domain's write rules — the same rule re-implemented in an action or a
  route is a second definition and a BLOCKER. Name it `<domain>Writes.ts`
  (or for its verb, like `putAway.ts`); where an action shares a function's
  name, the action imports it under an alias that names the lower layer:
  `write…` or `…Row(s)` (`setPantryQuantity as writePantryQuantity`,
  `reorderHabits as reorderHabitRows`, `markNudgeSeen as markNudgeSeenRow`
  are the instances). Named aliases only: a namespace import
  (`import * as writes`) is not one of the forms, because
  `writes.deleteReward(` still collides with the action in a search
  (mission-81).
- **Owner-only features check `isOwnerCopy()` first.** `isOwnerCopy()`
  (`src/lib/copyConfig.ts`) is the first step of any feature that belongs
  to Bryce's own copy (a cron route runs its `CRON_SECRET` check first, then
  this). On a relative's copy a route answers 404 (the two cron routes answer
  `{ sent: 0, skipped: "not-owner-copy" }` instead), a page sends the visitor
  to the dashboard, and a menu row does not render. Instances: `/api/voice`, `/api/alexa`,
  `/api/feedback-inbox`, `/api/cron/briefing`, `/api/cron/api-announce`, Weekly Planning
  (`canUseWeeklyPlanning`), and `/api/assistant/v1/` through
  `assistantApiOpen` in `src/lib/assistant/authPolicy.ts`, pinned first in
  the wrapper by `ownerGateViolations` (`src/lib/assistant/routeGate.test.ts`).
  A new owner-only feature without it is a BLOCKER (mission-105). A
  relatives-only feature (the owner support door, `/api/owner/v1/`) is the
  reverse: it refuses on `isOwnerCopy()` first, with the same 404.
- **Browser return routes (mission-55).** A provider that sends a person's
  browser back to Marshee (an OAuth redirect) arrives as a plain GET, so it
  needs a Route Handler at `src/app/api/<provider>/callback/route.ts`.
  `/api/google/callback` is the one instance; another needs its own
  amendment. It is an exact entry in `PUBLIC_ROUTES` only so proxy.ts does
  not bounce the return to `/login`; the route is its own gate. It is GET
  only. Its first lib call is the session guard (`getVerifiedUser()` plus
  `MANAGER_ROLES` or a named role), and a one-time state value from an
  `httpOnly` cookie is then checked in constant time against the query. The
  cookie is cleared before either check, so a state value works once. No
  provider call and no write happens until both checks pass. Provider calls
  and every write are lib calls, with this route as their guarded caller.
  Every outcome is a redirect to one named page carrying only a fixed code;
  a provider's error code is copied only if it matches a strict shape. No
  token, code or provider response is logged or put in a URL. It never calls
  `revalidatePath`: every `(app)` page is dynamic and the return is a full
  page load. Its redirect URI comes only from `src/lib/google/redirectUri.ts`.
  (Added 2026-11-08, mission-55, on Captain's ruling; Bryce approved.) (Story: docs/history/structure-rationale.md, "Browser return routes: the Google instance".)
- **Dependency direction:** `lib` imports from nothing above it (never `app/`
  or `components/`); `components` may import `lib` and `actions`; `actions`
  import `lib` and the db. No cycles, ever.
  A client hook in `src/lib/` that needs a Server Action **receives it as a
  parameter** — a small named type beside the hook
  (`type XFetchers = { … }`) describing only the signature — and the
  component that owns the view imports the action and injects it.
  `useScheduleWindow` / `ScheduleView.tsx` (`ScheduleFetchers`,
  mission-15/C5) and `useScheduleHabitDays` (`fetchHabitDays`, mission-35)
  are the instances. A lib file importing from
  `@/app/actions/` is the same backward arrow as any other lib→app import
  and is a **BLOCKER**; `grep -rn "@/app" src/lib/` must stay empty.
- **Server Actions are public POST endpoints.** Protecting pages (proxy.ts)
  is UX, not security — the `getVerifiedSession()` guard inside each action
  is the real gate. Public routes are added to proxy.ts as exact matches
  (`PUBLIC_ROUTES`; `/setup` is one: its page 404s unless `isSetupOpen()`, the setup code rides after the `#`, and the actions recheck) or — only when a token rides in the path — as *narrow*
  prefixes (`/share/recipe/`, not `/share`); the proxy drills proved the
  sloppy prefix opens real holes. **Amended 2026-10-09 (Bryce-approved,
  mission-21):** one further prefix is permitted **by name**:
  `/api/assistant/v1/`. It is an instance, not a category — any other
  subtree, including `/api/assistant/v2/`, needs its own amendment. What
  justifies it is mechanical and tested: every route file serving under that
  prefix exports only `export const <METHOD> = assistantRoute(...)`, and
  `src/lib/assistant/openapi.test.ts` fails if any exported method there is
  built another way. That test is regex-based and has **known evasions**
  (a string containing `/*` fooling its comment stripper, annotated exports,
  dynamic segments above `v1`) recorded in mission-21's Vision pass 3;
  hardening it with the TypeScript compiler API is mission 22's first
  contract. Until then the rule binds by review as well as by test. A route
  under that prefix that bypasses the wrapper is a BLOCKER — proxy will not
  stop it.
- **No Prisma enums or provider-specific schema features.** TypeScript via
  `constants.ts` enforces vocabularies instead. (Story: docs/history/structure-rationale.md, "No Prisma enums: the provider swap".)
- **Date math is calendar-component math, never milliseconds**, and "what day
  is it" is decided on the client (`useToday.ts`) — or, for a server with no
  browser behind it, zone-explicitly via `householdDate.ts` (see One source
  of truth) — Vercel runs UTC, the
  household runs Mountain.
- **AI picks from our data are grounded by index, never by name-matching** —
  numbered options out, an integer back (the steaks/"tea" lesson).
- **Browser-only reads use `useSyncExternalStore`**, not
  `useState`+`useEffect` (hydration mismatch — lint enforces it).
- **Which guard form an action uses is decided by who can reach its
  trigger, never by taste.**
  **(a) Null-returning** — `getVerifiedSession()` or `getVerifiedUser()`,
  failing with the file's house shape (`{ error }`, void, or the typed
  empty value). **Required for any action a legitimately signed-in user
  can trigger from shipped UI**: those callers render failures inline, so
  a thrown `redirect()` would bounce the browser mid-request. Role checks
  in this form read `MANAGER_ROLES` (or a named role) from
  `constants.ts` — never a hand-rolled role list.
  For a **data-returning** read action the house shape distinguishes
  **refusal** from **emptiness**, chosen **per action, not per file** — a
  file may hold `{ error }` writers and data readers side by side
  (`fetchCalendarEvents` in `actions/calendar.ts`, `fetchTasks` in
  `actions/tasks.ts`). A read action is still a public POST: it treats its
  typed inputs as claims (`Date` instance, not NaN, `end > start`) and
  **bounds any range it will scan with an explicit span cap**, returning
  **`null`** on any refusal rather than throwing — while the type's own
  empty value (`[]` for a list) means the request SUCCEEDED and genuinely
  found nothing. (Story: docs/history/structure-rationale.md, "Guard forms: refusal versus emptiness".) A caller that ignores the distinction is free to; one that needs
  it must be able to make it. That cap is **one
  security number for every endpoint that scans a range**, and its home is
  `src/lib/` (proposed `fetchWindow.ts`: `MAX_FETCH_SPAN_DAYS`,
  `isValidDate`, `isAcceptableFetchWindow`), imported by each action —
  never re-declared per action file, which the `use server`
  no-plain-exports rule would otherwise push you toward. The two existing
  copies are **grandfathered debt to migrate in one contract, not a
  pattern to cite**; a third copy is a BLOCKER.
  (Added 2026-09-04, mission-15, on Captain's ruling; Bryce approved.)
  **(b) Redirecting** — `requireRole(...)`, permitted **only** when every
  export in the file requires the same role *and* the file's only UI
  lives behind a page gated by that same `requireRole`. An authorization
  failure then means the caller doesn't belong on the page at all, and
  the redirect matches the page's own bounce. `users.ts` and
  `usersRoles.ts` behind `/settings/family` are the instances. Internal
  *domain* guards (self-targeting, the last-admin lockout) still return
  the house shape — "you don't belong here" and "you're allowed, but this
  can't happen" are different outcomes.
  **(c) Membership** — the third form, added 2026-09-04 (mission-13/CT1,
  Bryce-approved; written up 2026-09-05). Some actions are reachable by a
  user whose *role* does not permit them but whose *relationship to the
  specific row* does — a kid may complete a task they are genuinely
  assigned to, and nothing else. That check reads the join table for that
  exact row (`assertCanCompleteTask` in `actions/tasks.ts` is the
  reference implementation) and is **not** expressible as a role list, so
  it never lives in `constants.ts`. Two rules bind it. The membership fact
  is read **fresh from the database, never from anything the client
  sent** — a client claim of membership is exactly the forgery the guard
  exists to stop (mission-16/C3b's deactivated-person carve-out is the
  second instance of *this* rule only — see the correction below). And a membership guard
  **narrows, never widens** *as a caller guard*: it may permit a
  role-refused caller for one row, and may never permit anything the role
  gate refuses for a reason other than that row.
  **Corrected 2026-09-05 on Captain's finding, the same day it was
  written:** the C3b citation above is the second instance of the
  **fresh-read discipline**, not of this caller-guard form. C3b relaxes
  which *person ids* may be written to a row whose callers are
  manager-gated either way — a **value** carve-out, and one that widens
  the accepted set — so "narrows, never widens" does not reach it. What
  the two genuinely share, and what generalises, is the shape worth
  naming: a blanket refusal relaxed for **one specific row**, on a fact
  **read fresh from the database**. (Story: docs/history/structure-rationale.md, "Guard forms: the membership form correction".)
  Pages use the redirecting guards (`requireVerifiedUser`,
  `requireRole`), never the null-returning ones. Every `page.tsx` under
  `src/app/(app)/` awaits one of them, imported from `@/lib/dal`, before
  it reads data. The `(app)` layout never redirects: `/login` lives under
  it (a redirect would loop) and layouts don't re-run on navigation.
  `src/lib/pageGuards.test.ts` checks that the awaited guard is there (not
  its position, so keep it ahead of every data read); `login/page.tsx` is the only
  allowlist entry, and a new entry needs its reason written beside it
  (mission-105). Route Handlers for non-browser clients keep their own
  token/signature gates.
- **Hiding UI is never the gate.** A page may compute `canManage`
  server-side (`requireVerifiedUser()` + `MANAGER_ROLES`) and pass a
  **boolean** into client components to omit controls that would only
  refuse — but the action's own check remains the real gate, and
  components never receive role or user objects for gating purposes.
- **A lib module may skip `server-only` only when it is pure over its
  inputs, reads no env var, and holds no secret of its own** — `match.ts`,
  `duplicates.ts`, and `password.ts` are the instances. Sensitive material
  passing *through* such a module (a password, a hash) is the caller's to
  contain; the guarded action or route that calls it is where secrecy
  lives. The `server-only` requirement in the guarded-action rule above is
  written for AI/external-call wrappers, not for pure helpers.
  `db.ts` is the one sanctioned impure exception: it must stay importable
  by the plain-Node scripts in `prisma/`, and a browser import fails
  loudly anyway (PrismaClient refuses to construct in a browser). Any
  **other** lib module that imports `db` must carry `server-only` —
  `dal.ts`, `voice/apply.ts`, `loginRateLimit.ts`, and
  `calendarEventQuery.ts` and `calendarTaskQuery.ts` (mission-49) are the
  instances — `calendarEventQuery.ts` (mission-15/C1) is a
  SELECT-plus-mapper module shaped like `personInfo.ts` but, unlike it,
  runs the query itself, so it carries the guard.
  When a module needs both a testable policy and a database read, split
  it: the pure half gets its own file, free of `db`, `server-only` and env reads and the tests point
  there (`loginRateLimitPolicy.ts` / `loginRateLimit.ts` is the pattern).
  (Story: docs/history/structure-rationale.md, "Skipping server-only: the live database remark".)
- **The DAL's cached `loadSessionUser()` is the one sanctioned sequential
  DB read before a page's `Promise.all`** — auth precedes data by design,
  and `cache()` guarantees at most one user lookup per render pass, shared
  by the layout and the page. Nothing else re-reads the `User` row in a
  request, so this is not the re-fetch anti-pattern the performance notes
  warn about. A read whose input is another read's output (a page loading
  the household people, then their banks and rewards) is a dependency, not
  a waterfall: it runs first, and everything that does not depend on it
  still goes in the one `Promise.all` (mission-81).
- **Matcher strictness is per-consumer, deliberately.** `matchItem` (voice —
  lenient, spoken feedback loop), `searchItems` (search box), `findOverride`
  (shelf life — strict, no feedback loop), `duplicates.ts` (queue — strictest,
  unprompted). Reusing a matcher for a new consumer requires checking whose
  feedback loop it was tuned for, not just its name.
- **Domain subdirectories in `src/lib/` are fine when a pipeline spans
  multiple files** — `src/lib/voice/` (`parse.ts`, `apply.ts`) is the
  precedent. `src/lib/` isn't required to stay flat; it's required to stay
  pure and dependency-direction-correct regardless of depth.
- **Revalidation is per-action-file, private, and duplicated on purpose.**
  Route revalidation (`revalidatePath`) stays inside the `"use server"`
  action file whose writes dirty those routes — usually as a private
  `refresh*Views()` helper, or as inline calls when the paths vary per
  action (`tags.ts`). Either form is fine; what's fixed is where it
  lives. Several files deliberately carry identical path lists: these
  are per-file view declarations, not shared vocabulary, and the
  duplication is the convention rather than a one-source-of-truth
  violation. Two hard limits: a `"use server"` file must never export a
  non-action helper (every export there is a public POST endpoint), and
  route-path revalidation never moves into `src/lib/` (lib holding app
  route strings is a backward dependency in spirit).

## One source of truth

Adding a second definition of any of these is a BLOCKER:

An entry that ends in a pointer to docs/structure/ continues in that
companion file, and the text there is part of this list. Search
STRUCTURE.md and docs/structure/ together for a name, decision number or
amendment id.

- **`src/components/RecipeBody.tsx`** is the only markup for a recipe's
  Ingredients, Instructions and Notes. The share and print pages render
  `RecipeBody` whole; the private detail page places the three exported
  sections itself. A second copy of that markup anywhere is a BLOCKER.
  (Mission-51, A-L5-6.)
- **`src/lib/calendarTaskQuery.ts`** (`server-only`, no auth; mission-49):
  `CALENDAR_TASK_SELECT` and `toCalendarTaskView` in `src/lib/calendarTaskQuery.ts` are the only Task select and `CalendarTaskView` mapper; `getTasksInDueRange`, `getTasksByIds` (mission-75) and `getTodoTasks` (Quick Lists L3; caller `todoRead.ts`) are their readers. The range reader's callers are the Calendar page,
  `fetchTasks` in `actions/tasks.ts` and `loadCalendarWidget`; each keeps
  its own bounds rule and the module takes bounds as given. A second
  `db.task.findMany` that builds a `CalendarTaskView` is a BLOCKER
  (`briefingRead.ts`'s narrow task query and `todoRead.ts`'s `loadTodoCounts`,
  which reads days and people ids, build no view, so they are not one). **Pending (Quick Lists L3, adopt when
  any site is next touched):** the Calendar roster ("active people plus
  anyone on a task", as `CalendarPersonView`) moves to one `server-only`
  reader, `loadTaskRoster()` here (the range variant takes the window). The
  three sites today are `calendar/page.tsx`, `calendar/search/page.tsx` and
  `todoRead.ts`. Not a BLOCKER until it exists; a fourth inline copy after
  that is.
- **The Calendar filter** (mission-78): the predicates are `src/lib/calendarFilter.ts` and nowhere else (rules in `docs/structure/calendar-filter.md`); a second copy is a BLOCKER.
- **The People filters' remembered hidden people** (Habits mission 111, To-do mission 117): the key is built only by `peopleFilterKey` in `src/lib/peopleFilterStore.ts` (rules in `docs/structure/habits-filter.md` and `docs/structure/lists.md`).
- **The Calendar search** (mission-75): the rules (words, prefix match,
  series collapse, upcoming and past, caps) are pure in
  `src/lib/calendarSearch.ts`; the only action is `searchCalendar` in
  `actions/calendarSearch.ts`. It reads slim text rows from
  `getEventSearchRows` / `getTaskSearchRows` and loads full views with
  `getCalendarEventsByIds` / `getTasksByIds`, which reuse each query
  module's one select and mapper. A second search query or a second
  `CalendarEventView` / `CalendarTaskView` select is a BLOCKER.
- **`compareEvents` in `src/lib/scheduleWindow.ts`** is the only order for
  events within a day (start, then id), used by Schedule and the Calendar
  widget. **`formatClockTime` in `calendarDates.ts`** is the only
  browser-local single-time label ("3 PM", "12:30 PM"), on the same
  `clockParts` as `formatTimeRange`; `formatClockDigits` (the same clock
  with no AM or PM, the drag's gutter marker, mission-70) is its one
  sibling on those parts; `formatHouseholdClock` stays the
  server's zone-explicit formatter. (Mission-49.)
- **`DaySectionHeader` in `DaySection.tsx`** is the only weekday-and-date
  day header; DaySection and `CalendarWidgetTile`'s day columns both draw
  it. (Mission-49.)

- **`src/lib/useOptimisticRun.ts` is the only home of the optimistic tap
  wrapper** (clear the error, start a transition, show the change, await the
  action, show `result.error`, catch a network failure with the one exported
  `SAVE_FAILED` message). `run` also takes an optional `onError(message)`, called inside the transition, for a caller that shows the failure somewhere other than under the control (mission-70: the Calendar's Undo bar, which measures the refused block before it glides home). The await half is exported as `settleAction(action, fail, onSuccess?)` so it can be tested without React (`useOptimisticRun.test.ts`); `run` is built on it, so it is the same shape, not a second one. Its one other caller is `settleFaceTap` (`src/lib/tabletFaceTap.ts`, mission 115), which `TabletViewingProvider`'s `choose` calls; its change may be null (Everyone) and it shows the failure in a warn UndoBar and refreshes; any further direct caller is a second shape and a BLOCKER. Every component that taps and saves
  (`HabitTodayList`, `HabitFamilyView`, `HabitStats`, `NudgeCard`,
  `ThisWeekList`, `VisionBoard`, `HabitManager`, `GoalDetail`, `ChoreChart`,
  `VacationCard`, `HabitTileRows` (in `HabitsTile.tsx`, used by both dashboard habit
  tiles) `DashboardWidgetList` (moved over in mission-34), `PlanDayCard` and
  `PlannedTodayCard` (mission-35), `HoursEntryList` (mission-37), `FeedbackList` (mission-38), `TextSizeSetting` (mission-58), `useEventMoves` (mission-70, through `onError`), `RewardActivityList` and `StarAdjustForm` (mission-83), `ListsHome` and `QuickListView` (Quick Lists L1, the warn bar and Undo through `onError` / `onSuccess`), `GroceryList`'s delete (mission-grocery-undo-delete, the same way), `TodoView` (Quick Lists L3: the row's tick stays `useTaskDone`'s and is drawn before `run`; the save goes through `run(null, ...)` with the warn bar through `onError`), `ListTilePanel` and `TodoTilePanel` in `ListsWidgetPanels.tsx` (Quick Lists L4, the same way), `TabletFacesSetting` (mission 114);
  `HoursLogSheet` takes its caller's `run` (typed `RunChange`) and never
  wraps a save itself)
  calls it with the action as a closure, so lib never imports `app/`. A second
  copy of that shape, or the message typed again, is a BLOCKER. Left out on
  purpose, to move over later: `TaskDetailSheet`'s complete and uncomplete, the differently worded saves in `HabitsChoresSettings`,
  `NavModeSetting` and `NudgeButton`, and `GroceryList`'s toggle, quantity
  and edit taps (its own `run`, which shows no failure).

- **`readGrocerySnapshot` in `src/lib/grocerySnapshot.ts`** (pure, tested)
  is the only narrower of a grocery Undo snapshot; `groceryWrites.ts`'s
  `restoreGroceryItem` takes only its output and puts the row back with its
  same id (`createMany` with `skipDuplicates`, so a second Undo does
  nothing). Shopping's Undo bar reuses `showListUndoBar`
  (`src/lib/listUndo.ts`) and `ITEM_DELETED_MESSAGE` / `UNDO`
  (`src/lib/listVocabulary.ts`) rather than a second copy; moving those to a
  shared home is a follow-up once Quick Lists Build 3 has merged. The
  Assistant API's DELETE keeps the plain `deleteGroceryItem` (its undo is the
  audit log). A server file takes `UNDO_FAILED` from `src/lib/undoWords.ts`,
  never from the `"use client"` `useUndoBar.ts`. (mission-grocery-undo-delete.)

- `src/lib/constants.ts` — categories, locations, meal slots, the built-in
  default stores (`STORES`; the household's saved list and its rules are
  `storeList.ts`, below),
  **roles with their display labels and assignability, avatar colors**,
  their icons and order
- **Household settings, the store list, setup and the setup checklist (family copies PRs 4, 6, 7).**
  The rules live in [docs/structure/family-copies.md](docs/structure/family-copies.md). Headline: `householdSettingsRead.ts` is the only reader of `db.householdSettings` and `householdSettingsWrites.ts` the only writer (a second caller in `src/` is a BLOCKER); every store list check uses `householdStores()` and `toStore`, never `STORES`.
- `src/lib/nav.ts`: `NAV_SECTIONS` (+ `NAV_FOOTER_ITEMS`), the only nav list.
  Since mission-38 `NAV_FOOTER_ITEMS` is Settings alone: Profile has no row,
  `activeNavHref` lights Settings for `/profile`, and Settings' top card
  (`SettingsAccountCard`) links to it. **Send feedback is the drawer's one
  non-destination row**: a button drawn by `NavList` (full and compact),
  never an entry in `nav.ts`; the sheet it opens is held once, in
  `AppChrome`. Sign out lives only at the bottom of `/settings`.
  `navLabelForPath(path)` is the only way to turn a saved page path into
  words (the label of the row `activeNavHref` lights, else the raw path); a
  screen that maps paths to page names by itself is a BLOCKER.
  `src/lib/routeRedirects.ts`: `LEGACY_ROUTE_REDIRECTS`, the only redirect
  map; it has **no imports at all**, because `next.config.ts` imports it by
  relative path. `src/lib/navMode.ts`: the only menu-style list.
  `src/lib/textSize.ts`: the only text-size list (`TEXT_SIZES`, labels,
  preview sizes, `TEXT_SIZE_HELP`, `DEFAULT_TEXT_SIZE`, `toTextSize`), no
  imports; `globals.css`'s `data-text-size` block is the only place a size
  becomes a font size (mission-58).
- `src/lib/goalVocabulary.ts` — Plans & Goals' vocabulary: `LIFE_AREAS`,
  `PLAN_KINDS`, `HABIT_PERIODS`, `GOAL_VISIBILITIES`, `GOAL_OWNERSHIPS`,
  `ONGOING_LABEL` (mission-38), `GOAL_BOARD_EMPTY_AREA` (mission-51, the
  wide Goals board's empty-area line), and
  the vision words (`VISION_HORIZONS`, `TOGETHER_BOARD`, `VisionBoardKey`,
  `GOAL_PAGE_VISION_HORIZON`). `LIFE_AREAS` has six areas, in order:
  Spiritual, Health & Wellness, Personal Growth, Relationships & Connections,
  Work & Money, Fun & Adventure. **The `financial` key is permanent even
  though its label is now Work & Money**, because saved goals and visions
  store the key. It
  lives beside `constants.ts`, not in it, because `constants.ts` sits at the
  soft cap (same precedent as `navMode.ts`). `GOAL_OWNERSHIP_LABELS` there is
  the only "Mine" / "Together" wording for a goal's ownership; a habit's
  who-words live in `habitVocabulary.ts` (mission-31). (Added 2026-11-04, mission-27; Bryce
  approved the plan.)
- `src/lib/goals.ts`: `canSee` / `canEdit` / `canLog` are the only goal
  policy. An action, page **or component** comparing a goal's `ownerId` or
  `visibility` itself is a BLOCKER; the display helpers `goalOwnership` /
  `whoseGoal` / `isPrivateGoal` live beside the policy in `goals.ts`.
  (Rules: docs/structure/plans-goals.md, "The goal policy".)
- `src/lib/visions.ts`: the only vision policy. `canEditVision`,
  `visionBoardKey` / `boardOwnerId`, `validateVisionInput`, `visionForGoal`,
  `goalVisionLabel`, `boardHeading`, `boardHint` and `readOnlyEmptyText` live
  there. **A board key compared with a user id or with `TOGETHER_BOARD`
  anywhere outside `visions.ts` is a BLOCKER**; components receive
  `VisionBoardChoice.param` and `VisionBoardData.saveAs` already decided.
  `src/lib/visionsRead.ts` is the only reader of vision rows.
  **Dependency direction:** `visions.ts` takes only the `Viewer` type from
  `goals.ts` (type-only), and `goals.ts` never imports `visions.ts`; both
  take shared words from `goalVocabulary.ts`. That keeps the pair free of an
  import cycle (Captain's pass-1 BLOCKER). (Added 2026-11-04, mission-28;
  Bryce approved the plan.)
- `src/lib/goalPrompts.ts`: the only home of prompt and idea wording
  (`VISION_PROMPTS`, `GOAL_IDEAS`, `PLAN_IDEAS`), mirrored word for word from
  `.avengers/plans/plans-goals-prompts.md`; `goalPrompts.test.ts` reads that
  md file, so **the md is load-bearing for `npm test`** and an edit to either
  side without the other fails `npm test`. `promptsFor(area, horizon)` is the
  only filter: a prompt that names a horizon ("in ten years") shows only on
  that horizon's board. Bryce approves every line of wording before it
  ships. (Added 2026-11-04, mission-28; Bryce approved the plan.)
- `src/lib/habitIdeas.ts`: the only home of Habits & Chores idea wording:
  `HABIT_IDEAS` (per life area) and `CHORE_IDEAS`, each a whole idea (title,
  picture, icon, schedule, days, times, time of day, mode), with `habitIdeasLabel`,
  `CHORE_IDEAS_LABEL`, `LIFE_AREA_HINT`, `LIFE_AREA_HINT_PICK` and
  `findHabitIdea`. It mirrors `.avengers/plans/habits-ideas.md` word for
  word; `habitIdeas.test.ts` reads that md file, so **the md is load-bearing
  for `npm test`** and an edit to either side without the other fails
  `npm test`. Goal and plan ideas stay in `goalPrompts.ts`; a habit or chore
  idea typed anywhere else is a BLOCKER. It sits at the top level of
  `src/lib/`, not in `src/lib/habits/`, because it takes `lifeAreaInfo` from
  `goalVocabulary.ts`, which the engine may not import. **Dependency
  direction:** it imports only `goalVocabulary.ts`, types from
  `habitVocabulary.ts` and the `HabitPictureId` type from
  `habits/habitPictures.ts` (data only, imports nothing), and nothing in
  `src/lib/habits/` imports it. Every idea carries an explicit `picture`. Every
  line of wording is approved before it ships. (Added mission-36.)
- `src/lib/goalsProgress.ts`: windows, counts, progress, pace, `formatMeasure`,
  `parseTypedNumber`; split from `goals.ts` at the test seam. (Added
  2026-11-04, mission-27; Bryce approved the plan.)
- **Plans & Goals scope, recap and check-in history (mission-29).**
  (Rules: docs/structure/plans-goals.md, "Plans & Goals scope, recap and
  check-in history".)
- `src/lib/planItemChanges.ts`: `applyPlanItemChange`, the only optimistic
  reducer for plan items. (Added 2026-11-04, mission-27; Bryce approved the
  plan.)
- `src/lib/habitVocabulary.ts` holds Habits & Chores' vocabulary:
  `HABIT_KINDS`, `HABIT_MODES`, `HABIT_SCHEDULES` with
  `HABIT_SCHEDULE_LABELS` (the habit editor's words), `HABIT_SHARING`,
  `HABIT_LOG_STATUSES`, `TIMES_OF_DAY`, `HABIT_ICONS`, the weekday mask
  (`parseWeekdayMask` / `printWeekdayMask`), `isWeekday` (the one "whole
  number 0 to 6" check), and the `to*` repairers.
  `HABIT_TIMES_LIMITS` (weekly 7, monthly 31) is the one answer to "how many
  times can a period ask for". `schedule.ts` clamps with it and `goals.ts`'s
  `HABIT_TIMES_MAX` derives from it, so a literal 7 or 31 for a habit limit
  anywhere else is a BLOCKER. The file has **no imports**, so any lib file
  may take words from it without risking a cycle. Plan-item period wording
  ("Every day", "a week", "a month") is `PERIOD_LABELS` in
  `goalVocabulary.ts`, beside `HABIT_PERIODS`. These are two different
  vocabularies (`HabitPeriod` on a goal's plan, `HabitSchedule` on a habit)
  and stay apart on purpose. (Added mission-30.)
- `src/lib/habitHoursVocabulary.ts` holds the time habit's vocabulary (the
  Track key stays `"hours"`; the form says "Time"): `HABIT_TRACKS`,
  `PACE_DAYS`, `TIME_UNITS` with `toTimeUnit` (a habit counts in hours or
  minutes, `Habit.timeUnit`; unknown reads as hours, mission 127),
  `TIME_LIMITS` per unit (entry step, grain and chips, goal step and range,
  `paceStep`; `HOURS_LIMITS` is its hours entry), the `toHabitTrack` /
  `toPaceDays` repairers, the hour/hours rule `unitFor`, `HOURS_PHRASES`,
  `checkEntryMinutes` and `checkTimeTarget`, the one check of a weekly goal
  in minutes for its unit (used by `habitInput.ts` and `goals.ts`). Words
  for a minutes habit come from `formatTime` / `timeAWeek` in
  `habitsHours.ts`; `formatHours` is hours-only (it rounds to quarters). It has **no imports**, and sits beside
  `habitVocabulary.ts` (past its soft cap) because new habit words go in a
  new file by concern. Entries live in `HabitTimeEntry`, written only by
  `addHabitTime` / `removeHabitTime` in `habits/habitWrites.ts`. An hours
  habit is stored in one forced shape (weekly, once, `build`, `each`, no
  carry-over), set only by `habitColumns` in `habits/habitRows.ts`. The one
  pace formula is `paceMinutesPerDay` in `habits/hours.ts` (hours left over
  counted days left, rounded up to the unit's `paceStep`); the weeks streak lives in
  the `HabitParticipant` cache and is aged by `hoursStreakAfter`. Screens
  shape hours answers in `src/lib/habitsHours.ts`. (Added mission-37.)
- `src/lib/habits/` is the habit engine, a domain subdirectory under the
  `src/lib/voice/` precedent. (Rules: docs/structure/habits.md, "The habit
  engine".)
- `dayInVacation(day, vacations)` in `habits/schedule.ts`, beside
  `isDayInRange`, is the only "is this day inside one of these vacations"
  test. An inline `vacations.some(...)` or a loop over vacations asking the
  same thing anywhere else is a BLOCKER. Finding *which* vacation holds a
  day (`vacations.find(...)`) is a different question and is not a copy.
  (Added mission-33, on Captain's ruling; the five copies were migrated in
  F3.)
- `calendarDateFromUtcMidnight` in `householdDate.ts`, defined right under
  `utcMidnightInstant`, is the only way to read a stored UTC-midnight day
  column (`HabitLog.day`, vacation days, `anchorWeek`, `streakAsOf`, all-day
  dates) back as a `CalendarDate`. `utcMidnightInstant` is the only way to
  write one. New code that inlines `calendarDateInZone(x, "UTC")` for a
  stored day is a BLOCKER. The four older `goal.targetDate` sites
  grandfathered by mission-30 moved to the helper in mission-38; none
  remain. (Added mission-30; closed mission-38.)
- `householdParticipantIds(client)` in `habits/participantWrites.ts` is the
  one rule for who holds an Everyone habit: every active person who is not a
  shared device login. Callers ask for it with `createHabit`'s
  `participantIds: "household"`, or call it directly to resolve Everyone or
  validate a picked list (mission-31). They never query `User` for participants
  themselves, and an action that filters on `deactivatedAt` or `role` to
  pick habit participants is a BLOCKER. (Added mission-30.)
- `habits/access.ts` is the only habit policy: `canSeeHabit`, `canEditHabit`
  and `canLogFor`. They carry the `Habit` suffix so they never collide with
  `goals.ts`'s `canSee` / `canEdit` in a search or an import. An action,
  page, component or lib module outside `src/lib/habits/` that checks a
  habit's `isPrivate` or participant list itself is a BLOCKER (widened
  mission-36; mission-37 moved the `habitsStatsRead.ts` and
  `habitsFamily.ts` sites into `access.ts` as `othersPrivateHidden` and
  `showsOnFamilyView`; `habitsReportScope.ts` moves at its next touch). The plan-to-habit glue lives in `goals.ts` beside the
  goal policy: `habitInputFromPlan` (a plan item's fields become a Habit's),
  `habitParticipantsFor` (a Mine goal's owner, or the household) and
  `habitCheckTarget` (whose row a tap writes, not permission; `hoursSubject` wraps it for
  an hours plan, so the goal screens log time for the same person a check
  would, never the viewer by default). It is pinned by
  `goalsHabitInput.test.ts`, and nothing outside `goals.ts` maps a goal to a
  habit. (Added mission-30.)
- The "Recompute streaks" door is the admin-only action
  `recomputeAllStreaks` in `src/app/actions/habits.ts`. It wraps the lib
  function of the same name in `streakWrites.ts`, imported as
  `rebuildAllStreaks`; that alias is deliberate, and new action files that
  wrap a same-named lib function do the same. Only `recomputeStreaks`, `recomputePersonStreaks`, `recomputeAllStreaks`
  and `recomputeHabit` in `streakWrites.ts` write `currentStreak`,
  `bestStreak` and `streakAsOf`. `isUniqueViolationError` in
  `src/lib/prismaErrors.ts` is the only Prisma P2002 check (callers:
  `actions/mealPlans.ts` and `actions/visions.ts`; the habit writes have no
  P2002 check of their own); an inline `code === "P2002"` is a BLOCKER.
  (Added mission-30.)
- **One "household people" rule.** "Every active person who is not a device
  login" (`deactivatedAt: null`, `role` not `"device"`) is defined once, in a
  small server-only home, `src/lib/householdPeople.ts`, and both
  `householdParticipantIds` (habits) and `visionsRead.ts`'s board list call
  it. A third inline copy of that filter for "the family" is a BLOCKER. The
  file exists since mission-31 (`HOUSEHOLD_PERSON_WHERE`,
  `loadHouseholdPeople`); pages reach it through a reader such as
  `habitsRead.ts`'s `loadHabitRoster`, or `loadHouseholdPeople` itself (or its
  `countHouseholdPeople` / `loadHouseholdPersonInfos`, mission-94), never
  by composing their own `db.user` query from its constants. An action may
  read ids with `HOUSEHOLD_PERSON_WHERE` to validate a request (the
  `validatedPeople` split). **The household order** (mission-41, Bryce's
  decision 2) is one rule in the same file: placed people by
  `User.familyOrder`, then the unplaced by `createdAt`. `loadHouseholdPeople`
  applies it (the order itself is not exported), so every household list
  (Whole family, habit pickers, vision boards) follows the order an admin
  sets on Manage family; it is never restated as a second `orderBy`.
  `src/lib/householdOrder.ts`'s `isExactHouseholdOrder` (pure) is the only
  "is this a complete household order" check, and
  `src/app/actions/usersOrder.ts`'s `setFamilyOrder` is the only writer of
  `familyOrder`, writing no other `User` column. (Approved by Bryce
  2026-11-05, mission-30, Captain's A8; debt closed mission-31; order added
  mission-41, Captain's A1.)
- **Tablet rules have one home (mission 39, decision 10).**
  `src/lib/tabletRules.ts` is the only home of what the tablet (role
  `"device"`) may do beyond the default for every signed-in login. It holds
  one named, exported, pure check per rule, prefixed `tabletMay...`
  (`tabletMayCompleteAnyTask(role)` is the first), so the later per-login
  permissions page can turn each check into one switch. The file imports only
  from `constants.ts` (no `db`, no `server-only`, nothing from `habits/` or
  another domain policy), so every policy can import it without a cycle. A
  rule that needs a database fact (PR B's parent rule needs the creator's
  role) takes it as a plain argument, read fresh by the caller. Where a domain
  has a lib policy, the policy calls the helper inside its existing check
  (`canEditHabit` / `canChangeChore` in `habits/access.ts`, `canEdit` in
  `goals.ts`); where the guard lives in the action (tasks, calendar), the
  guard calls it. An action or page never calls a `tabletMay...` helper next
  to a domain policy to widen it. From mission 39 PR B on, a **new**
  permission decision that tests `role === "device"` or `isDevice` inline
  outside this file is a BLOCKER. Identity and display tests are not
  permissions and stay where they are (sorting the tablet last, its icon,
  choosing the sign-out sheet, the household people filter); the existing
  device tests are grandfathered and PR B moves each one it rewrites. Code
  calls the role `device`. "Tablet" may name a tablet-only feature (a table,
  an action, a settings page, such as `TabletDashboardLayout` or
  `saveTabletLayout`), but every permission check on the role still goes
  through a `tabletMay...` helper in this file. (Mission 39 PR A, Captain's
  A1; naming loosened by Bryce 2026-12-01 after mission 112.)
- **Tablet permissions and the shared parent PIN gate (mission 113).** `passPinGate` in `src/lib/parentPinGate.ts` (`server-only`) is the only code that turns a gate and a sent PIN into "go ahead" or a `PinRefusal`, for Rewards and the wall tablet alike; `src/lib/tabletGates.ts` (pure, the `rewardGates.ts` pattern) is the only answer to "does the tablet need the PIN here". `TabletSettings` has one reader, `tabletSettingsRead.ts`, and one writer, `tabletSettingsWrites.ts`. A second copy of any of these is a BLOCKER. (Rules: docs/structure/dashboard.md, "Tablet permissions".)
- **Who's viewing lens and faces (mission 114).** `src/lib/tabletLens.ts` (pure) is the only "is this cookie a lens" rule and `dashboardReaders` the only builder of a dashboard loader's viewer for a login plus lens; `src/lib/tabletLensRead.ts` (`server-only`) is the only read of the lens cookie and `loadTabletFaceList` the only "who has a face" read; `setTabletViewing` (`actions/tabletViewing.ts`) is the only writer of the cookie. Under a face, privacy is one explicit rule in each domain policy (`canSeeHabit` for a device actor, `throughTablet` in `goals.ts` and `lists/access.ts`). `tabletFaces.ts` holds `TABLET_FACES_WORDS`; `dashboardAudienceWords.ts` (`dashboardWordsFor`) holds the Customize words by audience. A second copy of any of these is a BLOCKER. (Rules: docs/structure/dashboard.md, "Who's viewing lens" and "Customize words and the view check"; the chrome: docs/structure/layout.md, "Who's viewing".)
- **Habits & Chores PR B homes (mission-31).**
  (Rules: docs/structure/habits.md, "Habits & Chores PR B homes".)
- `formatShortCalendarDate` in `householdDate.ts`: the shared "Nov 3"
  formatter (`MONTH_NAMES` is now exported from `mealPlanDates.ts` for it).
  (Added 2026-11-04, mission-27; Bryce approved the plan.)
- **Winnie notifications (mission-42).** `src/lib/winnieNotify.ts`
  (`server-only`, no auth; callers check the role) is the only code that
  reads `WINNIE_WEBHOOK_URL` / `WINNIE_WEBHOOK_KEY` and the only outbound
  call to Winnie; a second sender is a BLOCKER. The rules (event shape,
  Denver `occurredAt`, which outcomes retry, the 1 s / 3 s schedule, the
  10 s attempt timeout, the one log line) live in pure
  `src/lib/winnieEvents.ts`, tested with a fake fetch; `describeAttempt`
  takes no URL or key so a log line cannot leak them. Its callers are
  `sendWinnieTestEvent` (`actions/winnie.ts`, guard form a, admin only) and
  the cron routes `briefing` (mission-48) and `api-announce` (mission-104),
  each `CRON_SECRET` gated. Like a domain write module it may have
  several guarded callers, each carrying its own gate; it never carries one.
  Event words live only in their builder: `briefing.daily` in `briefing.ts`,
  `api.updated` in `assistant/apiAnnounce.ts`; `connection.test`'s one line
  stays in `actions/winnie.ts`; a new type with more words gets its own pure
  builder. (Added 2026-11-06, mission-42; Bryce approved the plan. Callers
  amended mission-48, A-48-2, Hill approved, and mission-104.)
- **Server fetches of user-supplied URLs (mission-86).**
  `src/lib/safeFetch.ts` (`server-only`, no auth; callers guard) is the only
  way server code fetches an address that came from a person, or one that a
  fetched page or redirect pointed to (recipe link import: blog pages,
  Pinterest pins and their source links, the TikTok oEmbed and page fetches). It checks
  every hop and connects to the exact address its own DNS lookup checked.
  The refusal rules (schemes, ports, logins in the URL, localhost, unsafe
  IPv4 and IPv6 ranges) live only in pure `src/lib/urlSafety.ts`
  (`checkUrl`, `isSafeIpAddress`), tested in `urlSafety.test.ts`. A plain
  `fetch` of such an address, or a second copy of the range list, is a
  BLOCKER. Fixed endpoints the code names itself (Google's APIs, Winnie's
  webhook from env) keep plain `fetch`. (Added 2026-11-26, mission-86, on
  Captain's ruling.)
- **Winnie's morning briefing (mission-48).** `src/lib/briefing.ts` is the
  pure builder (no `db`, env or clock read; callers pass `today` and `now`)
  and the only home of the briefing's words. `src/lib/briefingRead.ts`
  (`server-only`, no auth): `loadBriefingShared` runs the family-wide reads
  once per run (`getCalendarEventsInRange`, plus its own narrow task and
  meal-plan queries matched by `findPlanForWeek` and `slotsForDay`);
  `loadBriefingInput` adds one adult's habits only through `loadTodayPage`,
  so `canSeeHabit` keeps private habits private. `src/lib/briefingSent.ts` (`server-only`, no auth)
  is the only writer of `WinnieBriefingSent`; the claim (insert before send,
  unique `(userId, day)`) is the once-a-day guard. `loadHouseholdAdults` in
  `householdPeople.ts` is the only "who gets a briefing" rule. Their one
  caller outside the briefing modules is the `CRON_SECRET`-gated route. (Added mission-48, A-48-6, Hill
  approved.)
- **Winnie's API announcements (mission-104).**
  `src/lib/assistant/apiAnnounce.ts` is the pure rule and the only home of
  the `api.updated` words (no `db`, env or clock; it takes the registry as
  an argument and never imports `openapi.ts`). A change is a `METHOD /path`
  added or removed, compared as a set; a field change on an existing
  endpoint is not detected on purpose (mission-104 F4). A new Assistant API
  row announces itself on the next daily run: nothing else to update.
  `apiAnnounceBaseline.ts` is read only while no `WinnieApiAnnouncement` row
  exists; never edit it. `src/lib/apiAnnounceSent.ts` (`server-only`, no
  auth, never imports `assistant/`) is the only reader and writer of that
  table; the claim (insert before send, unique `followsId`) is the
  never-twice guard, and a failed send deletes it. Their one caller is
  `src/app/api/cron/api-announce/route.ts` (`CRON_SECRET`, then
  `isOwnerCopy()`). (Added mission-104, on Captain's ruling.)
- **Which household days an event covers** is `eventDayRange` and
  `bucketEventsByDay` (all-day: UTC midnights, end exclusive; timed:
  `[startAt, endAt)` in the household zone), and **which stored plan is a
  week's** is `findPlanForWeek`. All three live today in
  `src/lib/assistant/summary.ts`. A top-level lib module may import these
  pure exports (`briefing.ts` and `briefingRead.ts` do); it never imports
  `assistant/` route machinery (`assistantRoute`, auth, `openapi`). The next
  contract that touches them moves `eventDayRange` and `bucketEventsByDay`
  to a neutral pure `src/lib/householdEvents.ts` and `findPlanForWeek` to
  `src/lib/mealPlanWeek.ts` (the week-matching rule's home), with
  `summary.ts` re-importing them. A second copy of either rule is a BLOCKER.
  (Added mission-48, A-48-4, Hill approved.)
- **Pending (A-48-5, adopt when either site is next touched):** a
  `vacationLabel(through, today)` in `habitVocabulary.ts` becomes the only
  choice between `VACATION_TODAY_LABEL` and `vacationThroughLabel` (the
  last day reads "today"). The two sites that make it today are
  `src/components/HabitTodayList.tsx` (the vacation card) and
  `src/lib/briefing.ts` (the Chores line). Not a BLOCKER until it exists.
- **Send feedback (mission-38, forwarding mission-90).** `feedback.ts` holds
  the rules, `feedbackRead.ts` is the only reader, `feedbackWrites.ts` the
  only insert, and forwarding between copies is `feedbackForward.ts` (pure)
  plus `feedbackInbox.ts` (server-only). (Rules: docs/structure/feedback.md,
  "Send feedback".)
- **Owner support door (owner console PR A).** `src/lib/ownerSupport/` holds
  the read-only answers Bryce's copy asks of a relative's copy: pure rules
  and builders plus `door.ts` (`server-only`: the key check, the rate counter
  and the one gate). Rules: docs/structure/owner-support.md.
- **Meal quick picks: `src/lib/mealPresets.ts`** is the one list of
  `MEAL_PRESETS` ("Leftovers", "Takeout", "Eating out"): the Meal Plan's
  slot sheet shows them and Weekly Planning's prep list skips them. (Added
  mission 98, on Captain's note.)
- **Feedback time labels: `src/lib/feedbackTime.ts`** is the only home of
  `feedbackTimeAgo(createdAt, now)` and `feedbackTimeLabel(createdAt)`
  ("Tue, Nov 3, 11:30 PM"; Weekly Planning's prep list and scheduled list reuse the label through `eventWhenLabel` in `weeklyPlanSchedule.ts`). It imports only `constants.ts`,
  `householdDate.ts` and `mealPlanDates.ts`; day, month and weekday words
  come from those helpers, never from `toLocale*` options. Its clock uses
  `formatHouseholdClock` from `householdDate.ts`. A list that shows "time ago" takes one `now` from
  its server page as a prop, so server and browser print the same words.
  (Added mission-38, on Captain's ruling.)
- **Slideshow photos (mission-57).** (Rules: docs/structure/slideshow.md,
  "Slideshow photos".)
- **Screensaver (mission-62).** (Rules: docs/structure/slideshow.md,
  "Screensaver".)
- **Start page (mission-64).** (Rules: docs/structure/slideshow.md,
  "Start page".)
- `QuantityStepper` (counts by one) and `LadderStepper` (moves along a
  fixed list, shows text it is given) are the only −/+ steppers; a third
  is a BLOCKER. (Added mission-62, on Captain's ruling, Bryce-approved.)
- `src/app/globals.css` — the color tokens
- `src/lib/shelfLife.ts` — the shelf-life vocabulary
- `src/lib/householdDate.ts` — calendar dates for **server** code,
  zone-explicit (`CalendarDate`, never a process-local `Date`;
  `HOUSEHOLD_TIME_ZONE` from constants, the only zone name in app code: it
  reads `NEXT_PUBLIC_HOUSEHOLD_TIME_ZONE`, default Denver, and the Vercel
  build refuses a bad name; mission-88). `mealPlanDates.ts` /
  `calendarDates.ts` remain the browser-local homes. A server-side
  calendar-day helper goes here; a process-local getter in a server path is
  a bug, and a second zone-explicit helper elsewhere is a BLOCKER. (Added
  2026-10-09, mission-21; Bryce-approved.) `startOfTrackingWeek` (the
  Monday week rule, see "The tracking week" below), `storedMealSunday` and
  `startOfMonth` live here too. The wall-clock helpers `wallClockMs`,
  `instantAtWallClock` (which `zoneMidnightInstant` uses) and
  `shiftWallClockInZone` live here, and the browser may import them
  (mission-71; docs/structure/calendar.md, "A repeating series belongs to
  Google"). `formatWeekTitle(weekStart, currentYear)` is
  the dash-free week title ("Nov 1 to 7"), beside `formatShortCalendarDate`.
  `formatWeekdayShortDate(date)` is the only zone-explicit "Sat, Nov 21"
  (from a `CalendarDate`; mission-83: the star history's day labels, and the
  feedback sheet's stamp before its time). `CalendarSearch`'s `dayLabel` is
  its browser-local twin (a `Date`, with the year outside this year).
  `formatLongCalendarDate(date)` is the only zone-explicit "Tuesday,
  November 24" (weekday, long month, day, from a `CalendarDate`), built
  from `mealPlanDates.ts`'s `FULL_DAY_NAMES` and `FULL_MONTH_NAMES`
  (mission-81; the redeem celebration and the screensaver's date line,
  whose `formatScreensaverDate` calls it). `MiniMonth`'s day label is its
  browser-local twin (a `Date`): two homes because their date types
  differ, the `formatWeekRange` precedent.
  `formatWeekRange(weekStart)` in `mealPlanDates.ts` (browser-local `Date`:
  Meal Plan, Schedule, This week, the meal plan sheets) prints the same
  dash-free range ("Nov 1 to 7", "Nov 29 to Dec 5"; mission-52, decision
  268). They are two homes because their date types differ, not their
  spelling; a spelling change changes both. The Calendar's top-bar title is
  a month, not a range (`formatMonthHeading(day, today)` in
  `mealPlanDates.ts`, mission-67), so the old 3 Day range formatter in
  `calendarViewConfig.ts` is gone and no `formatDayRange` is owed. Any other
  range formatter is a BLOCKER. (Added mission-36; reworded mission-52,
  Captain's A-L4-6; debt closed mission-67.)
  `formatHouseholdClock(instant, timeZone, { dropZeroMinutes })` is the repo's only
  household-zone clock formatter: a plain ASCII space before AM/PM and, on
  request, no `:00`. `hourInZone(instant, timeZone)` and
  `minuteOfDayInZone(instant, timeZone)` beside it are the only
  zone-explicit wall-clock readers (server code; browser-local reads stay
  in `calendarDates.ts` / `timelineLayout.ts`). A copy elsewhere is a
  BLOCKER. (A-48-3, Hill
  approved.) (Story: docs/history/structure-rationale.md, "Household date helpers: where the clock formatter came from".)
- `src/lib/password.ts` — `MIN_PASSWORD_LENGTH`, the one answer to "how
  long must my password be", shared by the actions that enforce it and
  the inputs that advertise it
- `src/lib/dashboardWidgets.ts`: `DASHBOARD_WIDGETS`, the only widget registry
  (per kind: label, allowed `sizes`, `defaultSize`, `onTablet`, `styles`, `xlStrip`);
  `DASHBOARD_WIDGET_KINDS` there is the one kind list and the default order (a
  test pins the record to it). The wall tablet's own layout (table
  `TabletDashboardLayout`, written only by `saveTabletLayout`) is ruled
  there too, "Tablet layouts". (Rules: docs/structure/dashboard.md, "The
  widget registry".)
- `brand/` — the logo artwork. The two `Marshee*.tsx` components and the
  `src/app/` icon files are all **generated from** these masters; a
  hand-drawn or re-traced second version of the mark or wordmark is a
  BLOCKER. (An approximation already exists in
  `~/Desktop/marshee_brand_assets/` and is explicitly not a source — its
  mark is missing the M's centre descender despite its README claiming to
  be authoritative.)
- **The tracking week runs Monday to Sunday (mission-99).**
  `startOfTrackingWeek(date)` in `householdDate.ts` is the only "which Monday
  starts this week" rule for server and pure code; `TRACKING_WEEKDAYS` and
  `dateInTrackingWeek` are the only Monday-first weekday order. Weekday
  numbers stay 0 = Sunday everywhere (`dayOfWeek`, the `Habit.weekdays` mask,
  `ChoreWeekOverride.fromWeekday`/`toWeekday`). `mondayOf` in
  `weeklyPlanWeek.ts` is an alias, never a second body; `mondayOf(Date)` in
  `mealPlanDates.ts` is the browser-local twin (two homes because the date
  types differ, the `formatWeekRange` precedent). `storedMealSunday` only
  finds a stored Sunday-keyed `MealPlan` row and its `dayOffset`, never a
  week. Browser `sundayOf` in `mealPlanDates.ts` does the same job, and its
  only other use is the Calendar's Sunday-first grid (`calendarViewConfig.ts`,
  `monthLayout.ts`). A new
  inline Monday offset (`(dayOfWeek(x) + 6) % 7`, `(getDay() + 6) % 7`)
  outside those functions is a BLOCKER. (Added mission-99, on Captain's
  ruling; Bryce has not reviewed this rule yet.)
- **Habits & Chores PR C homes (mission-32).**
  (Rules: docs/structure/habits.md, "Habits & Chores PR C homes".)
- **Habits & Chores PR D homes (mission-33).**
  (Rules: docs/structure/habits.md, "Habits & Chores PR D homes".)
- **Habits & Chores PR E2 homes (mission-35).**
  (Rules: docs/structure/habits.md, "Habits & Chores PR E2 homes".)
- **Habits & Chores PR F homes (mission-36).**
  (Rules: docs/structure/habits.md, "Habits & Chores PR F homes".)
- **Habit pictures (mission-118).** `habits/habitPictures.ts` is the only
  picture list, `habits/pictureFor.ts` the only matcher and "which picture
  shows" rule, `HabitPicture.tsx` the only drawing. A second copy of any of
  these is a BLOCKER.
  (Rules: docs/structure/habits.md, "Habit pictures".)
- **Habits look (mission-119).** `habits/habitLook.ts` is the only
  home of the look vocabulary (layouts, picture sizes, celebration sizes,
  words), the starting looks and `canChangeHabitLook`; `actions/habitLook.ts`'s
  `saveHabitLook` is the only write; `HabitLookItem.tsx` the only Big
  list and Tiles drawing. A second layout or size list, or a second
  save path, is a BLOCKER.
  (Rules: docs/structure/habits.md, "Habits look".)
- **Pictures outside Today and Whole family (mission-123).** Dashboard
  Habits and Chores tiles use the shown person's Picture size through
  `tilePictureSize` (Large drawn as Medium); a face's look is read only by
  `loadHouseholdPersonLook`. A second copy of either is a BLOCKER.
  (Rules: docs/structure/habits.md, "Pictures outside Today and Whole family".)
- **Rewards (missions 79, 81, 82 and 83, `.avengers/plans/rewards-v1.md`; Winnie's reads and writes, missions 84 and 85, `.avengers/plans/winnie-rewards-v1.md`).** Star
  and reward words in `src/lib/rewardVocabulary.ts` (no imports), pure
  rules in `src/lib/rewards/`, named row readers per table
  (`rewardSettingsRead.ts`, `rewardsRead.ts`, `starBankRead.ts`,
  `starHistoryRead.ts`), one write module each (`rewardWrites.ts` for
  Reward, RewardRedemption and RewardSettings, `starAdjustmentWrites.ts`),
  one bank sum and one serializable redeem; since R4 one gate
  (`rewardGates.ts`) for who may do what and whether the parent PIN is
  asked, and the PIN checked only on the server. (Rules:
  docs/structure/rewards.md, "Stars and the star bank" and "The parent
  PIN and wishes"; Winnie's in docs/structure/rewards-winnie.md. Added 2026-11-24 on Captain's ruling; Bryce approved.
  R3 homes 2026-11-25, mission-81; R4 and R5 homes 2026-11-25, missions
  82 and 83.)
- **Weekly Planning** (mission-95): words and the suggested list in
  `src/lib/weeklyPlanVocabulary.ts`, who may use it and every topic rule
  in `src/lib/weeklyPlanAccess.ts` (`canUseWeeklyPlanning` is the only
  gate), one reader `weeklyPlanRead.ts` and one writer
  `weeklyPlanWrites.ts`. A menu row flagged `adultsOnly` in `nav.ts` shows
  only when the layout's one `canUseWeeklyPlanning` boolean is true and is
  never a start page. (Rules: docs/structure/weekly-planning.md; making and
  changing from a step in docs/structure/weekly-planning-make.md.)
- **Quick Lists** (mission-quick-lists-l1-lists): who sees a list and who
  may make it private only in `src/lib/lists/access.ts`, one reader
  `listsRead.ts`, one writer `listWrites.ts` (every write checks the list
  first; hidden and unknown answer the same words). The dashboard tile
  (L4) decides its list only through `resolveTileList`. (Rules:
  docs/structure/lists.md.)
- **The `validatedPeople` decision** — which `User` ids may be **written**
  onto an item. `personInfo.ts` below is the read-side twin of this rule;
  this is the write side, and it is security-relevant for the same reason.
  **Home: `src/lib/`, pure over its inputs** — `(requestedIds, rows, alreadyAssignedIds) -> string | null`,
  with the `db.user.findMany` staying in each action, the same
  policy/DB-read split `loginRateLimitPolicy.ts` already established. That
  placement is not cosmetic: the decision currently lives in a
  `"use server"` file, where the no-plain-exports rule means it **cannot be
  exported and therefore cannot be tested at all** — an authorization
  decision `npm test` structurally cannot reach, which is CV3's
  `VIEW_CONFIG` lesson in a worse form. **The two current copies
  (`actions/tasks.ts`, `actions/calendar.ts`) are grandfathered debt to
  migrate in one contract; a third copy is a BLOCKER.**
  (Added 2026-09-05, mission-16, on Captain's ruling; Bryce approved.) (Story: docs/history/structure-rationale.md, "validatedPeople: what changed its class".)
  A feature's own eligibility check (who may be on this kind of item, such
  as `participantsAllowed` in habits and `validateTopicPeople` in Weekly
  Planning) is a separate rule, not a copy, provided it is pure in
  `src/lib/`, tested, and gets its eligible set from `householdPeople.ts`.
  (Added 2026-11-29, mission 96, on Captain's mission 95 ruling; Bryce approved.)
  **"Code lines" means one thing, and the tool is the definition.**
  `preflight.mjs`'s `lineCounts` is the canonical counter; a report quoting a
  code count states which counter produced it. Its original heuristic did
  **not** recognise `{/* … */}` JSX comments — they open with `{`, so a
  `startsWith("/*")` test never matched — and JSX comments are this repo's
  dominant documentation form in components, so it over-reported code exactly
  where this clause is meant to protect prose. **Fixed 2026-09-06**; a `.tsx`
  code count from an older report is an upper bound.
  (Added 2026-09-06, mission-18, on Captain's finding; Bryce approved.) (Story: docs/history/structure-rationale.md, "Code lines: the JSX-comment counter instance".)
  **A code line is one that is neither blank nor comment-only** —
  `lineCounts` skips blanks, `//`, `*`, `/* … */` and `{/* … */}` blocks. A
  count that **includes** blank lines is a different measurement and must not
  be compared against a cap threshold or another gate's figure.
  (Added 2026-09-09, mission-19, on Captain's pass-2 finding; Bryce approved.) (Story: docs/history/structure-rationale.md, "Code lines: the blank-line counter instance".)
- **The pointer-gesture machine has two definitions; a third copy is a
  BLOCKER.** `src/lib/calendarGesture.ts` decides every calendar touch,
  hold and drag included, and `src/lib/usePagedSwipe.ts` is its only
  driver. (Rules: docs/structure/calendar.md, "The pointer-gesture
  machine".)
- **One small month, one month-panel marker (mission-72).**
  `MiniMonth.tsx` is the only navigation day grid; `data-month-panel` is
  the only page-to-chrome signal for the rail look. (Rules:
  docs/structure/calendar.md, "The small month and the month panel";
  docs/structure/layout.md, "The month panel marker".)
- **An event's time changes through one write path (mission-70).**
  Editing and dragging both save through `afterEventSaved` in
  `src/app/actions/calendar.ts`. (Rules: docs/structure/calendar.md, "One
  write path for an event's time".)
- **A repeating series belongs to Google (mission-71).** "All of them"
  changes the series parent in Google through `moveCalendarSeries`, then
  pulls; never row by row. (Rules: docs/structure/calendar.md, "A
  repeating series belongs to Google".)
- **Reduce motion has one JS reader.** `src/lib/usePrefersReducedMotion.ts`
  (`useSyncExternalStore` over the media query) is how a component asks;
  `globals.css`'s `prefers-reduced-motion` block zeroes CSS transitions.
  `HabitConfetti.tsx`'s direct `matchMedia` read stays on purpose: it
  decides inside an effect on first load, where the hook still returns the
  server's guess (docs/structure/rewards.md). (Proposed 2026-11-10,
  mission-69, Captain; Bryce approved the rule. The HabitConfetti line was
  reworded from "debt, moved to the hook on its next touch" on 2026-12-05,
  mission-122, Fury, for Bryce's review.)
- **The live root font size has one JS reader.** `src/lib/useRootFontPx.ts`
  holds the read (`readRootFontPx`, `<html>`'s computed font size, 16 when
  unreadable) and `useRootFontPx` (`useSyncExternalStore` over attribute
  changes on `<html>` and window resize) is how a component asks.
  `appChrome.ts`'s private read inside `useFloatingButtonMeasure` is debt,
  switched to `readRootFontPx` on its next touch. A third read is a
  BLOCKER. (Proposed 2026-11-11, mission-73, Captain; Bryce approved.)
- **A padded month grid's "today" test has one home.** `monthGridDays`
  (`src/lib/monthLayout.ts`) returns 42 days, up to 12 of them belonging to a
  neighbouring month, so a bare `isSameDay(day, today)` circles today on the
  **wrong month's** grid — DESIGN.md's today-marker rule, and a defect that
  shipped inline in three components before it was found.
  `isTodayCell(day, shownMonth, today)` is that invariant's one home,
  deliberately placed **beside the function that creates the padding**, and all
  three consumers of `monthGridDays` route through it. Its value over three
  inline copies is not brevity: a `.tsx` expression is **unreachable by
  `npm test`**, which is the `VIEW_CONFIG` lesson this document already
  records. **A fourth consumer of `monthGridDays` that writes its own today
  test is a BLOCKER.** An `isSameDay(day, today)` over a week or a
  `columnDays` array is **not** an instance — those grids contain no foreign
  days, and routing them through this would be wrong.
  (Added 2026-09-09, mission-19/F1, on Captain's ruling; Bryce approved.) (Story: docs/history/structure-rationale.md, "Month grid today test: the DESIGN.md prediction".)
- **The hour timeline's scale has one home.** `src/lib/timelineZoom.ts`
  holds `DEFAULT_HOUR_HEIGHT_PX` (48), `MIN_HOUR_HEIGHT_PX` (32),
  `MAX_HOUR_HEIGHT_PX` (192), the zoom maths (clamp, pinch, the whole-day
  floor, the scroll anchor) and the block text rules (`showsTimeLine`,
  `titleFitsFullSize`). `src/lib/useTimelineZoom.ts` is the only reader and
  writer of the remembered zoom (localStorage, keyed per person) and the
  only pinch listener. `TimelineGrid.tsx` turns the live height into
  `pxPerMinute` once and passes it down; markup sees it only as
  `--hour-height` or that passed-down `pxPerMinute`. A second hour-height constant, a component working out its
  own px per minute, or a second pinch listener is a BLOCKER. Its text
  scale and line-fit rules (`zoomTextScale`, `blockTextFit`) live there
  too (mission-73; rules: docs/structure/calendar.md, "The timeline's
  all-day row and zoom text"). (Added 2026-11-10, mission-65, Captain's
  A-65-1; Bryce approved.)
- **Month lane counts have one home.** `PHONE_LANES` (3) and `WIDE_LANES`
  (4) live in `src/lib/monthLayout.ts`. MonthGrid lays each row out once
  with `WIDE_LANES`; the phone's "+N more" is `phoneOverflowByDay` of that
  one layout, which lane slots draw at which width is `laneVisibility`,
  and CSS hides the fourth lane under 48rem. A second `assignLanes` call
  per row, or a lane count written in a component, is a BLOCKER.
  (Mission-46/C2 and F1, Captain's A-L2-2.)
- **Page opt-outs from the app frame are data attributes that the chrome
  reads with `has-[[…]]:`**, never a page reaching into the chrome. Three
  exist: `data-fills-viewport` (the calendar's hour timeline: `<main>` drops
  its bottom padding), `data-fills-width` (Whole family's columns,
  mission-41: from `md` up, `<main>` lifts the 768px cap, shrinks the
  bottom padding to `pb-3` and is exactly one screen tall so only the columns scroll; the
  floating hamburger's row lifts its cap too, so the button lines up) and
  `data-page-width="wide"` (mission-44, below). The
  `AppChrome.tsx` comment above `<main>` lists every attribute; the pages
  that use `data-page-width="wide"` are listed only in "Wide pages" below,
  and the comment points there. A new opt-out adds itself there and here.
  (Mission-41, Captain's A4; mission-51, A-L5-8; mission-52, A-L4-8.)
- **Wide pages (mission-44, the iPad landscape plan).**
  (Rules: docs/structure/layout.md, "Wide pages".)
- **A measured dimension of app chrome** that two or more surfaces position
  against **has one home in `src/lib/`**, and the markup that produces it
  carries a comment naming its dependents. A **runtime measurement** is an
  equal-standing alternative for any one surface; **a second hardcoded copy is
  not.** (Rules: docs/structure/layout.md, "A measured dimension of app
  chrome".)
- `src/lib/personInfo.ts` — `PERSON_SELECT` / `toPersonInfo`, the single
  place a `User` row becomes something a client may see. **This is the
  security-relevant one**: it builds the public shape field by field so a
  `passwordHash` can never ride along, and a second copy is a second
  chance to get that wrong. The edge this rule guards is
  `passwordHash`: a Prisma `select` that names only display fields (`id`,
  `displayName`, `avatarColor`, `role`) and never `passwordHash` — as
  `login/page.tsx`, `dal.ts`, and the calendar page's nested people select
  do — is not a second definition. A second place that *selects*
  `passwordHash` and strips it by hand is. (Clarified 2026-09-02, mission 8.)
- `src/lib/mealPlanDates.ts` — the **local-calendar-date string
  conversions**. `toLocalDateString` is the forward direction
  (`Date` → `"YYYY-MM-DD"`); its inverse belongs beside it. A new private
  copy in a component is a second definition and is a BLOCKER. The
  existing copies (`PantryItemEditSheet.tsx`, `EventDateTimeFields.tsx`,
  `TaskForm.tsx`) are **grandfathered debt to be migrated in one mission,
  not a pattern to cite**.
  (Added 2026-09-04, mission-14, replacing a failed rule — see below.) (Story: docs/history/structure-rationale.md, "Local-date string conversions: why the distinction is load-bearing".)
- `src/lib/mealPlanDates.ts` also owns **month and weekday names — and the
  names are exported.** It already holds `MONTH_NAMES` (short) and
  `FULL_MONTH_NAMES` (long); both were **unexported**, which is the whole
  reason there are now **five** definitions of how to spell a month.
  `calendarViewConfig.ts` (mission-17), `MonthChips.tsx` (mission-18/C3) and
  `YearView.tsx` (mission-18/C4) each wrote a local `Intl.DateTimeFormat`, and
  **each documented in-file that it did so because the canonical array was
  off-boundary or unimportable** — *a boundary satisfied by copying*, which
  the trip-condition rule below already names as instructing rather than
  restraining. (Story: docs/history/structure-rationale.md, "Month and weekday names: the five definitions".) Export the two arrays (or one
  `monthName(date, "short" | "long")` helper) and import them; **the four
  existing copies are grandfathered debt to migrate in one contract, not a
  pattern to cite, and a sixth definition is a BLOCKER.** A caller wanting a
  *different length* is not a new definition — it is an argument to the shared
  one. (Added 2026-09-06, mission-18, on Captain's finding. Related:
  `MONTH_NAME_FORMATTER` is currently defined in **both** `MonthChips.tsx` and
  `YearView.tsx` with the same identifier and different behaviour — `short` vs
  `long` — so a `grep` for it returns two things that are not the same thing.
  The migration closes that too; short of it, rename to
  `SHORT_`/`LONG_MONTH_FORMATTER` at the next touch.) **Update 2026-11-04,
  mission-27:** `MONTH_NAMES` is now exported, and the two mission-27 sites
  (`GoalDetail.tsx` and the goal page) use `formatShortCalendarDate` instead
  of a local formatter; the grandfathered copies count is unchanged.
  **Update 2026-11-10, mission-67:** `calendarViewConfig.ts`'s copy is
  gone; the Calendar title reads `formatMonthHeading(day, today)`, the one
  "month name, year only outside this year" helper, in `mealPlanDates.ts`.
  The remaining grandfathered copies are `MonthChips.tsx` and `YearView.tsx`.
  `MonthChips`'s own "year only outside this year" chip label is the same
  rule in short form; its migration passes a length to the shared helper
  rather than keeping a second copy.
- Shared UI jobs — see DESIGN.md's component vocabulary. A component that
  hand-draws the job of one listed there as "the only" (`ToggleSwitch`,
  `ProgressBar`, the steppers) is a second definition (mission-81).

- **Trip conditions are keyed to DEFINITIONS, never to importer counts.**
  A rule of the form "a third *consumer* forces the extraction" is
  satisfiable by writing a fourth copy, which is precisely the outcome it
  exists to prevent — so it does not restrain, it *instructs*. Count what exists, not what points
  at it. (Added 2026-09-04, mission-14; Bryce approved.) (Story: docs/history/structure-rationale.md, "Trip conditions: the parseLocalDateString story".)

- **A vocabulary widened ahead of its consumers carries exactly one
  reachability gate.** When a union names more members than the app can serve
  — a view with no renderer, a role nobody may be assigned — the answer to
  "which of these is real today" lives in **one total
  `Record<Union, boolean>`**, and every reachability decision (URL/param
  parsing, picker and option lists, deep links, stored preferences) derives
  from that record rather than keeping its own list. **A total record, never a
  `filter` predicate:** the record makes a new member *answer* the question; a
  predicate lets it default silently. Shipping the consumer is then one entry
  flipped in the same commit.
  Instances: `BUILT_VIEWS` → `BUILT_CALENDAR_VIEWS` → `CALENDAR_VIEW_OPTIONS`
  (`src/lib/calendarViewVocabulary.ts`, mission-11/C2). And **`ROLES` →
  `ASSIGNABLE_ROLES` (`src/lib/constants.ts`) is currently the weaker
  predicate form — a new role becomes assignable with no compile error.
  Convert it at the next touch.**
  Where such a record exists, **a new per-member difference goes into it, not
  into an inline `x === "member"` expression beside it** — an inline test with
  a falsy default is the same silent-inheritance hazard the record exists to
  prevent. It is tolerable only while the members it would mislabel are
  unreachable through the gate, so **a member's reachability entry may not
  flip to `true` in a commit that leaves any per-member difference outside a
  total record.** (**All named instances are now closed, and this is worth
  recording rather than deleting: `BUILT_VIEWS` went all-`true` at
  mission-18/C4, so for calendar views this tripwire can never fire again.**
  The clause was collected in full before that happened — `renderer` and
  `CalendarHeader.tsx`'s `pinned` moved into `VIEW_CONFIG` in mission-17/C3;
  `showArrows` and `ownsTodayScroll` followed in mission-18/C5, on Captain's
  ruling that the *last* flip is the last chance to collect the debt at all,
  since waving it through retires the mechanism rather than deferring the
  cleanup. **The clause still binds for any future vocabulary
  widened ahead of its consumers** — `ASSIGNABLE_ROLES` below is the open one.)
  (Added 2026-09-03, mission-11, on Captain's ruling.) (Story: docs/history/structure-rationale.md, "Reachability gate: the closed instances".)
- **A reachability flip carries its assertions with it.** The record exists so
  that "which members are real" is answered in exactly one place — which makes
  the tests pinning today's answer part of that record's contract, not
  incidental collateral. Flipping an entry to `true` therefore lands, in the
  same commit, with every assertion that named the old answer. Those test
  files are **in scope by construction**: a task that forbids them cannot meet
  a "the suite is green" criterion, so a boundary excluding them is wrong
  rather than binding, and a builder that edits them and discloses it has
  obeyed the constitution over the contract. Where an assertion demonstrated
  the *unbuilt* case and no unbuilt member is left to demonstrate it with, a
  clearly-labelled fictional name is the correct substitute — the property
  under test ("a name this build does not know is normalised away") outlives
  the vocabulary's own membership.
  (Added 2026-09-06, mission-18, on Captain's ruling; Bryce approved.) (Story: docs/history/structure-rationale.md, "Reachability flip: the BUILT_VIEWS instance".)
- **Google calendar link (mission-55), copying events to Google
  (mission-56) and bringing them back (mission-60).** (Rules:
  docs/structure/calendar-sync.md, "Google calendar link, copying events to
  Google and bringing them back".)
- **The AI meter (mission-92, family copies PR 5).** `meteredCreate(feature,
  params)` in `src/lib/aiMeter.ts` (`server-only`) is the only place the app
  calls Anthropic; a `new Anthropic()` or `messages.create` anywhere else in
  `src/` is a BLOCKER (`grep -rn "messages.create\|new Anthropic" src` shows
  only `aiMeter.ts`). A new AI feature adds its key to `AI_FEATURES` and its
  label to `AI_FEATURE_LABELS` in the same commit. Prices, the household
  month window, allow / locked / used-up and the percent are pure in
  `src/lib/aiMeterPolicy.ts` (the `loginRateLimitPolicy.ts` split);
  `AI_ALLOWANCE_CENTS` and `STRIPE_PAYMENT_LINK_URL` are read only in
  `aiMeter.ts`, at call time. Every visible word is in `aiMeterVocabulary.ts`.
  A lib function between an action and the call that catches errors rethrows
  `AiAllowanceError` unchanged first; the action returns `aiBlockedResult()`
  from `src/lib/aiBlocked.ts`, and the screen draws `AiAllowanceNotice`. The
  Settings card reads only `src/lib/aiUsageRead.ts`. (Added 2026-11-26,
  mission-92, on Captain's ruling.) (Story: docs/history/structure-rationale.md,
  "The AI meter".)

## File-size caps

- **Both caps are measured in total lines, but a file whose non-comment
  code is well under the cap is not a split candidate — report BOTH counts
  before naming a seam.**
  A seam named on total lines alone can cost a mission for prose.
  (Added 2026-09-05, mission-16, on Captain's ruling; Bryce approved.) (Story: docs/history/structure-rationale.md, "Both caps: the two mission-16 measurements".)
- **The caps govern source files, not documents.** They apply to hand-written
  code under `src/`, `prisma/` (the schema stays exempt) and repo tooling
  scripts. Markdown (`STRUCTURE.md`, `DESIGN.md`, `README.md`, `.avengers/`,
  `docs/`) is outside them: a code-line count of prose measures nothing.
  `CLAUDE.md` keeps the 250-line cap in its own header because it loads on
  every turn. This file's growth is a trend to watch,
  never a BLOCKER. Its provenance stories (instances, corrections, why a
  rule exists) live in `docs/history/structure-rationale.md` under the
  same section and rule names; a rule here keeps its binding text and a
  one-line pointer, and a new rule's story goes straight to that file.
  The pass is due again 200 lines above the count recorded here: 1,676
  before the 2026-11-08 pass (mission-54), 1,583 after; 1,770 before the
  2026-11-09 split (mission-59), 1,064 after. A new One source of truth entry
  for one feature that runs past 15 lines goes in that feature's companion
  file in docs/structure/, with its headline and pointer here. An existing
  entry that a change takes past 15 lines moves to its companion on that
  touch. A feature's first such entry may start a new
  `docs/structure/<feature>.md`. The companions are documents too, so no
  cap applies, but their sizes are a trend to watch, re-measured and
  recorded here at each pass: 2026-11-09 (mission-59) `habits.md` 302,
  `layout.md` 262, `dashboard.md` 89, `calendar-sync.md` 75,
  `plans-goals.md` 68, `slideshow.md` 35; 2026-11-10 (mission-70) `habits.md` 302, `layout.md` 315,
  `calendar-sync.md` 147, `slideshow.md` 101, `dashboard.md` 89,
  `calendar.md` 87, `plans-goals.md` 68; 2026-11-24 (mission-79)
  `rewards.md` 113 (new), `habits.md` 309; 2026-11-25 (mission-81)
  `rewards.md` 193 (was 113; R2 and R3 together), `layout.md` 332, `habits.md` 309; 2026-11-25 (mission-83) `rewards.md` 240 (was 193), `habits.md` 312, `layout.md` 334;
  2026-11-25 (mission-82, after syncing with R5) `rewards.md` 296 (was 240); 2026-11-26 (mission-85) `rewards.md` 300 (was 312 after mission-84; Winnie's rules moved to the new `rewards-winnie.md`), `rewards-winnie.md` 78 (new); 2026-11-26 (mission-90) `feedback.md` 57 (new); 2026-11-26 (mission-94) `family-copies.md` 50 (new), `dashboard.md` 91 (was 89); 2026-11-29 (mission-95) `weekly-planning.md` 64 (new); 2026-11-29 (mission-96) `weekly-planning.md` 125 (was 64); 2026-11-29 (mission-97, after syncing with mission-98) `weekly-planning.md` 213 (was 125); 2026-11-29 (mission-100, after syncing with mission-101) `weekly-planning.md` 350 (was 213); 2026-11-29 (mission-102, after syncing with missions 100 and 101) `weekly-planning.md` 310 (was 350 on main, 401 after the merge; "Making and changing" moved out), `weekly-planning-make.md` 105 (new); 2026-11-30 (mission-quick-lists-l1-lists) `lists.md` 87 (new), `layout.md` 339; 2026-11-30 (mission-quick-lists-l3-todo) `lists.md` 133 (was 87); 2026-11-30 (mission-108, after syncing with L3) `dashboard.md` 90 (was 91), `habits.md` 329 (was 332); 2026-11-30 (mission-109) `lists.md` 176 (was 133), `dashboard.md` 114 (was 90); 2026-12-01 (mission-112) `dashboard.md` 132 (was 114); 2026-12-01 (mission-113) `dashboard.md` 134 (was 132), `slideshow.md` 102 (was 101); 2026-12-02 (mission-114) `dashboard.md` 186 (was 134), `layout.md` 356 (was 339). 2026-12-04 (mission-117) `lists.md` 211 (was 177), `habits.md` 332 (was 329). 2026-12-04 (mission-118) `habits.md` 357 (was 332). 2026-12-04 (mission-119) `habits.md` 395 (was 357). 2026-12-05 (mission-122) `habits.md` 425 (was 422 after mission-120), `rewards.md` 324 (was 306). 2026-12-05 (mission-123) `habits.md` 443 (was 425). 2026-12-06 (mission-125) `dashboard.md` 210 (was 186). 2026-12-06 (mission-126) `dashboard.md` 231 (was 210). (Added
  2026-11-04, mission-27, on Captain's ruling; Bryce approved. Reworded
  2026-11-08, mission-54, Bryce approved. Widened 2026-11-09, mission-59,
  Bryce approved. Widened again 2026-11-09, Captain's mission-59 NOTEs,
  Bryce approved.) (Story: docs/history/structure-rationale.md, "Housekeeping note".)
- **Soft cap: 350 lines** — a NOTE and a split candidate. (Story: docs/history/structure-rationale.md, "Soft cap: the groceries.ts split".)
  Calendar trend (mission-46, A-L2-4): `ScheduleView.tsx` 565 total / ~362 code (mission-78: the Calendar filter, 558 to 566, then 565 once `filterScheduleMonths` moved to `calendarFilter.ts`; mission-75: the task sheet moved to `CalendarTaskSheet.tsx`, 558 / 321 code)
  (was 603; before that 578; mission-72 removed the two-panel wrapper and its small month; mission-74 added the task bar and the optimistic tick, 564 to 586; its override clearing and pruning, 599; pruning only on a task-state change, 603), `CalendarViews.tsx` 533 total / ~270 code (mission-116: the Tablet face read, 530 to 533; mission-78: the Calendar filter wiring, 512 to 530; mission-75: the tick and bar moved to `useTaskDone.ts`, 512 / 245 code) (was 551; before that 502; Month and Year
  paging moved to `PagedPeriodViews.tsx`, mission-69; the drop and Undo bar
  added 8, mission-70; the repeat sheet added 4 more, 494 total / 197
  code, mission-71; the month panel held it at 494, mission-72; the task bar and the optimistic tick took it to 523, their clearing and pruning to 551, mission-74), `useEventMoves.ts` 301 total (mission-71 grew it to 310 / 219 code from 136; the bar state moved out
  to `useUndoBar.ts`, mission-74; its next
  feature moves the series half, `applySeriesShift`, the series save and
  the repeat sheet's props, into `src/lib/useSeriesMove.ts`), `TimelineGrid.tsx` 400 total / about 205
  code (was 471; one page of columns moved to `TimelinePage.tsx`,
  mission-69; drag wiring, mission-70; its height measurement moved to
  `useFillViewportHeight.ts`, mission-72; the all-day open state, hidden
  count and zoom text scale added 25, mission-73; its next feature moves
  the all-day open state, the column-set reset, the toggle and the hidden
  count into `src/lib/useAllDayExpand.ts`), `TimelinePage.tsx` 310 and
  `TimelineDayColumn.tsx` 301 (were 295 and 276, mission-73), `useTimelineDrag.ts` 358 / 275 code (mission-70; 8 over
  the soft cap, a split candidate on its next touch), `usePagedSwipe.ts` 393 / 302 code (was 342; a split
  candidate: its next touch moves the page-turn animation, `springBack`,
  `commit`, `startTurn` and their `transitionend` cleanups, into
  `src/lib/pagedTurn.ts`), `actions/calendar.ts` 463 / 228 code (not a
  split candidate; see docs/structure/calendar.md, "One write path for an
  event's time"), `MonthCell.tsx` 367, `TaskDetailSheet.tsx` 357 (mission-74,
  just over; a split candidate on its next touch), `actions/tasks.ts` 464 (mission-74, was 445; the undo rule
  lives in `src/lib/taskUndoRules.ts`, so it stays out of this file).
  Kitchen trend (mission-52, A-L4-7): `PantryList.tsx` 376 total / about
  300 code (over the soft cap; the next Inventory change extracts the
  search and location chips row), `MealPlanList.tsx` 360 / about 310 code
  (was 281; the next Meal Plan feature moves the wide branch of
  `renderList` into its own component), `RecipeList.tsx` 346 / about 250
  code (was 322 before the rail moved to `RecipeLetterRail.tsx`).
  `groceryWrites.ts` 458 / about 323 code (mission-grocery-undo-delete: the
  Undo delete and restore; was 381 / about 262 after family copies PR 4; not
  a split candidate while its code stays under the cap; its next growth
  moves the Undo pair, `snapshotOf`, `deleteGroceryItemWithSnapshot` and
  `restoreGroceryItem`, into `src/lib/groceryUndoWrites.ts`).
  Quick Lists trend (mission-quick-lists-l1-lists): `QuickListView.tsx`
  reached 381 / 345 code in C3; C5 moved the item reducer to
  `src/lib/lists/listItemChanges.ts` and the saves onto `useOptimisticRun`.
  `listWrites.ts` reached 362 / 304 code; C4 moved the snapshot parser to
  `src/lib/lists/listSnapshot.ts`. Now `QuickListView.tsx` 341 / 309 code
  (next split: the done bar and done pile) and `listWrites.ts` 326 / 269
  code (preflight `lineCounts`). L4 (mission-109): `ListsWidgetPanels.tsx`
  261 / 227 code (both tile panels; next split: the To-do panel into its own
  file).
  `actions/weeklyPlan.ts` 274 total (mission-100 after syncing with mission-101: the link actions moved to `actions/weeklyPlanLinks.ts`, 119, which shares mission-101's `weeklyPlanGuard`; was 355). `WeeklyPlanSession.tsx` 302 (mission-102 after syncing with missions 100 and 101: the Review and Plan boxes' state and saves moved to `src/lib/useWeeklyPlanNotes.ts`, 95; was 354 after the merge, 342 on main), `weekly-planning.md` 310 (mission-102: "Making and changing" moved to the new `weekly-planning-make.md`, 105; was 401 after the merge).
  Forms trend (mission-54, A-L6-13): `GoalForm.tsx` 290 total (mission-100: the Track a number block moved to `GoalFormNumber.tsx`, 93; was 349 / about 308 code), `HabitForm.tsx` 242 (mission-120: the picture picker's open state and in-sheet takeover; mission-100: its state and `toInput` moved to `useHabitFormState.ts`, 171, and When and who to `HabitFormWhenWho.tsx`, 97; was 350 / 296 code), `PlanItemSheet.tsx` 275 (mission-100, was 262), `FeedbackList.tsx`
  119 (holds both layouts; no action).
- **Hard cap: 650 lines** — crossing it needs a written justification in the
  file header, or it's a BLOCKER. `src/generated/` is exempt, and so is
  `prisma/schema.prisma`: a Prisma schema is a single declarative file that
  this project's conventions give no way to split, so its length is a
  trend to watch, never a split candidate.
- Tests are colocated in `src/lib` as `*.test.ts`, run by `npm test`
  (node:test + tsx, no new frameworks).
- **Test files follow the same soft cap**; the split is by module under
  test — one `*.test.ts` per lib module. **When a single module's test file
  reaches the cap, splitting it by concern is permitted.** The file that
  keeps the module's **primary** concern keeps the module's bare name
  (`<module>.test.ts`), so searching for the module still lands on its
  canonical test file; each file that splits off appends the concern it takes
  (`<module><Concern>.test.ts`). Every header names the module it covers and
  points at its siblings by filename. A numbered or generic file (`…2`,
  `…More`, `…Other`) is never the answer. **If a module ever needs a second
  split, name every resulting file for its concern** — the bare name is only
  honest while one file still holds the primary concern; after two splits it
  would sit on whatever was left over, which is the broadest label on the
  narrowest content. Precedents: `calendarDates.test.ts` /
  `calendarDatesFormat.test.ts` (mission-10/C2) and `timelineLayout.test.ts` /
  `timelineLayoutPacking.test.ts` (mission-12/C4).
  (Story: docs/history/structure-rationale.md, "Test files cap: how the concern-split clause was corrected".)
  **When the natural home is already at the cap, a small number of tests may
  be adopted by a sibling module's test file, with a header comment naming
  the module they cover and why they live there. This is a debt marker, not
  a pattern: it means the crowded test file is a split candidate, and the
  split is the real fix.** (Added 2026-09-02, mission 8, on Captain's
  ruling; adoption clause added 2026-09-02, mission 9, on Captain's proposed
  wording, approved by Bryce.)

  Live instances of the adoption clause — keep this list short, and empty it
  by splitting rather than by growing it:
  - (none) (Story: docs/history/structure-rationale.md, "Adoption clause: the emptied instance list".)

- **A lib export with no application caller is dormant, not dead — but it
  must say so.** Keeping one is allowed when a named future consumer
  justifies it; the export carries a comment naming why it is dormant and
  what would revive it, and any function it in turn orphans carries the same
  note at its own definition. **Two consecutive missions with no caller means
  delete it and its tests** — a hypothetical consumer that never arrives is
  not a reason to maintain code. (Added 2026-09-03 on Captain's ruling,
  missions 9–10.) One refinement from its first application: prefer deletion
  outright when the dormant code describes behaviour the app **no longer
  has**, rather than behaviour merely unused — a dormant-export comment would
  then preserve a wrong answer for a future reader, which is the
  overclaiming-comment failure this repo tracks. (Story: docs/history/structure-rationale.md, "Dormant exports: periodWindowEdges".)
- **Built-ahead engines.** When a Bryce-approved multi-PR plan builds a
  pure engine ahead of its screens, its exports may stay dormant until the PR
  the plan names. Each one carries "Dormant until PR X (mission N): <its
  consumer>", and the two-mission clock above starts at mission N, not at
  the mission that wrote it. If mission N ships without calling it, the
  normal rule applies from then on. (Approved by Bryce
  2026-11-05, mission-30, Captain's A7.) (Story: docs/history/structure-rationale.md, "Built-ahead engines: the first instance".)

## Naming

- Components: `PascalCase.tsx`, flat in `src/components/`.
- **A component's `className` prop is only for the caller's spacing and
  placement.** The component keeps its own layout classes (`flex`,
  `items-center`, its own gap) and applies
  `className={\`<its layout> ${className}\`}`; the prop's default holds only
  the spacing or alignment the old single caller used (`mb-4`,
  `mb-6 justify-around`). A caller places a component without restating
  its layout, so the component can change its insides without breaking
  callers. (Mission-51, A-L5-9. Instances: `HabitFilterChips`,
  `DaySectionHeader`, `RecipeActionCircles`.)
- Actions and lib: `camelCase.ts`; action exports are verbs
  (`createRecipe`, `putAway…`).
- A `server-only` lib module that runs a whole multi-step server sequence for an action with no session (setup, recovery) is named `<thing>Flow.ts` and takes the caller's IP as a parameter so a CI script can drive it (mission-91).
- When an action shares its name with a pure helper (not a write module),
  the action takes an `Action` suffix (`addStoreAction`, family copies PR 4).
- Routes follow Next App Router conventions; route groups like `(app)` are
  invisible in URLs.

- **A component file's name must name something the file still exports.**
  Naming a family of exports is fine (`Skeleton.tsx`); naming a **deleted**
  export is not — a `grep` for the filename must not come up empty. Rename in
  the mission that deletes the last matching export, or in the next mission
  that touches the file. (Added 2026-09-03, mission-11.) (Story: docs/history/structure-rationale.md, "Component file name: the first and last instances".)

- **Shared *test* helpers live in `src/lib/testing/`, and that directory is
  exempt from the dormant-export rule** — its tests are its callers, so an
  export with no application caller there is correct rather than dead.
  This exists because `withTimeZone` — the helper that pins a timezone so a
  DST case cannot pass vacuously — reached **four** definitions
  (`scheduleWindow.test.ts`, `scheduleWindowStateRefresh.test.ts`,
  `timelineLayout.test.ts`, `calendarDates.test.ts`), which the
  count-definitions rule above already makes a failure, while the
  constitution offered nowhere to put it. Its home is now `src/lib/testing/withTimeZone.ts` (mission-70; first caller `timelineDrag.test.ts`). **A new copy of a test helper
  that already has a home is a BLOCKER**; the four existing copies are
  grandfathered debt to migrate in one contract.
  ⚠️ **A new directory under `src/lib/` needs its test glob entry in or
  before the commit that adds its first test file, in all three places** — `package.json`'s `test` script and
  both timezone steps in `.github/workflows/ci.yml`. The glob is
  hand-enumerated, not recursive: a missed entry drops those tests from
  `npm test` *and* CI while the suite still reports green at a lower count.
  (Added 2026-09-04, mission-15; Bryce approved. "In or before" replaced
  "in the SAME commit" 2026-10-09, mission-21, Bryce approved: mission-21
  added `src/lib/assistant/*.test.ts` one commit ahead of its first test
  file, which is the safe direction — Node treats an unmatched glob as zero
  files.)

## Danger register (absolute, for every agent)

- **Never `git add -A` or `git add .` while another agent may be writing.**
  Stage by explicit path. A commit that sweeps in a parallel builder's
  in-flight files is not a correctness failure — the tree can still be right —
  but it makes the commit message lie about its contents, and this repo's own
  debugging routinely depends on pinning a worktree or extracting a file at a
  named commit. (Recorded 2026-09-03, mission-10: a documentation commit swept
  seven of a builder's source files plus two throwaway scripts. Removing the
  strays in a follow-up, rather than rewriting a pushed branch, is the right
  remedy.)

- **Local dev uses the Neon `dev` branch — a copy-on-write clone of
  production — as of 2026-09-01.** The production URL lives only in
  Vercel's env vars. `npm run db:seed` / `npm run db:reset` stay forbidden
  by default (they'd wipe the realistic dev copy; a Neon branch reset is
  the sanctioned refresh); test data still goes only through the scoped,
  fingerprint-matched `db:seed-*` / `db:clean-*` scripts. The dev branch
  holds a real snapshot of family data (password hashes included) — writes
  can't reach production, but the data itself is still private.
- **No committed, rerunnable script may create, update, or delete `User`
  rows** — `bootstrap-users.ts` is the one sanctioned exception
  (interactive, upsert-keyed, no clean counterpart). The table holds the
  family's credentials, and this repo's own seed-script history shows
  blanket-clearing scripts outlive the assumptions that made them safe. A
  *fingerprint-scoped* delete is inside this prohibition, not outside it:
  `displayName` carries no `@unique`, so a name-matched `deleteMany` can
  catch a row the script never created, including one that later gained a
  `passwordHash`. A scoped seed that needs people **attaches to existing
  rows** via a narrow `select` read, ordered deterministically (`createdAt`
  then `id`), and exits non-zero naming `npm run db:bootstrap-users` when
  too few exist — `seed-calendar.ts` is the pattern. The only sanctioned
  cleanup of synthetic people is a one-off, by-id deletion of the exact
  rows a mission's own verification created, counts confirmed back to
  baseline. (Amended 2026-09-02, mission 8, on Captain's finding.)
- Migrations are **additive only**; review the SQL before applying.
  **One named exception, added 2026-09-04 (mission-13/CT1,
  Bryce-approved; written up 2026-09-05): a data migration that corrects
  values already written under a convention now known to be wrong.**
  (Story: docs/history/structure-rationale.md, "Migrations additive only: why CT1 needed an exception".) Such a migration must
  change **values only**, never drop or retype a column; be
  **idempotent**, so a partial run and a re-run land in the same place;
  carry its reasoning in the migration file itself; and be **counted
  before and after** against the danger register's baseline. Dropping,
  renaming or narrowing stays forbidden: the production build applies
  migrations while the previous deployment is still serving, so old code
  must keep working against the new schema for the length of that
  window.
- A new/changed Prisma model needs `npx prisma generate` **and a dev-server
  restart** (`db.ts` caches the client on `globalThis`).
- Secrets live in `.env` and Vercel env vars only — never in chat, git or
  a terminal transcript. (Story: docs/history/structure-rationale.md, "Secrets: the FAMILY_PASSWORD correction".) Rotating the **dev**
  `SESSION_SECRET` is the response when a dev cookie leaks into a
  transcript — mission-16 gate round 3 is the recorded instance.
- It's `proxy.ts`, not `middleware.ts` (Next 16) — a middleware.ts won't run.
- Never push without the user; after "done," check
  `git log origin/main..HEAD` — this repo has been bitten three times by
  finished-but-unpushed work.

## Captain's checklist

1. Placement — every new file where the layout map says its kind lives.
2. Size — caps respected; growth trends flagged.
3. Dependency direction — arrows hold; no cycles; the guarded-action split
   intact on any new external call.
4. One source of truth — no second definitions; no copy-pasted shared logic;
   grep STRUCTURE.md and docs/structure/ for every file the diff touches.
5. Naming — consistent with conventions and neighbors.

## Settled decisions — don't relitigate

- **The four accounts-cutover decisions stay settled** (2026-08-28/29;
  written into this document 2026-09-05 on Captain's finding that they
  lived only in CLAUDE.md's prose and not in the constitution agents
  actually gate against — Bryce approved):
  **no auth vendor**, Clerk included — the swap-cheap design was spent,
  not saved; **two tiers with no `kind` column**, because whether someone
  can log in *is* whether `passwordHash` is null, so the two can never
  drift and upgrading a profile to an account is one UPDATE;
  **parents manage, kids participate**; and **device mode is a `role` on
  the same axis**, never a second concept.

- **`PantryItem` / `pantryItemId` keep their internal names** even though the
  UI says "inventory" — renaming means a live-database migration for zero
  user-visible benefit. The gap is deliberate and commented.
- **`Recipe.steps` stays `steps`** though the UI heading says "Instructions."
- **Ingredients/steps are newline-separated text columns**, not structured
  rows. The tripwire stands at 3 of 4 workarounds — a fourth feature needing
  structured ingredients means build it, stop working around it.
- **Per-person accounts** (`session.ts`/`dal.ts`, `getVerifiedUser`,
  `MANAGER_ROLES`, the `User` table, `bootstrap-users.ts`) — shipped
  2026-08-28/29, replacing the single shared family password, which the
  cheap-swap design anticipated. (Story: docs/history/structure-rationale.md, "Per-person accounts: the retired-architecture correction".)
