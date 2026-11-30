# Mission 103: Weekly Planning build 9, fixes from the Nov 29 feedback

**Project:** family-hub (Marshee)
**Status:** DELIVERED (2026-11-30)
**Started:** 2026-11-30 · **Updated:** 2026-11-30

## Brief

- **Goal:** fix Bryce's five feedback reports from the first real session
  (2026-11-29): (1) "+ Plan for this goal" opens the full Habits form;
  (2) the "glitch" (items twice, Back/Next mid-page); (3) linking a goal adds
  only the goal, not its plans; (4) sync-only topics: per-topic switches to
  hide goals/plans and Recommit, plus a small notebook per topic;
  (5) a "View calendar" button whose back arrow returns to the same step.
- **Done means:** (after Bryce's answers) each report's behaviour as drawn in
  the mock, on dev at phone width and iPad landscape; Gauntlet green, PR
  merged, production deploy checked, `git log origin/main..HEAD` empty, phone
  test line in `.avengers/status.md`.
- **Out of scope:** the recipe picker, `SlotEditSheet` and every Meal Plan or
  recipe file (Build 10 is changing them in parallel); the goal page's own
  `PlanItemSheet` on Plans & Goals; the Assistant API.

## Mock

https://claude.ai/artifact/FH5wHXQuftykvstSp4KGk9 (file: side-session notes
`mocks/weekly-planning-build9.html`). Sent to the planning chat with twelve
numbered questions on 2026-11-30. Answers: pending.

## Findings before the mock

- **Report 2 is the screenshot tool, not the screen.** Reproduced on dev at
  375px as Bryce: the live session step shows nothing twice and the sticky
  Back/Next bar stays at the bottom. A Send feedback report sent from the
  same scrolled step (dev row "zz build9 capture test (dev)") came back with
  the Back/Next bar drawn mid-picture over the goal cards.
  `src/lib/captureScreenshot.ts` (html-to-image) slides the copy of `<main>`
  up by the scroll, so a `position: sticky` element lands at its unscrolled
  place. Fix belongs there (question 11).
- **Report 3:** the goal card draws `goal.plans` (`WeeklyPlanStepLinks.tsx`),
  filled by `weeklyPlanLinkRead.ts` through `planHabitFor`.
- **Report 1:** the goal path uses `PlanItemSheet habitOnly`
  (`WeeklyPlanNewPlanSheet.tsx`); `HabitForm` has no goal. A habit becomes a
  goal's plan through a `PlanItem` row (kind "habit", `habitId`); today only
  `createPlanItem` makes one, creating the habit itself.
- **Report 5:** the session page already opens a step from `?topic=`.

## Decisions (Bryce, 2026-11-30, mock v2 https://claude.ai/artifact/STx2jWsqDBumAhxSH6ah8a)

Mock v2 replaces mock v1 questions 1, 3, 4, 5. Report 2's screenshot fix stays.

- Step = Goal (optional; linked goals only, their Plans & Goals plans never
  come along; "+ Link a goal", more than one allowed), then Plan (one list of
  linked habits plus events and tasks scheduled from the step this week, kind
  tag on each; buttons "Habit or chore", "Task", "Event"; links "Add one you
  already have" and "View calendar"), then Notes (one box).
- "Habit or chore" opens the full HabitForm titled "New habit or chore" with an
  optional Goal chip row (step's linked goals plus None; the step's first
  linked goal preselected). With a goal, the habit is also filed under it
  (a PlanItem). It always gets a WeeklyPlanLink on the step.
- Removed: plans under a goal card, "+ Plan for this goal", the separate Plans
  box, the two Review / Plan boxes, the loose + Event / + Task row.
- Notes box prompt: "How did last week go?" newline "Ideas, brainstorms,
  anything to remember…". Old Review and Plan text show inside Notes.
- Last week's check-in and Recommit stay at the bottom.
- Pencil (Lucide Pencil, 48px, label "Edit topic") at the step header's top
  right opens the topic settings sheet over the step. New "On this page"
  switches: Goal, Plan, Notes (the old reviewPlan column), Last week's
  check-in, Recommit, then the existing Meal plan and Spouse feedback. All
  default on except those two. Off only hides; nothing is deleted.
- A topic with Recommit off is left out of "N of M recommitted" and Finish's
  open list.
- View calendar opens Calendar on the planning week with "← Back to Weekly
  Planning" returning to the same step.
- Tasks keep today's form; optional task days and the to-do list belong to
  Bryce's Lists chat.

## Contracts

**C0 (Fury, done):** migration `20261130185031_weekly_plan_topic_parts` adds
`showGoal`, `showPlan`, `showLastWeek`, `showRecommit` (Boolean, default
true) to `WeeklyPlanTopic`. SQL read: four ADD COLUMNs only. Applied to dev.

**C1: switches, pencil, count.** Objective: the topic switches are saved,
read and edited (from the Topics list and from a pencil on the step), and the
step hides Last week / Notes boxes / Recommit by them, with the count and
Finish skipping Recommit-off topics. Boundaries: may touch the weekly-plan
lib files (Access, Writes, Read, SessionRead, Vocabulary,
SessionVocabulary and their tests), `WeeklyPlanTopicSheet.tsx`,
`WeeklyPlanTopics.tsx`, `WeeklyPlanSession.tsx` (move a block out first; new
files allowed), `WeeklyPlanSessionStep.tsx` (header pencil and switch gating
only), `WeeklyPlanSessionFinish.tsx`, the session `page.tsx`,
`src/app/actions/weeklyPlan.ts`. Must not touch StepLinks, StepSheets,
Schedule*, NewPlanSheet, HabitForm, Calendar, captureScreenshot, prisma, any
meal plan or recipe file. Verify: gauntlet; a lib test for the switch
validation and for the count helper. Evidence: diffs, test output, wc -l.

**C3: Calendar back link and screenshot.** Objective: `/calendar?date=&back=`
shows "← Back to Weekly Planning" only for a validated
`/weekly-planning/session` path; the feedback screenshot draws sticky
elements where they are on screen. Boundaries: Calendar page and header
files, a new pure lib helper plus test, `captureScreenshot.ts`. Must not touch
weekly-plan files.

**C2a: step layout** (after C1). Goal / Plan / Notes as decided, View calendar
link, merged Notes text, last week shows last week's notes.

**C2b: habit goal** (after C1, parallel with C2a). HabitForm optional goal
chips, a write that files an existing habit under a goal, NewPlanSheet always
the full form.

## Danger register

- Local dev uses the Neon `dev` branch (checked: host is the dev endpoint).
  It holds real family data: never print rows or `.env`.
- No `db:seed` / `db:reset`; no clean script for `User`.
- Migrations additive only, `--create-only`, SQL read, dev branch only.
- Never `git add -A` / `git add .`; branch, PR, Gauntlet green, merge.
- Do not touch the recipe picker, `SlotEditSheet` or meal plan files.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`
- `grep -rn "@/app" src/lib/` empty; `wc -l` on touched files.

## Assembled

- Stark + Vision (always).
- Strange: every report changes a screen.
- Captain: a new table, new files, and two files near their caps.
- Banner: not needed; Fury read the code inline.

## Log

- 2026-11-30: worktree set up (`npm ci`, `prisma generate`, `.env` symlink,
  `.env.local` with `MARSHEE_OWNER_COPY=1`, all gitignored). Report 2
  reproduced. Mock v1 published and sent with 12 questions.
- 2026-11-30: Bryce (here, directly) sketched a new step layout: Goal
  (optional, goal only), Plan (Habit or chore, Task, Event, View calendar
  link), Notes. Mock v2 published: https://claude.ai/artifact/STx2jWsqDBumAhxSH6ah8a
  (file `mocks/weekly-planning-step-v2.html`), 7 questions. It would replace
  mock v1 questions 1, 3, 4, 5. Answers: pending.
- 2026-11-30: Bryce said yes to mock v2 questions 1 to 7. He added: a way
  to edit the topic from the step itself (rename, turn any part on or off).
  Mock v2 version 2 adds a pencil and the "Edit topic" sheet with an
  "On this page" switch list, plus questions 8 to 11. Answers: pending.
- 2026-11-30: Bryce trimmed the Notes prompts to two lines ("How did last
  week go?", "Ideas, brainstorms, anything to remember..."). He also asked
  for tasks without a required day: optional "Do it on" and "Deadline" and a
  running to-do list. `Task.dueDate` is required and 28 files assume it, so
  Fury recommends a separate build for that (mock questions 13 to 16).
  Mock v2 is now on version 4. Questions 8 to 16 are pending.
- 2026-11-30: Bryce: "that looks great", and he dropped the to-do note
  under the task form. He is building Lists in a separate chat. Optional
  task days plus the to-do list belong to that chat, not Build 9; Fury gave
  him a handoff prompt for it. Build 9 keeps today's task form.
- 2026-11-30: C1 done and committed (switches, pencil, count). C3 done and
  committed (calendarBackLink helper + CalendarBackRow; back param kept
  through paging; captureScreenshot pins sticky bars via stickyCaptureOffset).
  C3 needs a real-device check: the back row pushes Calendar ~3rem lower and
  loading.tsx's skeleton lacks the row; the screenshot fix relies on
  html-to-image reading live computed styles. C2a and C2b dispatched in
  parallel.

## Gates, pass 1 (2026-11-30)

- **Vision: BLOCKED.** Gauntlet green (tsc, eslint, 2681 tests, UTC run,
  build). Blockers: (1) a private habit could be filed under a shared goal;
  (2) the overview read only `plan`, which the one Notes box now leaves empty;
  (3) a pencil Separate to Together change could write private box text into
  the shared note; (4) the overview card still counted Recommit-off topics.
- **Captain: BLOCKED.** "New habit or chore" was outside the weekly-plan
  vocabulary; `planRepeatForHabit` was plan/habit glue outside `goals.ts`;
  `habitGoalWrites.ts` duplicated `planItemWrites` rules.
- **Strange: BLOCKED.** Turning Spouse feedback on from the pencil crashed
  the step, and Meal plan showed nothing until a reload. Everything else in
  mock A to G matched at 375 and 1180 widths, in light and dark. The feedback
  screenshot now draws Back/Next at the bottom (checked in the browser). The
  Calendar back link survives paging and returns to the same step.
- Fix contracts F2a (habit goal structure and privacy) and F2b (session
  reload, overview, counts, docs) dispatched in parallel.
- Open for Bryce: Meal plan steps have no Goal or Plan sections, but those
  switches show for them; there are two "Notes" controls in the Edit topic
  sheet; the empty overview text changes to "No notes written."
- Bryce, 2026-11-30: hide the Goal and Plan switches on a Meal plan topic;
  rename the Together/Separate control "Shared or separate". F2a done
  (privacy refusal + hidden Goal row while Private, words moved,
  planRepeatForHabit in goals.ts, attachHabitToGoal in planItemWrites.ts,
  habitGoalWrites.ts deleted, dead editItem path removed).

## Gates, pass 2 (2026-11-30)

- **Strange: PASS.** Both pass-1 blockers fixed in the running app (Spouse
  feedback and Meal plan from the pencil reload on the same step; Separate
  to Together leaks nothing), checked at 375 and 1180, light and dark.
  Bryce's two answers are in place. Notes for Bryce: the Private helper
  doesn't say it unfiles from the goal; the first of several goals is
  preselected; Separate has no helper line; "0 of 0 recommitted" wording.
- **Vision: BLOCKED.** (1) If the notes save fails, the pencil edit still
  runs, and the retry writes private text to the shared note. (2) History's
  N counts Recommit-off ticks while its M doesn't ("3 of 2").
- **Captain: BLOCKED.** The habit privacy check sits outside
  `src/lib/habits/` (STRUCTURE.md habit policy).
- Fix contract F3 dispatched. Vision NOTE for follow-up: a habit already
  under a shared goal can still be made private later from the habit editor
  (already on main).

## Gates, pass 3 (2026-11-30)

- **Vision: PASS.** Gauntlet green: tsc, eslint, 2689 tests, the UTC run
  (2679 pass, 10 skipped), build. The unsaved-notes refusal and the History
  cap are closed.
- **Captain: PASS.** `fitsPrivacyOf` is in `habits/access.ts`. The stale
  "Edit everything" line in `weekly-planning-make.md` is fixed.
- **Strange: PASS** (pass 2).

## Deliberate leftovers and follow-ups

- A habit already under a shared goal can still be made private from the
  habit editor (already on main).
- `reloading` ref in `WeeklyPlanSession.tsx` is never reset if the browser
  restores the page from its back-forward cache (no real path found).
- Optional task days and a to-do list belong to Bryce's Lists chat.
- Wording ideas for Bryce: the Private helper could say it unfiles from the
  goal; Separate has no helper line; "0 of 0 recommitted"; the
  "notes didn't save" error also fires for a failed feedback save.
- Trend: `planItemWrites.ts` 322, `WeeklyPlanSession.tsx` 317, `goals.ts`
  349, `docs/structure/weekly-planning.md` 350.

## Delivery

- Merged as PR #164 (merge commit 0d9c44e) on 2026-11-30 after the
  Gauntlet passed. The Vercel production deploy for 0d9c44e reported
  success, so the additive migration `20261130185031_weekly_plan_topic_parts`
  ran in the build.
- `git log origin/main..HEAD` was empty on the build branch after the merge.
- Record check: 0 hard failures. Its 25 REVIEW lines all point at frozen
  history in older mission files, none at this mission.
- Bryce's phone test is in `.avengers/status.md`.
