// Plain shapes for the data we hand from the server to the browser.
//
// We define these by hand rather than reusing Prisma's own types so that the
// browser-side code never imports anything from the database layer. It keeps
// the JavaScript sent to the phone small, and makes it obvious exactly which
// fields each screen actually needs.

import type { SyncFailReason, SyncRowStatus } from "./calendarSyncVocabulary";

export type GroceryItemView = {
  id: string;
  name: string;
  quantity: number;
  unit: string | null;
  category: string;
  checked: boolean;
  note: string | null;
  pantryItemId: string | null;
  /** Where this'll be bought. Null until the shopper chooses one. */
  store: string | null;
  /**
   * An explicit "put it here" override for Put away. Null means no
   * opinion: a linked item stays wherever it's currently stored (read
   * live at put-away time, not frozen here), and a brand-new item lands
   * in DEFAULT_LOCATION. See the Put-away review plan in CLAUDE.md.
   */
  location: string | null;
  /** Set only by a deliberate category edit in the sheet — see
   * editGroceryItem's own comment for why this can't be inferred from a
   * mismatch. */
  categoryEdited: boolean;
  /** The linked pantry item's CURRENT location, for display only — "this
   * is where it lives right now." Null for an item with no pantry link,
   * or if the link is somehow dangling. Not the same thing as `location`
   * above, which is this grocery row's own override. */
  pantryItemLocation: string | null;
};

export type PantryItemView = {
  id: string;
  name: string;
  location: string;
  quantity: number;
  unit: string | null;
  category: string;
  lowThreshold: number;
  /** True when this item already has an unchecked entry on the grocery list. */
  onList: boolean;
  /**
   * A real expiry date someone read off the packet and typed in. Wins over
   * any estimate the Expiring page would otherwise guess — see
   * src/lib/shelfLife.ts for the estimate side of this.
   */
  expiresAt: Date | null;
};

export type MealPlanEntryView = {
  id: string;
  /** 0 = the plan's own Sunday, ... 6 = the following Saturday. */
  dayOffset: number;
  slot: string;
  title: string;
  /** Soft link only — see the schema comment on MealPlanEntry.recipeId. */
  recipeId: string | null;
};

export type MealPlanView = {
  id: string;
  weekStart: Date;
  entries: MealPlanEntryView[];
};

/** One person on a calendar event, as the browser needs it — a User row
 * narrowed to exactly what a calendar card shows (see personInfo.ts's own
 * reasoning for why this project always narrows a User row by hand rather
 * than passing one through wholesale). Lives here, not in CalendarViews.tsx,
 * because DaySection.tsx and EventCard.tsx also need it — a component
 * importing a type from another component is exactly the cycle STRUCTURE.md
 * forbids (see mission-8's Captain B2 finding). */
export type CalendarPersonView = {
  userId: string;
  displayName: string;
  avatarColor: string;
  /**
   * mission-16/C8 — true when this person is a deactivated household
   * member reachable ONLY because they're already assigned to the
   * event/task being viewed (see calendar/[id]/edit/page.tsx's and
   * calendar/page.tsx's own OR-clause roster queries, mission-16/C3b/C8).
   * A real, render-time fact rather than the status being baked into
   * `displayName` as a string suffix — the app annotates the STATUS,
   * never edits the NAME, so `displayName` stays exactly what's on the
   * `User` row no matter how a caller renders this. Optional (not every
   * caller needs it, and every existing construction site that doesn't
   * supply it is correctly read as "not deactivated" — `undefined` is
   * falsy) so this addition doesn't ripple into every other place this
   * type gets built (events/tasks rendered read-only elsewhere in the
   * app, ScheduleView's fetched records, etc.).
   */
  deactivated?: boolean;
};

/** One CalendarEvent, as the browser needs it. Same cycle-avoidance reason
 * as CalendarPersonView above: CalendarViews.tsx, DaySection.tsx, and
 * EventCard.tsx all import this from here rather than from one another. */
export type CalendarEventView = {
  id: string;
  title: string;
  notes: string | null;
  location: string | null;
  startAt: Date;
  endAt: Date;
  allDay: boolean;
  people: CalendarPersonView[];
  /**
   * The creator's display name, for the detail sheet's "Added by" line.
   * Null when the creator was deactivated (SetNull) or the event predates
   * this field. Was a separate `Record<eventId, name>` map threaded
   * alongside `events` (page.tsx built it, CalendarViews.tsx looked it up
   * by id) until mission-9's Captain finding (K2/C2a): a per-event field is
   * simpler to thread through a view switch than a same-length sibling map
   * that has to be kept in sync by id, and every other CalendarEventView
   * consumer that doesn't care about it just ignores the field.
   */
  createdByName: string | null;
  /**
   * Where Marshee copied this event to in Google (mission 56), for the detail
   * sheet. Built field by field from a narrow select: no Google ids, etags or
   * saved Google versions ever reach the browser. Empty means no copies.
   */
  syncs: CalendarEventSyncView[];
  /**
   * The Google calendar this event was pulled from (mission 60), for the
   * detail sheet's "From Google" line. The name, plus Marshee's own row id for
   * that calendar (never a Google id), so the sheet can match by id. Null or
   * absent for an event made in Marshee.
   */
  sourceCalendarName?: string | null;
  sourceLinkedCalendarId?: string | null;
  /**
   * Mission 71: Google's id for the repeating series this event is one day
   * of, from the source calendar's sync row. Null or absent when it does not
   * repeat. Used only to group the days of one series (the drop sheet's "All
   * of them"); the browser never sends it anywhere, the server reads its own.
   */
  seriesId?: string | null;
  /**
   * Mission 76: the warn note ("Only Emily can delete this.") when the viewer
   * may not delete this event, built server-side from the verified viewer by
   * calendarDeleteRules.ts so the browser never re-implements the rule. Null
   * or absent means the Delete row shows. deleteCalendarEvent re-checks.
   */
  deleteBlockedMessage?: string | null;
};

/** One linked Google account and its calendars, for the Calendar filter sheet (mission 78). Names and Marshee row ids only. */
export type CalendarFilterAccountView = {
  accountId: string;
  /** The account's label, else its email. */
  label: string;
  calendars: { id: string; name: string }[];
};

/** One Google copy of an event: which calendar, how it went, and why not. */
export type CalendarEventSyncView = {
  /** Marshee's LinkedCalendar row id (never a Google id). */
  linkedCalendarId: string;
  calendarName: string;
  /** Anything but "ok" is a problem ("pending" included). */
  status: SyncRowStatus;
  failReason: SyncFailReason | null;
};

/**
 * One Task, as the browser needs it — mission-14/C2, the first consumer of
 * CT1's Task model. Deliberately its OWN type, not a union member of
 * CalendarEventView: see calendar-v2's D1 (mission-14's Banner brief) for
 * why a shared discriminated type would force every one of
 * CalendarViews.tsx / DaySection.tsx / EventCard.tsx / MonthGrid.tsx to
 * branch on it, versus a parallel `tasks` prop that leaves the event path
 * completely untouched and makes "this view doesn't render tasks yet" (true
 * of every view as of C2 — C3 is what wires rendering in) a visible
 * type-level gap instead of a silent one.
 *
 * No `createdByName` the way CalendarEventView has one — the brief's own
 * "at minimum" field list for the detail sheet (title, details, people, due
 * date, Mark complete) doesn't include an "Added by" line, unlike events.
 */
export type CalendarTaskView = {
  id: string;
  title: string;
  details: string | null;
  /** The "Do it on" day at UTC midnight, or null when the task has none (Quick Lists L2). */
  dueDate: Date | null;
  /** The optional Deadline day at UTC midnight. Which day the task sits on is decided in taskDays.ts. */
  deadline: Date | null;
  completedAt: Date | null;
  people: CalendarPersonView[];
  /**
   * True when the SIGNED-IN user is one of this task's people — computed
   * server-side in page.tsx (calendar-v2's D3), from the verified session
   * against real TaskPerson rows already joined into the same query, never
   * from a role or a user object handed to a component. This decides only
   * whether a mark-complete control is DRAWN for this task; it grants
   * nothing on its own. `completeTask`'s own membership guard
   * (actions/tasks.ts) is the real gate, reached independently every time —
   * see STRUCTURE.md's "components never receive role or user objects for
   * gating purposes" / "hiding UI is never the gate."
   */
  isMine: boolean;
  /** Mission 76: same as CalendarEventView's: the note that replaces Delete, or null/absent. */
  deleteBlockedMessage?: string | null;
};

/**
 * One planned habit day on the Calendar (Habits & Chores E2, decision 146):
 * its own item type, not a task. `dayInstant` is the planned household day at
 * UTC midnight, the same all-day instant `CalendarTaskView.dueDate` is, so the
 * calendar's all-day helpers read it the same way. Built server-side for the
 * signed-in viewer only (src/lib/habitsCalendar.ts decides who sees
 * it and whether it is done), so a component never needs a role to draw it.
 */
export type CalendarHabitDayView = {
  /** `habitId:YYYY-MM-DD`, unique per habit per day, never colliding with an event or task id. */
  id: string;
  habitId: string;
  title: string;
  /** A Lucide name from HABIT_ICONS, or null for the kind's default. */
  icon: string | null;
  picture: string | null;
  kind: "habit" | "chore";
  dayInstant: Date;
  /** The viewer has a done or late check on that day. */
  done: boolean;
};
