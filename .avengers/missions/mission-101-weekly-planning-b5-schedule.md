# Mission 101: Weekly Planning build 5, schedule from any step

**Project:** family-hub (Marshee)
**Status:** MOCK OUT, waiting on Bryce. App code waits for build 3 to merge.
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/weekly-planning-b5-schedule-000028` (from origin/main 5a903c8)
**Plan:** `.avengers/plans/weekly-planning-v1.md` ("The builds", item 5; decision 9)
**Number:** 101. 97 is build 3, 99 is build 8, 100 left for build 4 (told its session).

## Brief

- **Goal:** "+ Event" and "+ Task" on every session step open one sheet
  (Calendar's real `EventForm` and `TaskForm`). Events go through
  `createCalendarEvent` with real `loadSyncTargets`, so a ticked Google
  calendar gets a copy. What a step scheduled is a `WeeklyPlanAdd` row
  (kind "event" | "task") shown on the step and on This week's plan.
  Fun topics get quick picks (Bryce: "a task, an event, or a reminder to
  text someone").
- **Done means:** merged and live; from any step Bryce adds an event
  (copied to Google when ticked) or a task without leaving the session, and
  it shows on the step and the summary. Google copy verified on dev.
- **Out of scope:** build 4 sheets, build 6 feedback, week math (build 8),
  task Google sync, editing scheduled items inside the session.

## Mock

https://claude.ai/artifact/2DDhZZJCFrfa8HKM7TZVPe (version 1; source in the
side-session notes `mocks/weekly-planning-build5.html`). Nine questions,
each with a recommendation.

## Research (Banner, 2026-11-29)

- `EventForm` already has `onSaved(eventId)`, `initialTitle`,
  `initialStartHour` (mission 98). `createCalendarEvent`
  (`src/app/actions/calendar.ts`) pushes copies via `pushEventCopies`.
- `TaskForm.onSaved` is edit-shaped (`{title, details, dueDate, people}`)
  and the create path drops `createTask`'s `{id}`: add `id` to the payload.
- `recordWeeklyPlanAdd` is typed kind "event" only; `canRecordPrep` needs
  kind "meals". A general record rule for every kind is needed
  (`canRecordAdd`), plus a task reader joined to `Task` (dueDate,
  completedAt).
- Session page loads people and sync targets only when a meals step
  exists: widen to every session.
- Step: `NotesStep` order header, lastWeek, boxes, recommit; the row goes
  between boxes and recommit. Build 3 adds a `links` prop after the header
  (local branch `claude/quirky-bassi-bb5a3c`, not on origin yet).
- Summary: `WeeklyPlanWeekPlan.tsx` (56 lines) shows no adds today.

## Bryce's calls this mission

(pending)

## Danger register

AGENTS.md register applies in full: dev Neon branch only, no
`db:seed`/`db:reset`, additive migrations only, never `git add -A`, branch,
PR, Gauntlet, merge.

## Gauntlet

`npx prisma validate`, `npx tsc --noEmit`, `npx eslint .`, `npm test`, the
direct `TZ=UTC node --import tsx --test ...` line from AGENTS.md,
`npm run build`, `grep -rn "@/app" src/lib/` empty, `wc -l` on touched files.

## Assembled

Banner (done), Stark, Vision, Strange (visible change), Captain (new
files, shared step component).
