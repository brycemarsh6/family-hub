# Weekly Planning v1

## Context

Bryce and Emily plan their week from a long written agenda (Spiritual, Health,
Work and Money, Growth, Fun, Relationships). Today that means hopping between
Meal Plan, Calendar, Habits and Plans & Goals, and nothing asks "how did last
week go?".

Weekly Planning is the weekly accountability loop for the whole app:

1. **Goal**: what you want (3 sales this month from follow-up).
2. **Plan**: the habit that gets you there (10 hours of follow-up a week).
3. **Result**: what happened last week (2 of 10 hours).
4. **Review**: why, in your words.
5. **Recommit**: adjust the plan, schedule it, go again.

Marshee already stores 1 to 3 (goals with numbers and check-ins, habits under
goals, hours habits, the Report). Weekly Planning adds 4 and 5 and one guided
screen per topic that shows all five. Everything created or changed in a
session is the real goal, habit, event or task, so Habits & Chores, Plans &
Goals and Calendar update on their own.

## Decisions Bryce made (do not re-ask)

1. Each adult runs their own session on their own login.
2. **Topics are data.** Marshee preloads the suggested agenda; adults can add,
   edit, reorder and archive topics and choose who is on each one.
3. A topic is **Together** (one shared set of notes, both see and edit) or
   **Separate** (each person's notes are private). Fun topics start Separate.
4. **A topic is a window onto goals and plans.** The first time, a topic shows
   empty "Add goal" and "Add plan" cards. Each lets you pick one you already
   have or make a new one. Linked ones then show every week with last week's
   result.
5. Each step has two optional boxes, "Review: how last week went" and "Plan to
   do better", and a **Recommit** tick. A topic can switch the boxes off.
6. A weekly number set in a session (10 hours) is the habit's ongoing target.
   It stays until changed. No per-week targets.
7. Notes never disappear: each topic keeps its history by week.
8. Opening Weekly Planning mid-week shows a **This week's plan** summary: each
   topic's plan, live progress, what was scheduled. Past weeks one tap away.
9. Every step can add a calendar event or task without leaving.
10. **Spouse feedback** sits inside Marriage improvement (section below).
11. **Meal planning step** (Emily): the real week grid and slot picker, quick
    links to Inventory, Expiring and Recipes, and "Plan when to prep" (pick
    meals, pick a time, it lands on the calendar as "Prep: tacos, soup").
12. The week runs **Monday to Sunday**. They plan on Sunday or Monday.
13. Own row in the side menu, under Plans & Goals. Bryce's copy only for now
    (`isOwnerCopy()`), adults only, never the Tablet.
14. Build the goals and habits loop first, meal planning after.
15. Each section gets its own mock with Bryce before its build starts.

Reference prototype: claude.ai/artifact/TNrTLVFKXBJb3xuoWCnPjY (wording and
layout only; where it differs from this list, this list wins).

My calls inside those (say so if any is wrong):
- A session opened on Sunday plans the week starting tomorrow; Monday to
  Saturday plans the current week. A switch overrides.
- "Last week's result" uses the same week Habits & Chores uses for that habit,
  so the number always matches what Habits shows.
- Linking is by hand, as Bryce described. The picker lists goals and habits
  from the topic's life area first. On a Separate topic your links are yours;
  on a Together topic the links are shared.
- Linking a goal also shows the plans (habits) already under it.
- Removing a topic archives it (notes kept). Unlinking a goal or habit never
  deletes it.
- Progress counts recommitted topics ("14 of 22 recommitted").
- One-person topics are preloaded with nobody on them; setup asks who.
- Spouse feedback is "filled in" when all six boxes have text, and shows only
  when the topic has exactly two people.

## Screens (first mocks; each is confirmed with Bryce before its build)

```
Session step                          Topic sheet
WORK   Follow ups        9 of 22      Topic      [Follow ups         ]
                                      Life area  [Work & Money]
GOAL  3 sales this month   1 of 3     Who        (Bryce)(Emily)
PLAN  Follow up, 10 hrs a week        Notes      [Together|Separate]
LAST WEEK   2 of 10 hours             Review and plan boxes     [on]
[+ Add goal]  [+ Add plan]            [Archive]            [Save]

Last week's plan: Call list by 9am    First time on a topic
Review: how last week went            [ + Add goal ]   pick one or make one
[ Got distracted Tue and Thu   ]      [ + Add plan ]   pick one or make one
Plan to do better
[ Block 8 to 10 each morning   ]
[+ Event] [+ Task]
[ ] Recommit        [History]
[Back]                    [Next]
```

Spouse feedback, under Marriage improvement's shared boxes:

```
FEEDBACK FOR EMILY
5 things Emily did well this week     (five boxes, stacked on a phone)
1 thing Emily can improve this week   [ One thing, said kindly. ]
Emily wrote about you                 read only, hidden until hers is complete
```

Preloaded topics (Bryce's wording and order):

| Area | Topic | Default |
|---|---|---|
| Spiritual | Goals & Habits; Prayers; Study God's Word | Separate, both |
| Spiritual | Home Centered Learning; Temple | Together |
| Health | Goals & Habits; Workout time and schedule; Diet; Sleep | Separate, both |
| Work | Chores | Separate, both |
| Work | Meal Plan; Kids activities for the week; Kids development and parenting actions | one person (Emily) |
| Work | Follow ups; Schedule prospecting; Schedule follow up; Key indicators; Referrals; Meta project hours | one person (Bryce) |
| Money | Review budget; Review savings and investing goals | Together |
| Money | Returns | one person (Emily) |
| Money | Alternative income sources | Separate, both |
| Growth | Self help book or podcast; Skills; Talents; Attributes | Separate, both |
| Fun | Friend and family hangouts; Ward activities; Hobbies | Separate, both |
| Relationships | Marriage improvement; Plan date night; Plan kid dates | Together |
| Relationships | Friendships; Extended family; Ministering; Networking | Separate, both |

## Data model (additive migrations only, no Prisma enums)

- `WeeklyPlanTopic`: `title`, `area` (a `LifeArea` key), `group?` ("Work" |
  "Money"), `hint?`, `sharing` ("together" | "each", the `Habit.sharing`
  words), `kind` ("notes" first; "feedback" and "meals" arrive with their
  builds), `reviewPlan Boolean @default(true)`, `sortOrder`, `archivedAt?`.
- `WeeklyPlanTopicPerson`: `topicId`, `userId`.
- `WeeklyPlanLink`: `topicId`, `linkKey` ("together" or a user id, the
  `VisionStatement.boardKey` pattern), `goalId?` or `habitId?` (cascade, so a
  deleted goal or habit just drops off), `sortOrder`.
- `WeeklyPlanNote`: `topicId`, `weekStart` (a Monday, UTC midnight),
  `noteKey` ("together" or a user id), `review`, `plan`, `recommittedAt?`.
  Unique on `[topicId, weekStart, noteKey]`. Rows are never pruned (history).
- `WeeklyPlanSession`: `[userId, weekStart]`, `lastTopicId?`, `finishedAt?`.
- `WeeklyPlanAdd`: what a step scheduled (`kind` "event" | "task", `refId`,
  no foreign key).
- `WeeklyPlanFeedback`: `topicId`, `weekStart`, `authorId`, `aboutId`, `wins`
  (JSON text, five strings), `improve`.

Not exposed to the Assistant API, so no audit or undo work. Goals and habits
created from a session go through the existing shared writes, so they keep
their audit behaviour.

## Code layout (follows STRUCTURE.md)

- `src/lib/weeklyPlanVocabulary.ts`: the topic template, area order, all
  wording. Area labels from `lifeAreaInfo()` (`src/lib/goalVocabulary.ts`).
- `src/lib/weeklyPlanWeek.ts` (pure, tested): Monday of a day, the Sunday
  rule, `?week=` checking. Built on `src/lib/householdDate.ts`. No hard-coded
  time zone; days cross to the browser as "YYYY-MM-DD" strings, never `Date`.
- `src/lib/weeklyPlanAccess.ts` (pure, tested): who sees a topic, reads or
  writes a note or link, reads feedback. Decided here, never in a query (the
  `canSee`/`canEdit` pattern in `src/lib/goals.ts`). A linked goal or habit is
  shown only if the existing rules (`src/lib/goals.ts`,
  `src/lib/habits/access.ts`) let the viewer see it.
- `src/lib/weeklyPlanWrites.ts`, `weeklyPlanRead.ts` (`server-only`; writes
  carry no auth and no `revalidatePath`), `src/app/actions/weeklyPlan.ts`
  (each action: `getVerifiedUser()`, `MANAGER_ROLES`, not `isDevice`,
  `isOwnerCopy()`, then the access function).
- Results come from the habits engine as is: `src/lib/habits/progress.ts`,
  `hours.ts`, `schedule.ts` (`periodWindow`), and the goal number from
  `currentValue` / `GoalCheckIn`. No second copy of any rule.
- Routes: `src/app/(app)/weekly-planning/` (session or This week's plan),
  `/topics`, `/history`. Each with `loading.tsx` and a `BackLink`.
- Side menu: a row in `NAV_SECTIONS` (`src/lib/nav.ts`) with a new optional
  `adultsOnly` flag; `NavList.tsx` hides it for kids, the Tablet and other
  copies; `START_PAGE_OPTIONS` (`src/lib/startPage.ts`) skips flagged rows.

## The builds (one chat per PR, each through `/avengers`, mock first)

1. **Topics.** Tables for topics and people, the menu row, setup from the
   suggested list, the topics screen (add, edit sheet, reorder with
   `SortableList`, archive). Saves this plan to
   `.avengers/plans/weekly-planning-v1.md`, adds
   `docs/structure/weekly-planning.md`.
2. **The session.** Step by step flow, the two boxes, Recommit, last week's
   plan, resume, finish, This week's plan summary, History. Notes save on blur
   and on Back/Next; moving never waits; a failed save keeps the text.
3. **Link goals and plans, see results.** The "Add goal" and "Add plan" cards
   with a picker of existing ones; goal, plan and last week's result on the
   step and live progress on the summary. Read only.
4. **Make and change them in the step.** New goal, new plan (habit under a
   goal or on its own), change the weekly target, log a number, all in sheets
   that reuse `GoalForm`, `PlanItemSheet` and `HabitForm` (add an `onSaved`
   prop; `HabitForm.tsx` is at the 350 line soft cap) and the existing actions
   in `src/app/actions/goals.ts`, `planItems.ts`, `habits.ts`. New ones link
   to the topic automatically.
5. **Schedule from the step.** [+ Event] [+ Task] in one sheet: `EventForm`
   gets `onSaved`, `TaskForm` adds `id` to its payload. The page loads real
   `loadSyncTargets`, so events still copy to Google through
   `createCalendarEvent` (the wizard never writes a `CalendarEvent` itself).
6. **Spouse feedback.** The table, the section, the reveal rule (incomplete
   feedback is never sent to the other person's browser).
7. **Meal planning step.** `WeekGrid`/`WeekCard`, `SlotEditSheet`,
   `setMealPlanEntryInWeekRow` (`src/lib/mealPlanWrites.ts`), quick links,
   "Plan when to prep". The meal plan week is Sunday to Saturday; settle the
   mapping to Monday to Sunday in that build's mock.

Later, each its own plan line: Key indicators (goal and actual numbers),
Chores step, Referrals names, a dashboard tile, opening to relatives' copies.

## Rules to watch

- `CLAUDE.md` is at its 250 line cap; add nothing to `src/lib/constants.ts`.
- Files: 350 soft cap, 650 hard. No types exported from `"use server"` files.
- The step renderer is a `switch` on `kind` with a `never` default; a kind
  ships only with its screen (STRUCTURE.md reachability rule).
- Tests stay in `src/lib/*.test.ts`, already in the test glob.
- Migrations: `prisma migrate dev --create-only`, read the SQL, apply to the
  dev branch. `schema.prisma` is shared: sync with `main` before merging.
- Prompt and button wording goes to Bryce before it ships.
- Never `git add -A`; branch, PR, Gauntlet green, merge.

## Verification (each build)

- `npx tsc --noEmit`, `npx eslint .`, `npm test`, the direct `TZ=UTC node
  --import tsx --test ...` line from AGENTS.md, `npm run build`,
  `grep -rn "@/app" src/lib/` empty, `wc -l` on touched files.
- Pure tests: Monday and Sunday-rule cases with a daylight saving week;
  access (a Separate note or link is never readable by the other person;
  feedback hidden until complete); template keys unique.
- Browser preview on the dev database, phone width and iPad landscape, as
  both adults: set up and assign topics; write a Together note and see it as
  the other; confirm a Separate note stays private; resume mid-session; link
  an hours habit and check "last week" equals the number in Habits & Chores;
  create a goal and plan in a step and find them in Plans & Goals and Habits;
  change a target and see it everywhere; add an event with a Google calendar
  ticked and confirm the copy; kid and Tablet logins see no row and are
  refused.
- After merge: `git log origin/main..HEAD` empty and the production deploy
  checked. Bryce's phone test goes in `.avengers/status.md`.
