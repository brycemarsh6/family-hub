# Mission 102: Weekly Planning build 6, spouse feedback

**Project:** family-hub (Marshee)
**Status:** MOCK OUT, waiting on Bryce
**Started:** 2026-11-29 · **Updated:** 2026-11-29
**Branch:** `claude/weekly-planning-b6-feedback-7cf566` (from origin/main 3549da5)
**Plan:** `.avengers/plans/weekly-planning-v1.md` (decision 10, the spouse
feedback sketch, "The builds" item 6)
**Number:** 102. Taken elsewhere: 99 (build 8, and the work-money mock), 100
(build 4), 101 (build 5), all in other worktrees.

## Brief

- **Goal:** a topic kind "feedback". On a feedback topic with exactly two
  people, each person writes "5 things [spouse] did well this week" (five
  boxes) and "1 thing [spouse] can improve this week" (hint "One thing, said
  kindly."), saved per week. Below it, what the spouse wrote about you, read
  only, hidden until both have filled in all six boxes.
- **Bryce's spec, quoted:** "Spouse feedback (each spouse fills in their own,
  saved per week): '5 things [spouse] did well this week': five numbered
  boxes for positive feedback. '1 thing [spouse] can improve this week': one
  box, hint text 'One thing, said kindly.' Below that, show what the spouse
  wrote about you, read-only. Hide it until they've filled theirs in. Where
  it sits: inside the Marriage improvement item, which is a 'Together'
  item... The feedback is the exception: it belongs to each person..."
- **Done means:** on the dev database, as both adults: write feedback on a
  feedback topic, see "hidden" until both complete, then the reveal; the
  other's text is absent from the page HTML/RSC payload and every action
  response before the reveal (checked by searching the raw response); kids
  and the Tablet are refused. Gates pass, Gauntlet green, PR merged,
  production deploy checked, `git log origin/main..HEAD` empty, Bryce's phone
  test (both logins) in `.avengers/status.md`, report to the planning chat.
- **Out of scope:** week math (build 8), the goal/plan sheets (build 4), the
  "+ Event / + Task" row (build 5), Assistant API exposure, any data update
  to existing topic rows (pending Bryce's answer to question 7).

## Mock

https://claude.ai/artifact/XqkiYSFHVXVmqJ3FDvunc7 (version 1; source in the
side-session notes `mocks/weekly-planning-build6.html`). Sent to the
planning chat 2026-11-29 with nine questions: placement, status-only hidden
state, numbered boxes with a count, editing after reveal, History, the
switch, turning it on for the existing topic by hand, instant reveal,
wording.

## Bryce's calls this mission

- 2026-11-29, relayed by the planning chat, Bryce's words quoted: "yes to
  all". All nine mock picks as recommended:
  1. Below the Together boxes, above Recommit.
  2. Status only while hidden: "Not shown yet" while the viewer is still
     writing, "Waiting for [spouse]" once the viewer is done and the spouse
     isn't. Never a word of theirs.
  3. Five numbered boxes and a "2 of 6 filled in" count.
  4. Still editable after the reveal; an emptied box hides both again.
  5. History shows both people's feedback for a past week, read only, the
     other's only when both finished that week.
  6. A "Spouse feedback" switch under Meal plan; one on turns the other off.
  7. The existing Marriage improvement topic is switched on by Bryce by hand
     (no data update in the migration). A fresh setup starts it on.
  8. Instant reveal: the save that completes the sixth box returns the
     other's feedback when they are already done.
  9. Wording as in the mock. One Fury edit for the no-pronoun rule
     (STRUCTURE companion): the waiting hint "Hers shows here as soon as she
     fills in all six." becomes "It shows here as soon as Emily fills in all
     six."

## Fury's calls (inside Bryce's decisions)

- Privacy rule lives in `src/lib/weeklyPlanAccess.ts` (pure, tested):
  `isFeedbackComplete`, `canReadSpouseFeedback` (viewer is the `aboutId`,
  both people on a two-person feedback topic, both directions complete).
  The reader applies it before a step is built, so unrevealed text never
  enters props, an action result or the RSC payload.
- Names avoid build 5's `canReadAdd` / `canRecordAdd` and the app's own
  Feedback feature (`src/lib/feedback*.ts`): files are
  `weeklyPlanFeedback*.ts`.
- `src/app/actions/weeklyPlan.ts` is at 369 lines (over the 350 soft cap) and
  builds 4 and 5 both move code out of it, so the feedback actions go in
  their own `src/app/actions/weeklyPlanFeedback.ts`.

## Danger register

From AGENTS.md, absolute:
- Local dev is the Neon `dev` branch only. A `DATABASE_URL` whose host is not
  the dev endpoint: stop.
- Never `db:seed`, `db:reset`, `migrate dev`, `migrate reset`, `db push`.
  Builders never touch a database; Fury applies the reviewed migration with
  `npx prisma migrate deploy` after checking the host.
- Migrations additive only, SQL read before applying.
- The dev branch holds real family data, including real Marriage notes:
  private. Test rows are created on a scratch topic and named so they can be
  found.
- Never `git add -A` / `git add .`; `git show --stat HEAD` after each commit.
- Every change: branch, PR, Gauntlet green, merge. Never push to `main`.

## Gauntlet

- `npx tsc --noEmit`
- `npx eslint .`
- `npm test`
- `TZ=UTC node --import tsx --test src/lib/*.test.ts src/lib/voice/*.test.ts src/lib/assistant/*.test.ts src/lib/habits/*.test.ts src/lib/google/*.test.ts src/lib/rewards/*.test.ts`
- `npm run build`
- `grep -rn "@/app" src/lib/` empty; `wc -l` on touched files.

## Assembled

- Stark + Vision (always). Vision hunts every path that could leak unrevealed
  feedback.
- Strange: a new screen and a topic sheet change.
- Captain: a new table, new files, an action file split.
- Banner: done (brief 2026-11-29, kind spots, save path, data flow, builds 4
  and 5 overlap).

## Contracts

Shared facts for both: HEAD from origin/main 3549da5. Builds 4 (mission 100)
and 5 (mission 101) are in their gates on other branches; they touch
`actions/weeklyPlan.ts`, `weeklyPlanAccess.ts`, `weeklyPlanWrites.ts`,
`weeklyPlanSessionVocabulary.ts`, `WeeklyPlanSession.tsx` (build 5 takes it
to 339 lines). So: new code goes in new files; edits to shared files stay
small and self-contained. Build 4's `actions/weeklyPlanLinks.ts` sets the
precedent of a second action file with its own small guard; build 5 adds a
shared `src/lib/weeklyPlanGuard.ts`, which we switch to at sync time if it
has merged.

### C1 — the table, the rules, the reader, the write and the save action
- **Status:** DONE
- **Objective:** everything server-side for spouse feedback, with the reveal
  rule pure and tested, and no UI.
- **Boundaries:** may touch: `prisma/schema.prisma` (a new
  `WeeklyPlanFeedback` model plus its back-relations on `WeeklyPlanTopic`
  and `User`, and the stale "notes for now" comment on WeeklyPlanTopic.kind);
  new `prisma/migrations/20261129600000_weekly_plan_feedback/migration.sql`
  (hand-written to match `npx prisma migrate diff` offline; CREATE TABLE,
  indexes and foreign keys only); `src/lib/weeklyPlanVocabulary.ts` (add
  "feedback" to `WEEKLY_PLAN_TOPIC_KINDS`; the `marriage-improvement`
  template row gets kind "feedback"; WEEKLY_PLAN_WORDS.spouseFeedbackLabel (new)
  "Spouse feedback" and `spouseFeedbackHint` "Needs exactly two people on
  the topic."); `src/lib/weeklyPlanVocabulary.test.ts` (the kind tests);
  `src/lib/weeklyPlanAccess.ts` (append a feedback block only); new `src/lib/weeklyPlanFeedbackAccess.test.ts`; new `src/lib/weeklyPlanFeedbackVocabulary.ts` and its test; new `src/lib/weeklyPlanFeedbackRead.ts`; new `src/lib/weeklyPlanFeedbackWrites.ts`; `src/lib/weeklyPlanWrites.ts` (only
  to add `export` to `retryOnCreateRace`); new `src/app/actions/weeklyPlanFeedback.ts`. Must not touch: any component,
  any page, `src/app/actions/weeklyPlan.ts`, `weeklyPlanSessionRead.ts`,
  `weeklyPlanSessionVocabulary.ts`, `package.json`, any database (no
  prisma migrate dev, deploy or reset, no db push, no seed. To check the SQL,
  run prisma migrate diff from a temp copy of the old schema (git show
  HEAD:prisma/schema.prisma) to the new one with --script, which needs no
  database).
- **The model:** `WeeklyPlanFeedback { id cuid; topic (Cascade) topicId;
  weekStart DateTime; author User (Cascade) authorId; about User (Cascade)
  aboutId; wins String @default("[]") (JSON text of five strings); improve
  String @default(""); createdAt; updatedAt; @@unique([topicId, weekStart,
  authorId]); @@index([aboutId, weekStart]) }`. Two named relations to
  `User` ("weeklyPlanFeedbackWritten", "weeklyPlanFeedbackAbout").
- **The rules (in `weeklyPlanAccess.ts`, pure):**
  - `WEEKLY_PLAN_FEEDBACK_WIN_COUNT = 5`; `WEEKLY_PLAN_FEEDBACK_MAX` (500
    characters per box, in `weeklyPlanVocabulary.ts` beside
    `WEEKLY_PLAN_NOTE_MAX`); type `WeeklyPlanFeedbackText = { wins: string[];
    improve: string }`.
  - `feedbackSpouseId(topic: { kind; personIds }, viewerId): string | null`:
    the other person when kind is "feedback", the topic has exactly two
    distinct people, and the viewer is one; else null.
  - `canWriteFeedback(topic: { kind; personIds; archived }, viewerId,
    aboutId)`: `feedbackSpouseId === aboutId` and not archived.
  - `isFeedbackComplete(text | null)`: five wins and the improve each have
    non-space text.
  - `spouseFeedbackView(viewerId, mine: Row | null, theirs: Row | null)`
    where `Row = WeeklyPlanFeedbackText & { authorId; aboutId }` returns
    `{ state: "hidden" }` unless mine is the viewer's (authorId) and
    complete; `{ state: "waiting" }` unless theirs is about the viewer, by
    the person mine is about, and complete; else `{ state: "revealed",
    wins, improve }` (fresh copies). **This is the only function that ever
    puts the other person's words into a value.** Type
    `SpouseFeedbackView` exported.
  - `validateFeedbackText(raw)`: an object with `wins` an array of exactly
    five strings and `improve` a string, each within the max, kept exactly
    as typed; else `FEEDBACK_TEXT_INVALID` / `FEEDBACK_TEXT_TOO_LONG`.
  - `parseFeedbackWins(stored: string): string[]`: always five strings
    (bad JSON, a non-array, non-strings, short or long arrays all become five
    strings, extras dropped).
- **Tests (`weeklyPlanFeedbackAccess.test.ts`):** hidden until complete in
  both directions (A done/B not → A waiting, B hidden; neither; both →
  both revealed with the other's words); a box of spaces is not complete;
  emptying one box after a reveal hides it again; a third person (not the
  aboutId) never gets revealed text even if both rows are complete;
  mismatched pairs (theirs about someone else, mine about someone else) never
  reveal; `feedbackSpouseId` null for one person, three people, a
  non-feedback kind, a viewer not on the topic; `canWriteFeedback` refuses
  archived and a wrong aboutId; validation and parsing edge cases;
  `canUseWeeklyPlanning` refuses a kid role and a device login (the gate the
  pages and the action use). Plus the vocabulary test: only `meal-plan` is
  meals, only `marriage-improvement` is feedback.
- **Words (`weeklyPlanFeedbackVocabulary.ts`, pure, no pronouns, names go
  in through functions):** `weeklyPlanFeedbackHeading(name)` "Feedback for
  Emily"; `...WinsLabel(name)` "5 things Emily did well this week";
  `...ImproveLabel(name)` "1 thing Emily can improve this week"; improve
  hint "One thing, said kindly."; `...WinBoxLabel(name, n)` screen-reader
  "Thing Emily did well, 1"; `...ImproveBoxLabel(name)` "One thing Emily can
  improve"; `...FilledLine(n)` "2 of 6 filled in" and "All 6 filled in" at
  six; `...AboutYouHeading(name)` "Emily wrote about you"; "5 things you did
  well"; "1 thing you can improve"; "Not shown yet"; `...NotShownHint(name)`
  "It shows once you have both filled in all six boxes. Emily sees yours at
  the same moment."; `...WaitingTitle(name)` "Waiting for Emily";
  `...WaitingHint(name)` "It shows here as soon as Emily fills in all six.";
  save error "Couldn't save your feedback. Check your connection and try
  again."; `FEEDBACK_NOT_ALLOWED` "You can't write feedback on that topic."
  stays in the action. Tested.
- **Reader (`weeklyPlanFeedbackRead.ts`, `server-only`):**
  `loadWeeklyPlanStepFeedback(viewerId, steps: { topicId; kind; others: {
  id; displayName }[] }[], week: CalendarDate): Promise<Record<string,
  WeeklyPlanStepFeedback>>` with `WeeklyPlanStepFeedback = { spouse: { id;
  displayName }; mine: WeeklyPlanFeedbackText; view: SpouseFeedbackView }`,
  one entry per step whose `feedbackSpouseId` (personIds = viewer + others)
  is set; one query for rows where `weekStart` is the week and
  (`authorId` = viewer or `aboutId` = viewer) for those topics; `mine` is
  five empty strings when none. `loadSpouseFeedbackView(viewerId, topicId,
  aboutId, weekStart: Date)` for the action. `loadWeeklyPlanHistoryFeedback(
  viewerId, week)`: for a past week, per topic (archived included) where the
  viewer wrote or is written about: `{ topicId; title; spouseName; mine:
  WeeklyPlanFeedbackText | null; about: revealed text or null }`, the other's
  words only through `spouseFeedbackView`, own row always readable, no
  current-membership requirement. Names from the `User` rows (select
  `displayName` only).
- **Write (`weeklyPlanFeedbackWrites.ts`, `server-only`, no auth, no
  revalidate):** `upsertWeeklyPlanFeedback({ topicId, weekStart, authorId,
  aboutId, wins, improve })` upserts on the unique, sets aboutId on update,
  stores `JSON.stringify(wins)`, `retryOnCreateRace`, `TOPIC_GONE` on a
  missing topic as `upsertWeeklyPlanNote` does.
- **Action (`actions/weeklyPlanFeedback.ts`, "use server", exports only the
  async action, no types):** `saveWeeklyPlanFeedback(raw: { topicId; week;
  wins; improve }): Promise<{ error?: string; view?: SpouseFeedbackView }>`:
  a local guard exactly like build 4's link guard (`getVerifiedUser`, then
  `canUseWeeklyPlanning(user, isOwnerCopy())`); week via `parseSessionWeek`
  (this week or next only, else "That week can't be changed here."); topic id
  a string; `validateFeedbackText`; `loadWeeklyPlanTopicAccess`;
  `aboutId = feedbackSpouseId`, `canWriteFeedback` else
  `FEEDBACK_NOT_ALLOWED`; upsert; then return `{ view }` from
  `loadSpouseFeedbackView`. No `revalidatePath` (the note rule). The error
  path returns no view.
- **Verification:** `npx tsc --noEmit`; `npx eslint .`; `npm test`; the
  direct `TZ=UTC node --import tsx --test ...` line from AGENTS.md; `grep -rn
  "@/app" src/lib/` empty; `wc -l` on every touched file; `cat` of the
  migration SQL. (`npm run build` needs `prisma generate`, which is fine and
  offline: run it.)
- **Evidence required:** command tails with counts; the full migration SQL;
  the test names added; `wc -l`; `git status --short` matching the
  boundary.
- **Done criteria:** gauntlet green; Fury reads the SQL (create only);
  `spouseFeedbackView` is the only place theirs flows into a value (grep).
- **Report:** DONE with one expected gap (Stark, 2026-11-29, commit
  fcc7a76). eslint clean, `npm test` 2586 pass, UTC run 2576 pass 10 skipped,
  `@/app` grep empty, migration SQL is CREATE TABLE, 2 indexes, 3 foreign
  keys (Fury read it). `npx tsc --noEmit` fails only at the step's `never`
  default (`WeeklyPlanSessionStep.tsx`, "feedback" has no case yet): a
  contract miss by Fury, C2 owns that switch. Fury read the reveal rule, the
  reader and the action: the other's words reach a value only through
  `spouseFeedbackView`. Fury applied the migration to the dev branch
  (`ep-hidden-pine`, `npx prisma migrate deploy`, 1 applied). For C2: history
  lists a topic where only the other wrote (mine null); that tells the viewer
  the other wrote something, so C2 drops those entries.

### C2 — the step, the save hook, the topic switch and History
- **Status:** DONE
- **Objective:** the feedback section on a feedback step, saving like the
  notes, the "Spouse feedback" switch, and History's read-only feedback.
- **Boundaries:** may touch: new `src/components/WeeklyPlanFeedback.tsx`
  (the section: heading, five numbered growing boxes using
  `WeeklyPlanSessionBox` or the same textarea look, the improve box, the
  filled line, then "[name] wrote about you" in its hidden, waiting or
  revealed state; two columns, yours left and theirs right, when its own
  measured width (`useContainerWidth`) is at least `COLUMN_MIN_WIDTH_PX[2]`,
  else one column); new `src/lib/useWeeklyPlanFeedback.ts` (client hook:
  drafts by topic, last good save, a per-topic save queue, `save(topicId)` on
  blur, `flush()` for every topic whose text differs, keeps text on failure
  and marks it unsaved, error message from the vocabulary, and the view: the
  shown state is "hidden" whenever the local draft is not complete, else the
  server's latest view; a successful save replaces the view from the
  response); `src/components/WeeklyPlanSessionStep.tsx` (a `case
  "feedback"` drawing the notes step's parts with the section between the
  boxes and Recommit, a `feedback` prop; nothing else changes);
  `src/components/WeeklyPlanSession.tsx` (call the hook, add its `flush` to
  `flushAll`, its error to `errors`, pass the step's data; keep the change
  small, under ~15 lines); `src/app/(app)/weekly-planning/session/page.tsx`
  (load `loadWeeklyPlanStepFeedback` only when a step is feedback, pass it
  down); `src/components/WeeklyPlanTopicSheet.tsx` (a "Spouse feedback" row
  under Meal plan with the hint line; the two switches set `kind`, so one on
  turns the other off); `src/app/(app)/weekly-planning/history/[week]/page.tsx`
  and new `src/components/WeeklyPlanHistoryFeedback.tsx` (below the week's
  areas, one read-only card per feedback topic: your feedback and, when
  revealed, theirs; nothing when there is none; the page's empty message
  shows only when there are no areas and no feedback);
  `docs/structure/weekly-planning.md` (a "Spouse feedback" section).
  `src/lib/weeklyPlanFeedbackRead.ts` (one change only: history skips a
  topic the viewer wrote nothing on). Must not touch: C1's other files except
  to fix a type it forgot (say so),
  `src/app/actions/weeklyPlan.ts`, `weeklyPlanSessionRead.ts`, any database.
- **Rules to keep:** the client never receives the other person's text
  except inside a `revealed` view; no word typed in a component; 48px+
  targets; tokens by job; text sizes in rem; Lucide only; the step's
  `never` default stays.
- **Verification:** the C1 gauntlet plus `npm run build`; `wc -l` (session
  under 350, each new file under 350).
- **Evidence required:** tails, `wc -l`, `git status --short`.
- **Done criteria:** gauntlet green; the browser checks below pass under
  Fury.
- **Report:** DONE (Stark, 2026-11-29). tsc, eslint clean; `npm test`
  2586 pass; UTC run 2576 pass 10 skipped; `npm run build` exit 0; `@/app`
  grep empty. `WeeklyPlanSession.tsx` 325 (build 5 adds ~25 on its branch:
  trim at sync if the merge crosses 350). Choices: a feedback step uses the
  full page width like meals (672px could never reach the 768px two-column
  width); Review and Plan stay stacked on iPad (the mock had them side by
  side, not built); one unsaved flag per topic (all six boxes outline on a
  failed save); the mock's "Your feedback for Emily: all 6 filled in" line
  on the reveal screen is not built (the count is the signal).

### F1 — gate pass 1 fixes (Vision, Captain, Strange)
- **Status:** PENDING
- **Objective:** clear the four blockers of pass 1 and the cheap notes, in
  one batch.
- **Boundaries:** may touch: `src/components/WeeklyPlanSession.tsx`,
  `src/components/WeeklyPlanSessionStep.tsx`,
  `src/components/WeeklyPlanFeedback.tsx`,
  `src/components/WeeklyPlanHistoryFeedback.tsx`,
  `src/lib/useWeeklyPlanFeedback.ts`, `src/lib/weeklyPlanAccess.ts` (the
  feedback block only), `src/lib/weeklyPlanFeedbackRead.ts`,
  `src/lib/weeklyPlanFeedbackVocabulary.ts` and its test,
  `src/lib/weeklyPlanFeedbackAccess.test.ts` (renamed by `git mv` to
  new `src/lib/weeklyPlanAccessFeedback.test.ts`), `src/lib/weeklyPlanAccess.test.ts`
  (header line only), `src/app/actions/weeklyPlanFeedback.ts` (header
  comment only), `docs/structure/weekly-planning.md`. Must not touch:
  anything else; any database.
- **Fixes (blockers first):**
  1. Vision: Finish must not finish while a feedback save is unsaved. The
     hook returns `hasUnsaved()`; `finish()` checks it beside
     `unsavedRef.current.size === 0`.
  2. Vision and Strange: `WeeklyPlanSession.tsx` width condition gets its
     parentheses, keyed on the step having feedback data (a feedback-kind
     topic with 1 or 3 people draws as notes and stays narrow): `view ===
     "step" && (step.kind === "meals" || hasFeedbackData)`.
  3. Strange: `FeedbackStep` measures its own width (`useContainerWidth`,
     `COLUMN_MIN_WIDTH_PX[2]`, MealsStep is the precedent). Wide: Review and
     Plan side by side (`grid grid-cols-2 items-start gap-5`); Last week's
     plan and Recommit sit in the first column of a matching two-column grid
     (line up with "your" feedback column). Narrow: unchanged.
  4. Captain: rename the test file as above; its header says "Covers
     weeklyPlanAccess.ts (the spouse-feedback block); sibling:
     weeklyPlanAccess.test.ts."; `weeklyPlanAccess.test.ts`'s header names
     the sibling; delete the duplicated `canUseWeeklyPlanning refuses a kid
     role and a device login` test from the renamed file only if
     `weeklyPlanAccess.test.ts` already covers both a kid role and a device
     login (check; if it covers only one, keep the missing case).
- **Notes taken:** a pure `feedbackFilledCount(text)` beside
  `isFeedbackComplete` (tested), the section's count and "All 6" style
  keyed on it and on `isFeedbackComplete`; history skips a row whose own
  boxes are all empty; History cards drop "this week" from the two labels
  (new words `weeklyPlanFeedbackWinsLabelPast(name)` "5 things Emily did
  well" and `...ImproveLabelPast(name)` "1 thing Emily can improve", tested;
  flagged to Bryce); the hidden/waiting card's dashed border uses
  `border-line-strong`; the action header no longer names a file that is not
  on this branch (say "the same guard as weeklyPlan.ts"); the structure doc
  gets Captain's six fixes (four vocabulary files and "All four"; the
  feedback vocabulary in the History bullet; "every Weekly Planning action
  file refuses"; kind "notes", "meals" or "feedback"; name the writer and
  the action and that the save skips `revalidatePath`; "Every word the
  section shows"), plus one line: after a reveal, an open session keeps the
  words it was shown until reload or the viewer's next save (the no-refresh
  note rule).
- **Verification:** the full gauntlet incl. `npm run build`; `wc -l`
  (`WeeklyPlanSession.tsx` must not grow past 330).
- **Evidence required:** tails with counts, `wc -l`, `git status --short`,
  `git show --stat HEAD`.
- **Done criteria:** gauntlet green; Fury renders the feedback step at 1180
  and 375 and the Finish screen at 1180; gates pass 2.
- **Report:** (pending)

### Fury's browser checks (after C2, dev database, both adults)
On a scratch topic named "ZZZ Feedback test" (Relationships, Together,
Bryce and Emily, Spouse feedback on): write partial feedback as one person;
confirm "Not shown yet"; fill all six; confirm "Waiting for"; as the other,
search the raw page response and the save action's response for the first
person's text (must be absent) until both are complete; complete; confirm
the instant reveal; empty a box and confirm both hide; phone width and iPad
landscape; History for a past week is not testable without a past row,
so test the reader by a pure test and one dev row written by the app last
week only if possible, else note it. Kid login and Tablet refused (page
redirect, action error). Archive the scratch topic after.

## Gate ledger

| Pass | Gate | Verdict | Blockers | Notes |
|---|---|---|---|---|
| 1 | Vision | BLOCK | Finish ignores an unsaved feedback save; width condition precedence | spouse emptying after reveal stays shown until reload; props seeded once; blank own row gives an empty History card; fcc7a76 alone fails tsc |
| 1 | Captain | BLOCK | test file named for a module that does not exist, headers | precedence bug; second copy of the completeness count; three guard copies at merge (move all to build 5's weeklyPlanGuard, split off the adults read); header names a file not on this branch; Session ~353 after all three builds (seam: useWeeklyPlanNotes); doc stale in four places; companion size record |
| 1 | Strange | BLOCK | iPad: Review, Plan, Last week, Recommit stretch to 1133px; Finish screen goes wide | reveal and History not seen; History "this week" on a past week; dashed border invisible in dark |
| 2 | Vision | PASS | none | guard's adults read unused by the feedback action; doc said feedback sits right after the boxes (fixed); schedule row in column 1 when wide; Session at 349 |
| 2 | Captain | PASS | none | three wording notes fixed (action-file list, guard comment, companion size record); `field()` now in three files (next action file exports it once); guard adults read; Session 349 with the useWeeklyPlanNotes seam; weekly-planning.md 302, consider a sibling doc |
| 2 | Strange | PASS | none | top of step at 1180 not in shots: Fury checked, Review and Plan 557px each side by side; Finish screen itself not shot (code fix plain, not tapped to keep dev data clean); hamburger over heading is app-wide |
| 3 | Captain | PASS | none | (after merging build 4: WeeklyPlanSession 354 to 302 via useWeeklyPlanNotes; weekly-planning.md 401 to 310 via weekly-planning-make.md) note-field type in two places (tsc-tied); size record wording (fixed); notes hook's queue also orders Recommit ticks |

## Handoff log

- 2026-11-29: Banner brief in. Mock v1 published and sent to the planning
  chat. Waiting on Bryce's answers.
- 2026-11-29: "yes to all" relayed. Contracts written. C1 and C2 done.
  Migration applied to dev. Fury's browser check (dev, signed in as Bryce in
  the in-app browser; Emily's side written by a scratch script, since no
  Emily login is available without her real password): scratch topic
  "ZZZ Feedback test" (Relationships, Together, Bryce and Emily, kind
  feedback), Emily's complete row with marker text "EMSECRET". Results:
  page HTML, RSC payload and DOM had no "EMSECRET" while Bryce's view was
  hidden (positive control: `feedbackByTopic` present with view hidden);
  typing five wins showed "5 of 6 filled in"; the sixth box's save revealed
  Emily's words at once (two columns on the wide pane); emptying a box
  hid them at once with "Not shown yet"; with Emily's improve blanked by
  script, Bryce's completed six showed "Waiting for Emily" at 375px, no
  "EMSECRET" in HTML or RSC, no sideways scroll. Not checked in a browser:
  Emily's side (pure tests cover both directions), History (no past-week
  rows), kid and Tablet logins (no passwords; the gate is the tested
  `canUseWeeklyPlanning` at page and action). The scratch script is
  `prisma/zz-m102/setup.ts`, untracked, deleted before the PR. Gates
  dispatched: Vision 1, Captain 1, Strange 1.

## Delivery

**Status: merged and deployed** (2026-11-29).

- PR #158 merged into `main` as 521a2d6 (merge commit), after Bryce's "yes
  to both" relayed by the planning chat.
- Gauntlet check green on the PR (4m21s). Production deploy: Vercel status
  "Deployment has completed" on 521a2d6; the build hook applied the
  migration.

- Branch `claude/weekly-planning-b6-feedback-7cf566`: fcc7a76 (C1), bcaba73
  (C2), 5fa296f (F1), cf8dc8e (merge build 5), 3f5df5c (merge build 4), the
  size split, plus record commits.
- Migration `20261129600000_weekly_plan_feedback`: additive (one new table,
  two indexes, three foreign keys), SQL reviewed, applied to dev.
- Gates: Vision PASS pass 2, Strange PASS pass 2, Captain PASS pass 2 and
  pass 3 (the split after build 4). All within the 3-pass budget.
- Bryce's phone test: `.avengers/status.md`, top of his checklist. He turns
  Spouse feedback on for the real Marriage improvement topic himself (his
  call 7).

**Left on purpose (notes, not this mission's job):**
- An open session keeps revealed words until reload or the viewer's next
  save; the spouse's later edits don't push in.
- `weeklyPlanGuard` loads the adults on every call; the feedback action
  doesn't need them (one extra query per save).
- `field()` is in three action files; the next action file exports it once.
- The note-field type is spelled in the step and derived in
  `useWeeklyPlanNotes` (tsc keeps them tied); the notes hook's `queue` also
  orders Recommit ticks.
- Finish screen at 1180 not screenshotted (not tapped, to keep dev data
  clean); the code fix is one condition.
- Wording to show Bryce: History uses past labels ("5 things Emily did
  well"), and the waiting hint names the person instead of a pronoun.
- Dev data: archived topic "ZZZ Feedback test" with two feedback rows and an
  empty together note.
