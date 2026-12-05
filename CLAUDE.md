@AGENTS.md

# Marshee: project context

This file loads automatically at the start of every session, so it stays short.
It's written for two readers: Bryce (a beginner, learning to code through this
project) and the next Claude session. Plain English, no assumed background.

## Rules for this file

- **The test for every line:** add it only if a chat would make a real
  mistake without it. History, status and anything already in the code or
  a mission file does not belong here.
- **Hard cap: 250 lines.** Run `wc -l CLAUDE.md` before every commit that
  touches it. Over the cap means cut first, then add. (It reached 523 lines
  by 2026-11-08 because mission write-ups piled up here; this is the second
  slimming, the first was PR #31.)
- **Only facts that stay true for weeks belong here:** what the app is, how
  we work, decisions already made, design headlines, what's built in one or
  two lines per feature.
- **Where everything else goes:**
  - A mission merged: its own file in `.avengers/missions/` (the Delivery
    section). Decision numbers, Hill's calls, gate results, branch names,
    commit hashes and PR numbers live there, **never here**.
  - Phone tests for Bryce, things waiting on him, open follow-ups:
    [.avengers/status.md](.avengers/status.md).
  - Stories and old reasoning: `docs/history/`.
- **No session diaries.** Current status (bottom of this file) lists only
  work that is not merged yet. When your PR merges, delete your line. Never
  add "passed its gates" or "merged as PR #N" lines.
- **Danger rules live in [AGENTS.md](AGENTS.md)** (imported above), design rules
  in [DESIGN.md](DESIGN.md), structure rules in [STRUCTURE.md](STRUCTURE.md).
  Don't copy them here; link to them.
- Older archives, word for word: `docs/history/claude-md-archive-2026-10-31.md`
  and `docs/history/claude-md-archive-2026-11-08.md`.

## What this is

Marshee is a private web app for one family. It's a home base for what a family
usually tracks across sticky notes, group texts and separate apps: calendar,
groceries, pantry, recipes, meal planning, and later chores, profiles, photos
and habits. It runs on phones, laptops and a kitchen wall tablet, so everything
is **touch-first**: big tap targets, +/− steppers instead of typing numbers.

It's built in small, understandable steps so Bryce can learn from it. Clarity
beats cleverness.

## Who uses it

**Live and in daily use** by Bryce and his wife at the production URL on Vercel.
The pantry holds the real household inventory. Each family member has their own
login (family accounts P1 + P2). Merging to `main` deploys to them.

## How we work

- **The Avengers.** Non-trivial builds go through the `/avengers` skill (Fury
  orchestrating Banner, Stark, Vision, Strange, Captain). Missions live in
  `.avengers/missions/`, plans in `.avengers/plans/`.
- **Hill only runs when Bryce is away in bypass permissions mode** (Bryce,
  2026-11-08; he first set Hill up on 2026-11-05). In that mode, content and
  design calls that would wait for Bryce go to Hill (`.claude/agents/hill.md`:
  Opus 5.5, high effort, read-only; Bryce, 2026-11-25), and Fury records each one as "decided
  by Hill" for Bryce to review. **In any other mode do not call Hill at all:
  ask Bryce.** Hill never decides logins, real-device tests, money or the
  danger register.
- **Merges no longer wait for Bryce** (2026-11-05): once every gate passes and
  the Gauntlet is green, Fury pushes, opens the PR and merges, then checks the
  production deploy. His phone test still happens when he is back.
- **Every change goes branch → PR → Gauntlet check green → merge.** Direct pushes
  to `main` are blocked. Full rules in [AGENTS.md](AGENTS.md).
- **After claiming something is done, run `git log origin/main..HEAD`.** This
  project has three times had "finished" work that was never pushed. "Works
  locally" and "the family has it" are different claims.
- **One chat per PR** (Bryce, 2026-11-06). After a PR merges, if the plan
  has a next PR, offer it as a New task card (`start_session`, fresh, own
  worktree) with a handoff: what just merged, what's next, which plan and
  mission files to read. Don't start the next PR in the same chat.
- **Parallel chats each get their own worktree.** Shared files
  (`prisma/schema.prisma`, `CLAUDE.md`, `STRUCTURE.md`, `HubNav.tsx`,
  `package.json`) get small edits only; sync with `main` right before merging.
- **Run commands, practical setup and file layout:** [README.md](README.md).

## What's built

Each feature is one or two lines here. Detail lives in the plan and mission
files named beside it.

- **Dashboard** (`/`): tiles (Calendar, Lists, Today's meals, Inventory,
  Grocery, Recipes, Habits, Chores and more) are widgets in four sizes; Habits also
  has styles (rings, bars, a week). Each person adds, removes, resizes,
  restyles and reorders them in Customize; the tablet has its own Customize
  and layout (no Habits or Chores). Plan: `.avengers/plans/dashboard-widgets-v2.md`.
- **One side drawer** for the whole app, opened by a hamburger button at the
  top left (the wordmark header shows only on the dashboard and login). It
  lists Dashboard, Calendar, Habits & Chores, Rewards, Plans & Goals, Lists, a Kitchen
  group (Recipes, Meal Plan, Shopping, Inventory, Expiring), then Settings and
  Send feedback. Profile, the name card and Sign out live in Settings. On
  wide screens a per-login "Menu style" setting can pin it open as an icon
  rail or a full sidebar. There are no landing pages; old `/kitchen`,
  `/kitchen/cooking`, `/chores` and `/routines` forward to their new homes.
- **Send feedback**: a drawer row opens a sheet (message up to 2000
  characters, optional screenshot). Admins read reports at
  `/settings/feedback`.
- **Slideshow photos** (`/settings/slideshow`, parents and admins): add,
  caption and delete family photos for the wall-tablet screensaver. Stored
  in private Vercel Blob (prod store Production only, dev store Preview and
  Development). Rules: STRUCTURE.md "Slideshow photos".
- **Screensaver** (Tablet login only): an idle photo slideshow, black in
  sleep hours; a tap only wakes it, to the tablet's start page. Photos
  taken on today's date in past years show first ("2 years ago today"). Settings
  `/settings/wall-tablet` (parents, admins and the Tablet itself), rules
  `src/lib/screensaver.ts`, structure in `docs/structure/slideshow.md`.
- **Kitchen**:
  - **Inventory**: Pantry / Fridge / Freezer / Storage, 29 categories in
    supermarket order, collapsible groups, low-stock badges, fuzzy search,
    tap-to-edit sheet.
  - **Shopping**: aisle-grouped list, store tags (each copy's list at `/settings/stores`,
    none saved = the built-in six), check off, "put away" to the pantry, low items in one tap.
  - **Expiring**: sorted by urgency, automatic shelf-life guesses (marked `~`),
    "Log leftovers".
  - **Recipes**: cookbooks with share links, four import paths including photo
    and link, tags, ratings, filters, AI nutrition estimates,
    add-to-meal-plan, add-ingredients-to-groceries.
  - **Meal Plan**: week view, four slots a day, AI suggestions grounded in real
    inventory.
- **Plans & Goals** (`/plans`): This week, Goals and Vision tabs. A goal has
  one of six life areas, a target date or "Ongoing", Mine or Together,
  optionally private, optionally a number tracked with check-ins. Plan items
  under a goal are habits, steps or reminders. The Vision tab holds one
  statement per life area at 5, 10 or 15 years. Plan: `.avengers/plans/plans-goals-v1.md`.
- **Lists** (`/lists`, Quick Lists L1): shared family lists with colors,
  icons, notes and Clear; a list can be Private (its maker only).
  `/lists/todo` (L3) groups every open Task by due day, with a People filter (117). Rules
  `docs/structure/lists.md`, plan `.avengers/plans/quick-lists-v1.md` (finished; L4 is the dashboard tile).
- **Habits & Chores** (`/habits`): Today, Manage, Whole family, chore chart,
  streaks, nudges, vacation mode, plan the day, Report, stats, hours habits.
  Rules are pure code in `src/lib/habits/`, words in `habitVocabulary.ts`.
  Settings: Show streaks, and Recompute streaks for admins. Plan:
  `.avengers/plans/habits-chores-v1.md`.
- **Rewards** (all 5 PRs, plan finished): checks pay stars into a star bank, flying there (Celebrations switch). `/rewards`: parents add and
  redeem rewards; kids and the Tablet redeem and add wishes behind a parent PIN (Settings); `/rewards/manage` gives or takes stars, wishes, recent redeems; history opens from a bank. Rules `docs/structure/rewards.md`, plan `.avengers/plans/rewards-v1.md`.
- **Calendar**: Month, Year, Schedule and hour-timeline views, tasks (days
  optional: "Do it on" and "Hard deadline", placed only by `taskDays.ts`), a
  month dropdown (an iPad side panel, 72), sliding swipe (69), pinch zoom
  (65), drag (70) and its This one or All of them (71), task Undo (74),
  Search (75), a Filter by person and calendar (78), no Refresh. Read `.avengers/plans/calendar-fullscreen-v1.md` and `docs/structure/calendar.md` (plus `calendar-tasks-search.md`) before any calendar work.
- **Google Calendar link** (`/settings/calendars`, parents and admins): link
  Google accounts, choose each calendar's sync direction; refresh tokens
  encrypted. Marshee to Google: the event form's "Sync to" copies an event
  and keeps the copies updated and deleted. Google to Marshee: "Both ways"
  calendars pull on opening Calendar, on return, every 5 minutes, a daily
  cron and "Sync calendars now". Any new code that writes a `CalendarEvent`
  must call the push. Plan: `.avengers/plans/calendar-sync-v1.md`.
- **iPad landscape**: wide pages use a per-page opt-in rule (a container that
  sizes columns against its own space). Done for the dashboard, Calendar,
  Habits & Chores, Kitchen lists, Plans, Goal page, recipe page, forms,
  Settings, Manage family, Feedback and Lists. Not wide on purpose:
  `/login` and the recipe print page. Plan:
  `.avengers/plans/ipad-landscape-v1.md`; the rule is in STRUCTURE.md.
- **Family accounts**: per-person logins, role gates, account management, kid
  profiles without a password. A new copy's first admin comes from its
  `/setup#<code>` link; a lost admin password uses the family recovery code
  (Forgot password on sign-in; a new code in Settings). The "Tablet" login
  checks off any task and signs out only with an admin password. **Text
  size** magnifies the app on tablets only (root font size; the pinned menu
  never grows): size in rem, never px text (mission 58 file). **Open Marshee
  on** is each login's page after sign-in (`startPage.ts`); `/` and the Dashboard link always show the dashboard.
- **Voice**: Siri shortcut over `/api/voice` is the working path, used daily.
  `/api/alexa` is live but dormant; Alexa+ is blocked on Amazon
  (`.avengers/plans/v3b-alexa-plus-addon.md`).
- **Assistant API** (`/api/assistant/v1/`): a private, token-protected API
  for Bryce's Grok bot, Winnie (the plan calls it "Home Hub"). It covers the
  whole app except logins: inventory, leftovers, family, shopping and
  `GET /summary`, recipes, meal plan and cookbooks, habits and chores, plans
  and goals; Rewards read and write (`/rewards`, `/rewards/{id}`,
  `/rewards/adjustments`), never redeem (missions 84, 85). Every write saves before/after
  copies in the audit log and `POST /audit/{requestId}/undo` reverses a whole
  request for 30 days. Writes live in shared `src/lib/*Writes.ts` files used
  by both the family's Server Actions and the API. Winnie never deletes goals,
  vision statements, plan items or habits; she may hard-delete only what she
  created. Scope and rules: `.avengers/missions/mission-40-assistant-undo.md`.
- **Winnie notifications**: Marshee pushes events to Winnie's Grok webhook
  (one way). `src/lib/winnieNotify.ts` is the only sender; it reads
  `WINNIE_WEBHOOK_URL` and `WINNIE_WEBHOOK_KEY` (Vercel only, both set) and
  sends nothing if either is missing. Winnie shows events 9 AM to 9 PM
  Denver (her setting) and drops earlier ones. Each cron checks `CRON_SECRET`
  first. **Morning briefing**: `/api/cron/briefing`, each adult's day in the
  9 o'clock hour; `WinnieBriefingSent` stops a second send. **API
  announcements**: `/api/cron/api-announce`, daily about noon, sends
  `api.updated` naming endpoints added or removed; nothing to do by hand.

## Tech stack, and why

- **Next.js (App Router) + React + TypeScript**: pages, server logic and database
  access in one framework. TypeScript catches mistakes before the app runs.
  **This is Next.js 16:** `middleware.ts` is now `proxy.ts`. See the note at the
  top of AGENTS.md.
- **Tailwind CSS**: styles sit on the element they affect.
- **Prisma + Neon Postgres**: `prisma/schema.prisma` describes the data once.
  Local dev uses the Neon `dev` branch; production's connection string lives only
  in Vercel. Migrations run automatically in the Vercel build when merged.
- **Server Actions** for every write. They are real public POST endpoints, so
  every action checks the session itself (`src/lib/dal.ts`). Protecting pages
  alone is not enough.
- **Hosting: Vercel.**

## Decisions already made (don't re-litigate)

Reasons for each are in the archive and the mission files.

- **Delete is one tap, no confirmation**, everywhere.
- **Quantities change only by tapping +/−**, never by typing.
- **One source of truth** for shared vocabulary (`src/lib/constants.ts`) and
  shared logic (for example `src/lib/pantryWrites.ts`, used by both Server Actions
  and the Assistant API).
- **No recipe photos** (Recipes v2 C7 was dropped: it needed paid Vercel Blob).
- **Recipe ↔ inventory matching is presence-only.** If it's in the pantry, we
  have it. No quantity math, no auto-deduct.
- **"Today" on the server means `HOUSEHOLD_TIME_ZONE`**: Denver unless a copy sets
  `NEXT_PUBLIC_HOUSEHOLD_TIME_ZONE` (before it has data). Never hard-code a zone.
- **The Assistant bot may hard-delete only what it created**; inventory is only
  ever zeroed, never deleted. No agent ever sees the API token.
- **Bryce directs content and design decisions** (layout, fields, wording).
  Claude recommends on structure and tooling.

- **Marshee is touch only** (Bryce, 2026-11-03): phones and iPads, never a
  desktop mouse. Hover is a bonus, never the only way to learn something.

## Design rules

All in [DESIGN.md](DESIGN.md), each with its reason. The headlines: touch-first
(48px+ targets), instant optimistic updates, colors named by job not appearance,
Lucide outline icons only, secondary row actions behind a right-to-left swipe
(destructive last), every page below a drawer destination has a `BackLink`, and
browser-only reads use `useSyncExternalStore`.

## Current status (updated 2026-12-05)

Replace this section, don't append. It lists only work that is **not merged
yet** or is next. Everything merged is in its mission file.

- **Habit pictures** (`.avengers/plans/habit-pictures-v1.md`): PR 1, PR 3 (mission 119) and PR 2 (mission 120) and PR 4 (Celebration sizes, mission 122) shipped; PR 5, Everywhere else, is next.
- **Dashboard widgets W4** (Kitchen widgets) is next: `.avengers/plans/dashboard-widgets-v2.md`; W3's notes for it are in the mission-108 file.
- **Tablet "Who's viewing"**: finished, all six builds (`.avengers/plans/tablet-whos-viewing-v1.md`); mission 39's C6 to C8 stay open in `.avengers/missions/mission-39-tablet-login.md`.
- **Family copies** (a private copy of Marshee per relative): built (`.avengers/plans/family-copies-v1.md`); the dress rehearsal and the **Owner console** (PRs A to D, `.avengers/plans/owner-console-v1.md`) come before any invite. Owner-only features (Winnie, voice, Alexa, briefing) check `isOwnerCopy()` in `src/lib/copyConfig.ts` (on only with `MARSHEE_OWNER_COPY=1`, Bryce's Vercel Production); a new one must too. Every Anthropic call goes through `meteredCreate` in `src/lib/aiMeter.ts` (a relative's copy is capped by `AI_ALLOWANCE_CENTS`; rules in STRUCTURE.md "The AI meter").
- **Winnie next:** calendar and tasks, then her replacing the app's Claude features (parked).
- **Bryce's phone checklist, things waiting on him, and open follow-ups:**
  [.avengers/status.md](.avengers/status.md).

**Not built yet:** family profiles, photo gallery, barcode scanning.
