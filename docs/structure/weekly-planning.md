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
kinds, the title limit, the narrowers, and `WEEKLY_PLAN_TEMPLATE` (the
suggested list, in Bryce's order and wording, one unique `key` per topic).
Area names come from `lifeAreaInfo()` in `goalVocabulary.ts`; a page or
component that types an area name or a Weekly Planning word itself is a
BLOCKER. It reads no database, so client components may import it.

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

Weekly Planning is not part of the Assistant API, so these writes have no
audit or undo.
