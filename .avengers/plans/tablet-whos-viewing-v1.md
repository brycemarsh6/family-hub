# Tablet "Who's viewing" plan (v1)

**Status (2026-12-04): finished.** All six builds merged (missions 111 to
117; Build 4 also has mission 115). Approved 2026-12-01. Six builds, one chat
per PR. This file is the plan; each build's chat writes its own mission file
in `.avengers/missions/` and records its delivery there.

## Context

The wall tablet signs in as its own "Tablet" login and shows the whole family's things. Bryce wants three things from it:

1. **Filters that stay put.** On Habits & Chores he always wants to see himself, Emily and Ledger, never Eleanor or Lucy. Today that filter resets every time the page opens.
2. **"Who's viewing" faces.** Tap a face and the tablet shows that person's view: their dashboard, their filters. Tap Everyone to go back.
3. **Customize on the tablet.** The tablet's dashboard can be arranged right on the tablet, for Everyone and for each person. Each person's tablet layout is separate from their phone layout.

Private things must never show on the tablet, no matter whose face is tapped.

Mock Bryce approved: https://claude.ai/artifact/Dy7xCWd5122EiDs7nZVBnA

## Decisions already made by Bryce

- Faces sit in the dashboard header, to the left of Customize. On every other page a small face sits on the menu button, and the faces are the first thing inside the menu.
- Filters are set on the tablet and remembered per viewer. Not set in a phone profile.
- The tablet gets Customize. No parent PIN for now.
- A setting, off by default, makes Customize ask for the parent PIN. On the tablet, changing that setting asks for the parent PIN first. Each family copy chooses for itself.
- Each person has a separate tablet layout, set on the tablet. Their phone layout never changes from the tablet.

## Calls Fury made (approved with this plan, 2026-12-01)


1. **A person's view starts filtered to just that person.** Tap Emily and Calendar and Habits show Emily's things. She can widen the filter and the tablet remembers it for her.
2. **Habits & Chores under a face is the Whole family page narrowed to that person.** It is not their phone's "Mine" page. Reason: the Mine page has nudges and plan-the-day, which act as that person. The tablet should only look, and check things off with the rights it already has.
3. **Only the People filter is remembered.** "Time of day" and "Together only" still reset, since those are right-now choices.
4. **Which faces show is a tablet setting.** On the Wall tablet settings page you untick anyone who should not get a face (Eleanor and Lucy for now). New people start ticked. No names are hard-coded, so family copies work too.
5. **The tablet goes back to Everyone when the screensaver comes on.** Customize also re-locks then, if the PIN setting is on.
6. **One parent PIN.** The PIN setting reuses the parent PIN that Rewards already uses. No second PIN to remember.
7. **To-do gets its own small build last**, with a mock first, because To-do has no person filter at all today.

## How it works underneath (structure, my call)

- **A face is a lens, not a sign-in.** The tablet stays signed in as the Tablet with the Tablet's permissions. Tapping a face saves "who's viewing" in a cookie that the server reads. One file owns it: new `src/lib/tabletLens.ts` (reads the cookie, returns nothing unless the login is the Tablet and the person is an active household member with a face).
- **Private never shows through a lens.** Today private things stay off the tablet only because the tablet is not their owner. Asking for "Emily's things" would hand back her private ones too. So each area gets one explicit rule, in the file that already owns its privacy:
  - Habits: pass the Tablet's role with the person's id. `canSeeHabit` in `src/lib/habits/access.ts` already hides private habits from a device.
  - Goals: `canSee` in `src/lib/goals.ts` gets a "through the tablet" flag that hides every private goal.
  - Lists: `canSeeList` and `visibleListsWhere` in `src/lib/lists/access.ts` get the same flag.
  - Tests prove that a private habit, goal and list never appear in any lens result.
- **Reads change, writes do not.** A lens changes what is shown. Checking things off uses the Tablet's existing rights (`src/lib/tabletRules.ts`). The tablet can never change anyone's name, password or phone settings.
- **Tablet layouts live in the database** in a new small table (one row for Everyone, one per person). They survive the iPad being reset. A person's view with no saved row starts as a copy of their phone layout (`UserPreferences.dashboardLayout`, read only).
- **Filters live on the tablet itself** (browser storage), the same way the Calendar filter already works (`src/lib/calendarFilterStore.ts`), with the viewer added to the storage key. The Everyone key stays as it is, so the tablet's current Calendar filter is kept.
- **Tablet permissions live in a new one-row settings table** (PIN switch, hidden faces). Not in the screensaver settings row, because any change there restarts a running slideshow.
- **Migrations are additive only** (two new tables, no changes to existing ones).

## The builds

Each build is its own chat, branch and PR, run through the Avengers gates. Order matters: each one builds on the last.

### Build 1: Habits filter remembers
- New `src/lib/habitsFilterStore.ts`, copying the pattern in `src/lib/calendarFilterStore.ts` (per login, per device).
- `src/components/HabitsDayView.tsx`: `hiddenPeople` reads from the store instead of plain `useState` (line 63).
- Works for every login, phones included.
- Docs: a short rules file beside `docs/structure/calendar-filter.md`.
- Done means: hide Eleanor and Lucy on the tablet, leave the page, come back, and they are still hidden.

### Build 2: Customize on the tablet
- New table for tablet layouts and a new action `saveTabletLayout` (Tablet login only). `saveDashboardLayout` in `src/app/actions/preferences.ts` keeps refusing the device, so phone layouts stay safe.
- `src/app/(app)/(home)/page.tsx`: the Tablet reads its saved Everyone layout; `canCustomize` turns on for it.
- `src/components/DashboardWidgetList.tsx`: takes the save action as a prop instead of importing one.
- `src/lib/dashboardPicks.ts` `layoutForViewer`: the Everyone view still leaves out the personal Habits and Chores tiles (the Tablet has no habits of its own).
- This is mission 39's contract C5 in a new shape. Update `.avengers/missions/mission-39-tablet-login.md` to point here, retire "decision 138" where DESIGN.md and STRUCTURE.md name it, and fix the CLAUDE.md line that says the tablet has no Customize.
- Do not run at the same time as Dashboard widgets W4. Both touch the same dashboard files.

### Build 3: Tablet permissions and the PIN switch
- New one-row tablet settings table: "Ask for a parent PIN to customize" (off by default).
- `/settings/wall-tablet` gets a Permissions section. A parent on their phone flips the switch freely. On the tablet, opening Permissions shows the PIN pad first.
- Reuse: `PinPad` (`src/components/PinPad.tsx`), `checkRewardPin` (`src/lib/rewardWrites.ts`), the rules in `src/lib/rewards/pinPolicy.ts`. Pull the private `passGate` helper out of `src/app/actions/rewards.ts` into a shared file so both use one copy.
- With the switch on: tapping Customize on the tablet asks for the PIN once, then stays unlocked until the sheet closes or the screensaver comes on. The server checks the unlock, not just the screen.
- The switch cannot be turned on until a parent PIN exists; the page says where to set one.
- Mock for Bryce first (the Permissions section and the PIN step).

### Build 4: Who's viewing faces and each person's dashboard
- `src/lib/tabletLens.ts` plus a `setTabletViewing` action (Tablet only, checks the person is real, active and has a face).
- Faces setting on `/settings/wall-tablet` (untick who gets no face). People come from `src/lib/householdPeople.ts`; avatars use the existing `AvatarBadge`.
- Chrome: `src/app/(app)/layout.tsx` loads the faces for the Tablet and passes them to `src/components/AppChrome.tsx`. Faces go in the dashboard header beside the Customize slot; a face badge goes inside `src/components/HamburgerButton.tsx` (button size must not change, other files measure it); a "Who's viewing" row goes at the top of `src/components/NavList.tsx`, and on the rail's menu button in `src/components/PinnedNav.tsx`.
- Dashboard under a face: `(home)/page.tsx` passes the lens viewer to the loaders (`loadDashboardHabits`, `loadGoalsTile`, `loadListsWidget`, `loadCalendarWidget`), with the private rules above. That person's Habits and Chores tiles show. Customize saves to that person's tablet layout.
- `src/components/ScreensaverHost.tsx`: when the slideshow or sleep screen comes on, clear the lens so the next person sees Everyone.
- Largest build. Split into several small contracts inside the one PR. All three gates.

### Build 5: Filters remembered per viewer
- Calendar (`calendarFilterStore.ts`) and Habits (`habitsFilterStore.ts`) add the viewer to their storage key. The calendar store's one-slot cache becomes one slot per key.
- A person's view with nothing saved starts as "just me".
- Rules stay in `src/lib/calendarFilter.ts` only (its doc calls a second copy a blocker).

### Build 6: To-do by person
- A People filter on `/lists/todo`, following the viewer the same way. Mock for Bryce first.

### Later, not in this plan
- The Everyone dashboard tile showing each person's "habits and chores left today" (mission 39 contract C8). The mock shows it; it stays its own build after these.
- Mission 39 contracts C6 and C7 (tablet calendar editing, the parent rule).
- Faces for Eleanor and Lucy (just tick them in the setting when wanted).

## How each build is checked

- The Gauntlet on every PR: typecheck, lint, build, and the tests in both time zones (the direct `TZ=UTC node --import tsx --test ...` command from AGENTS.md, since `npm test` pins Denver).
- New tests ship with their folder already in `package.json`'s test list.
- Privacy tests (Build 4): a private habit, a private goal and a private list belonging to the viewed person return nothing through the lens. Positive control first: the same items do show for their owner.
- In the browser preview at an iPad landscape size, signed in as the Tablet on the dev database: tap each face, check the dashboard, the menu badge and the menu row; let the screensaver start and confirm it returns to Everyone; with the PIN switch on, confirm Customize is refused by the server without the PIN.
- Test data only through the scoped `db:seed-*` and `db:clean-*` scripts. Never `db:seed` or `db:reset`.
- After each merge: confirm the production deploy is READY, then add the tablet test for Bryce to `.avengers/status.md`.

## How the builds run

- Each build gets its own chat, titled "Build N: Name - Who's Viewing", in its
  own worktree, built on Opus. The planning chat (Fury) relays build chats'
  questions to Bryce.
- Mission 39's PR B is replaced by Builds 2 to 4 here (C5 becomes Build 2).
  C6, C7 and C8 stay in mission 39 for later.
