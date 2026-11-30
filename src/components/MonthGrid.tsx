"use client";

import {
  monthGridDays,
  assignLanes,
  isTodayCell,
  phoneOverflowByDay,
  WIDE_LANES,
  type MonthLayoutEvent,
} from "@/lib/monthLayout";
import {
  daysEventCovers,
  isOutsideWindow,
  allDayInstantToLocalDay,
  localDayToAllDayInstant,
} from "@/lib/calendarDates";
import { addDays, isSameMonth, SHORT_DAY_NAMES } from "@/lib/mealPlanDates";
import { taskCalendarDay } from "@/lib/taskDays";
import { MonthCell, type MonthCellSlot } from "./MonthCell";
import type { CalendarEventView, CalendarHabitDayView, CalendarTaskView } from "@/lib/types";

/**
 * A task, reshaped into the exact CalendarEventView shape MonthCell.tsx
 * already knows how to render (mission-14/C3, D1: "no second packer" — see
 * this file's own MonthGrid comment below for the fuller reasoning).
 * `endAt` is built the SAME way every other single-day all-day span in this
 * app is built (EventForm.tsx's `toggleAllDay`, TaskForm.tsx's own
 * `localDayToAllDayInstant`): the due day's UTC-midnight instant plus one
 * calendar day, giving the EXCLUSIVE end `eventDaySpan`/`daysEventCovers`
 * (calendarDates.ts) expect for an all-day row. `notes`/`location`/
 * `createdByName` are filled with the "no such fact" value a real
 * CalendarEventView would use when absent — a Task genuinely has none of
 * these, not merely unset ones.
 */
function taskAsMonthEvent(task: CalendarTaskView): CalendarEventView | null {
  // Quick Lists L2: a task with no calendar day (taskDays.ts) has no pill.
  const placed = taskCalendarDay(task);
  if (!placed) return null;
  const localDay = allDayInstantToLocalDay(placed.day);
  return {
    id: task.id,
    title: task.title,
    notes: null,
    location: null,
    startAt: placed.day,
    endAt: localDayToAllDayInstant(addDays(localDay, 1)),
    allDay: true,
    people: task.people,
    createdByName: null,
    syncs: [],
  };
}

/**
 * A planned habit day, reshaped the same way as a task (decision 146): a
 * single all-day span with no people. It reads as a "completed" pill when done
 * (check and strike-through) and as a plain pill otherwise; the pill has no
 * room for the icon, the day tap and the Day view carry that.
 */
function habitDayAsMonthEvent(item: CalendarHabitDayView): CalendarEventView {
  const localDay = allDayInstantToLocalDay(item.dayInstant);
  return {
    id: item.id,
    title: item.title,
    notes: null,
    location: null,
    startAt: item.dayInstant,
    endAt: localDayToAllDayInstant(addDays(localDay, 1)),
    allDay: true,
    people: [],
    createdByName: null,
    syncs: [],
  };
}

const GRID_ROWS = 6;
const ROW_LENGTH = 7;

// Same header-row-plus-rows wrapper classes on both the SHORT_DAY_NAMES
// header and every day row below, so the two stay column-aligned by
// sharing one layout definition rather than two hand-tuned copies that
// could drift apart. Deliberately NO column gap (mission-9/C5, Strange's
// B2 finding): a `gap-1` here put 11.9px of page background between two
// adjacent cells' pills, breaking a multi-day bar into visibly separate
// chips — a 33% gap on a 36.4px segment. The VERTICAL gap between the six
// week rows is unaffected; it lives on the separate `flex flex-col gap-1`
// wrapper below, not on this row-level class.
const ROW_CLASS = "grid grid-cols-7 px-1";

/**
 * The Sunday-first six-week grid (mission-9/C2b) — the one component that
 * turns monthLayout.ts's pure, per-row `assignLanes` output into what a
 * family actually sees: header row, six rows of MonthCell, pills, spanning
 * bars, "+N more". `assignLanes` is called ONCE PER ROW (never once for
 * the whole month), per that library's own contract — a multi-day event is
 * clipped to each row automatically, and drawing the week-break
 * CONTINUATION (open vs. closed bar ends) is this component's job, done
 * below with `daysEventCovers` on the day just outside each row.
 *
 * Rendered only once `today`/`anchor` have resolved client-side — see
 * CalendarViews.tsx, which owns the `today === null` guard.
 *
 * `tasks` (mission-14/C3) shares the SAME lane packer as `events` — see
 * `taskAsMonthEvent` above and the `eventById` construction below for how a
 * task becomes a pill without teaching `assignLanes` or MonthCell.tsx a
 * second shape (D1: "no second packer", same rule CV2 followed for the
 * timeline/Month split).
 *
 * mission-14/C3 shipped with a real, disclosed gap: MonthCell.tsx was
 * outside that contract's file boundary, so a completed task's pill was
 * pixel-identical to an open one. C3b closed the completed half —
 * `completedTaskIds` below was the plumbing that needed, since
 * MonthCell.tsx (now in bounds) does the actual rendering — but left a
 * SECOND gap disclosed at the time: an open task still rendered
 * identically to a real event, because the slot only ever said "completed
 * task" or "not that." mission-16/C2 closes it: `taskIds` below (every
 * task id due in this window, completed or not) plus `completedTaskIds`
 * together produce a real three-way `taskStatus` per slot. Lane assignment
 * and the "+N more" count are untouched either way: a task (open or
 * completed) is still just another {id, startAt, endAt, allDay} span to
 * `assignLanes`, exactly as before.
 */
export function MonthGrid({
  anchor,
  today,
  events,
  tasks,
  habitDays,
  windowStart,
  windowEnd,
  onOpenDay,
}: {
  anchor: Date;
  today: Date;
  events: CalendarEventView[];
  /** Tasks due within the fetched window — see the module comment above
   * `taskAsMonthEvent` and this component's own doc comment for how these
   * become pills. */
  tasks: CalendarTaskView[];
  /** The viewer's planned habit days within the fetched window. */
  habitDays: CalendarHabitDayView[];
  /** page.tsx's fetch bounds — passed straight to `isOutsideWindow` per
   * cell, exactly as Week/Day already do (see CalendarViews.tsx). */
  windowStart: Date;
  windowEnd: Date;
  /** Opens Day view anchored on the tapped day — see CalendarViews.tsx's
   * `openDay` for how this composes with the period cursor without
   * touching useCalendarPeriod.ts (outside this contract's boundary). */
  onOpenDay: (day: Date) => void;
}) {
  const gridDays = monthGridDays(anchor);
  // MonthLayoutEvent is a narrowed, id/span-only shape (monthLayout.ts may
  // only import mealPlanDates/calendarDates, never src/lib/types) — this
  // map is how a `MonthLaneSpan` gets back to the real title/people this
  // component needs to render. mission-14/C3: `eventById` now carries BOTH
  // real events and tasks (converted to a CalendarEventView-shaped proxy by
  // `taskAsMonthEvent` above), so `layoutEvents` — built FROM this map's own
  // values, not from `events` directly — automatically includes tasks too.
  // That's what makes tasks and events compete for the same three lanes and
  // share one "+N more" count, per D1's "no second packer": `assignLanes`
  // itself never learns tasks exist as a distinct thing, it just sees more
  // {id, startAt, endAt, allDay} spans.
  const eventById = new Map<string, CalendarEventView>([
    ...events.map((event) => [event.id, event] as const),
    ...tasks.flatMap((task) => {
      const asEvent = taskAsMonthEvent(task);
      return asEvent ? [[task.id, asEvent] as const] : [];
    }),
    ...habitDays.map((item) => [item.id, habitDayAsMonthEvent(item)] as const),
  ]);
  const layoutEvents: MonthLayoutEvent[] = Array.from(eventById.values()).map((event) => ({
    id: event.id,
    startAt: event.startAt,
    endAt: event.endAt,
    allDay: event.allDay,
  }));
  // C3b + mission-16/C2: `taskAsMonthEvent` reshapes a Task into a
  // CalendarEventView-shaped proxy that has no `completedAt` field at all
  // (a real event genuinely has none), so BOTH "is this a task at all" and
  // "is it completed" have to be looked up by id from the ORIGINAL `tasks`
  // array, never read off anything in `eventById`. An event's id can never
  // collide with a task's id (separate cuid-keyed tables), so a plain id
  // set is a safe lookup with no risk of a real event being mistaken for a
  // task of either status.
  const taskIds = new Set(tasks.map((task) => task.id));
  // Deadline-only tasks: MonthCell draws their Due mark (flag or word).
  const dueTaskIds = new Set(tasks.filter((task) => taskCalendarDay(task)?.isDue).map((task) => task.id));
  const completedTaskIds = new Set(
    tasks.filter((task) => task.completedAt !== null).map((task) => task.id),
  );

  // A planned habit day reads like a task (decision 157): the open box until
  // it is done, then the completed pill.
  const habitDayIds = new Set(habitDays.map((item) => item.id));
  const doneHabitDayIds = new Set(habitDays.filter((item) => item.done).map((item) => item.id));

  return (
    // One @container for the whole grid: MonthCell switches to 4 chips of
    // 12px titles from 48rem wide (mission-46/C2), by CSS alone.
    <div className="@container">
      <div className={`${ROW_CLASS} pb-1 text-center text-xs font-semibold uppercase tracking-wide text-muted`}>
        {SHORT_DAY_NAMES.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        {Array.from({ length: GRID_ROWS }, (_, rowIndex) => {
          const rowDays = gridDays.slice(rowIndex * ROW_LENGTH, (rowIndex + 1) * ROW_LENGTH);
          const { spans, overflowByDay } = assignLanes(rowDays, layoutEvents, WIDE_LANES);
          const phoneOverflow = phoneOverflowByDay({ spans, overflowByDay });

          // Constraint 1 (Vision, mission-9): a continuing bar may land on
          // a DIFFERENT lane in the row below, so continuity can only be
          // drawn per row, as open/closed bar ends — never a connector
          // that assumes the lane number carries across the break. A span
          // is "open" on an edge when the event also covers the day just
          // past that edge, checked once per span (not per column).
          const dayBeforeRow = addDays(rowDays[0], -1);
          const dayAfterRow = addDays(rowDays[ROW_LENGTH - 1], 1);

          const cellSlots: MonthCellSlot[][] = rowDays.map(() =>
            new Array(WIDE_LANES).fill(null) as MonthCellSlot[],
          );
          for (const span of spans) {
            const event = eventById.get(span.event.id);
            if (!event) continue; // defensive; every span's event came from `events`
            const continuesBefore =
              daysEventCovers(event.startAt, event.endAt, event.allDay, [dayBeforeRow]).length > 0;
            const continuesAfter =
              daysEventCovers(event.startAt, event.endAt, event.allDay, [dayAfterRow]).length > 0;
            // mission-16/C2: three-way, not a boolean — `completedTaskIds`
            // is checked first since a completed id is ALSO in `taskIds`
            // (completion doesn't remove a task from the "is a task at
            // all" set), and a real event id is in neither set, falling
            // through to `null`.
            const taskStatus: "open" | "completed" | null = completedTaskIds.has(event.id) || doneHabitDayIds.has(event.id)
              ? "completed"
              : taskIds.has(event.id) || habitDayIds.has(event.id)
                ? "open"
                : null;
            for (let col = span.startCol; col <= span.endCol; col++) {
              cellSlots[col][span.lane] = {
                event,
                showLabel: col === span.startCol,
                roundLeft: col === span.startCol && !continuesBefore,
                roundRight: col === span.endCol && !continuesAfter,
                taskStatus,
                taskDue: dueTaskIds.has(event.id),
              };
            }
          }

          return (
            <div key={rowIndex} className={ROW_CLASS}>
              {rowDays.map((day, col) => (
                <MonthCell
                  key={day.getTime()}
                  day={day}
                  today={today}
                  isCurrentMonth={isSameMonth(day, anchor)}
                  // monthGridDays pads this grid with up to 12 days from
                  // the neighbouring months, so a bare isSameDay would
                  // circle today's date on the wrong month's cell.
                  // isTodayCell (monthLayout.ts) is the one home for that
                  // guard now (mission-19/F1) — see its own comment.
                  isToday={isTodayCell(day, anchor, today)}
                  // Constraint 3 (Vision/mission-9): a bar the app DOES
                  // have real data for still renders through a not-loaded
                  // cell — this glyph means "there may be MORE we don't
                  // know about", not "we know nothing here", the same
                  // policy DaySection.tsx's NotLoadedCard already applies
                  // (fetched cards render alongside the caveat, not
                  // instead of it).
                  notLoaded={isOutsideWindow(day, windowStart, windowEnd)}
                  slots={cellSlots[col]}
                  overflow={overflowByDay[col]}
                  phoneOverflow={phoneOverflow[col]}
                  onOpen={() => onOpenDay(day)}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
