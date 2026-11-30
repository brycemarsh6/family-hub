# STRUCTURE.md companion: Weekly Planning

Part of [STRUCTURE.md](../../STRUCTURE.md)'s "One source of truth" list,
started by mission 95 (Weekly Planning build 1). Every rule here binds
exactly like STRUCTURE.md; a second definition is a BLOCKER. Plan:
`.avengers/plans/weekly-planning-v1.md`.

## One source of truth

### Words and the suggested list

`src/lib/weeklyPlanVocabulary.ts` holds every word the Weekly Planning pages show (error messages stay beside the rule or write that raises them), the
area order (`WEEKLY_PLAN_AREA_ORDER`: Bryce's agenda order, which is not
`LIFE_AREAS` order), the Together and Separate labels and hints, the topic
kinds, the title limit, the topic groups (`WEEKLY_PLAN_TOPIC_GROUPS`: "Work"
and "Money", the sub-headings inside Work & Money), the narrowers, and
`WEEKLY_PLAN_TEMPLATE` (the
suggested list, in Bryce's order and wording, one unique `key` per topic).
Area names come from `lifeAreaInfo()` in `goalVocabulary.ts`; a page or
component that types an area name or a Weekly Planning word itself is a
BLOCKER. It reads no database, so client components may import it.

The session screens' words (the week switch and card, the step, Finish, the
plan list, History) are in the second file,
`src/lib/weeklyPlanSessionVocabulary.ts`: `WEEKLY_PLAN_SESSION_WORDS`, the
functions where a number or a name goes in, the short area names
(`lifeAreaInfo().short`, with one override: financial shows "Work") and the
Work and Money grouping rule (`weeklyPlanGroupRuns`). A component never types
a word, a button name or the grouping itself; no word function uses a
gendered pronoun (a name stands in). Both files are pure and tested.

`sharing` uses the `Habit.sharing` words: `"together"` (one set of notes)
and `"each"` (shown as "Separate": each person's notes are private).

### Who may use it

`canUseWeeklyPlanning(viewer, ownerCopy)` in `src/lib/weeklyPlanAccess.ts`
is the only rule for who may open Weekly Planning or call its actions: an
adult (`MANAGER_ROLES`), not a device login, on the owner copy
(`isOwnerCopy()`). Pages redirect to the dashboard when it is false; every
action in `src/app/actions/weeklyPlan.ts` refuses. Topic validation (`validateTopicInput`) and who may be put on a topic
(`validateTopicPeople`: an active adult, or someone already on it) are in
the same file; actions read the already-on ids on the server. Who sees a topic's notes and
links (builds 2 and 3) is decided there too, never in a query.

The side menu row carries `adultsOnly: true` in `NAV_SECTIONS`
(`src/lib/nav.ts`). The app layout computes one boolean with
`canUseWeeklyPlanning` and passes it down as `showAdultsOnly`; `NavList`
skips flagged rows when it is false, and `START_PAGE_OPTIONS`
(`src/lib/startPage.ts`) never offers a flagged row. While Weekly Planning
is the only flagged row, "adults only" in the menu also means "owner copy
only". When a relative's copy gets Weekly Planning, change the rule in
`canUseWeeklyPlanning`, not the menu.

### Reads and writes

`src/lib/weeklyPlanRead.ts` is the only reader and
`src/lib/weeklyPlanWrites.ts` the only writer of `WeeklyPlanTopic` and
`WeeklyPlanTopicPerson` (both `server-only`; writes carry no session check
and no `revalidatePath`, the action adds them). Topics are household-wide:
every adult sees and manages every topic; the people on a topic decide who
gets it in a session.

- Setup from the suggested list runs once: it refuses when any topic row
  exists, archived ones included. "Everyone" topics get every active adult
  at setup time; one-person topics start with nobody, and the main page
  asks who.
- Removing a topic archives it (`archivedAt`); nothing deletes a topic.
  Restoring, or moving a topic to another area, puts it at the end of that
  area.
- Reordering is per area: the ids sent must be exactly that area's active
  topics.

### Notes and the session

Mission 96. The tables: `WeeklyPlanNote` (review and plan, by topic, week and
`noteKey`), `WeeklyPlanRecommit` (one row per person tick) and
`WeeklyPlanSession` (where a person stopped and when they finished).

- **Who reads a note** (`canReadNote`): a person always reads their own
  Separate note (history survives being taken off a topic); a Together note
  only people on the topic; nobody ever reads another person's Separate note.
- **Who writes a note** (`canWriteNote`): on the topic, topic not archived,
  and the key matching the topic's setting now. History weeks are read only:
  the actions refuse any week but this week or next (`parseSessionWeek`).
- **The key rule:** `noteKey` is "together" for a Together topic, else the
  writer's user id (`noteKeyFor`). It has no foreign key. A topic switched
  between Together and Separate keeps its old rows; the step shows the key
  that matches the topic now.
- **Recommit is per person on every topic**, even a Together one: a
  `WeeklyPlanRecommit` row means ticked, unticking deletes it, and a person
  only reads their own ticks (`canRecommit` decides who may tick).
- **Weeks:** stored as the Monday at UTC midnight. `weeklyPlanWeek.ts` is the
  only week rule; a week crosses to the browser only as `YYYY-MM-DD`
  (`weekKey`), never a `Date`. Callers pass `today` from `householdToday`.
- **Readers:** `src/lib/weeklyPlanSessionRead.ts` is the only reader of the
  note, Recommit and session tables (every note it returns has passed
  `canReadNote`); topics still come from `weeklyPlanRead.ts`. Writes are in
  `weeklyPlanWrites.ts`, no auth, no `revalidatePath`.
- **A week is "started"** (the main page's card) when a session row exists, any
  tick exists, or a note has text: one boolean, `started`, from
  `loadWeeklyPlanSession`.
- **Saves never drop text.** The session's `flushAll` sends every box (on any
  step) whose text differs from its last good save, on every move, on unmount
  and on the page being hidden or closed; a failed box is retried by the next
  one. Every fraction is a `ProgressBar` (`size="thick"` on the area sections).
- **Saves are partial.** A note save sends only the box that changed
  (`validateNoteText` returns just the boxes sent, at least one), and
  `upsertWeeklyPlanNote` writes only those, so two people typing in different
  boxes of a Together note never overwrite each other.
- **`WeeklyPlanSession.topicCount`** is how many topics were the person's that
  week, written by the step save and Finish (`countWeeklyPlanSteps`, the same
  definition of a step the session uses). Null on older rows. The step save
  refuses an archived topic.
- **History is past weeks only** (`parseHistoryWeek` stops before this
  week's Monday) and read only; rows are never deleted (only an unticked
  Recommit row goes). A History row shows "N of M recommitted" when
  `topicCount` is stored, else "N recommitted". Every word the session
  screens show is in `weeklyPlanSessionVocabulary.ts`.
- **Why note, Recommit and step saves skip `revalidatePath`:** the pages are
  `force-dynamic`, the browser already holds the state, and a refresh while
  someone is typing would fight the boxes. Finish does refresh.

### Links (mission 97)

Mission 97. A step can link the viewer's goals (Plans & Goals) and habits
(Habits & Chores). Read only: nothing here creates or edits a goal or habit.
The table is `WeeklyPlanLink` (a topic, a `linkKey`, and exactly one of
`goalId` / `habitId`, enforced by the write).

- **The key rule:** `linkKey` is "together" for a Together topic, else the
  writer's user id (`linkKeyFor`, which calls `noteKeyFor`). No foreign key.
  A topic switched between Together and Separate keeps its old rows;
  `isCurrentLinkKey` makes the step show only the key that matches now.
- **Who reads and writes a link:** `canReadLink` / `canWriteLink` are the note
  rules. A link then also needs its target to be visible to the viewer:
  `canShowLinkedGoal` (`canSee`) and `canShowLinkedHabit` (`canSeeHabit`), so
  the other adult never sees a private goal or habit through a Together link.
- **What the picker offers:** `canPickGoal` (visible, not completed) and
  `canPickHabit` (visible, a participant, not archived). A private goal or
  habit is never pickable on a Together topic. The actions check the target
  again on the server.
- **One reader:** `weeklyPlanLinkRead.ts` (topics still come from
  `loadWeeklyPlanSessionTopics`). **One place for the numbers:**
  `weeklyPlanLinkResults.ts` only calls the Plans & Goals and Habits & Chores
  engine (`buildPlanItemView`, `planHoursView`, `periodWindow`); it counts
  nothing itself. A Side by side habit linked directly reads the viewer's own
  checks (`logsForUser`). A goal's habits follow `planHabitFor`.
- **"Last week"** is the habit's own Habits & Chores week, read at
  `previousWeek(week)`. It is Sunday to Saturday today and becomes Monday to
  Sunday by itself if Habits & Chores moves its week. Monthly habits show
  "this month" instead. This week's plan (main page) shows the live line from
  the same results, text only.
- **Unlinking deletes only the link row.** Deleting a goal or habit cascades
  its links away. Every word is in `weeklyPlanLinkVocabulary.ts`. Link actions
  skip `revalidatePath` for the same reason as notes: they return the topic's
  fresh links and the step redraws from them.

Weekly Planning is not part of the Assistant API, so these writes have no
audit or undo.
