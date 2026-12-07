import {
  toHabitKind,
  toHabitLogStatus,
  toHabitMode,
  toHabitSchedule,
  toHabitSharing,
  toHabitIcon,
  toTimeOfDay,
  type HabitKind,
  type HabitMode,
  type HabitSchedule,
  type HabitSharing,
} from "../habitVocabulary";
import { toStarValue } from "../rewardVocabulary";
import { TIME_LIMITS, toHabitTrack, toPaceDays, toTimeUnit, type HabitTrack, type PaceDays, type TimeUnit } from "../habitHoursVocabulary";
import { calendarDateFromUtcMidnight, utcMidnightInstant, type CalendarDate } from "../householdDate";
import { toHabitPicture } from "./habitPictures";
import { scheduleFromRow } from "./schedule";
import type { HabitLogDay, ScheduleSpec, TimeEntry, Vacation } from "./types";

// Row-shaped glue between the stored habit tables and the pure engine, kept
// out of the server modules so it can be tested without a database. Nothing
// here imports Prisma: the shapes below are just the columns the engine needs.
// It also holds `refillSlots`, the slot rule for a reorder (the client list calls it
// directly; the server side reaches it through `participantWrites.ts`
// (`reorderHabits`)).
// Stored days are UTC midnight, so they are read once with
// `calendarDateFromUtcMidnight` and written with `utcMidnightInstant`.

/** The stored columns that decide a habit's schedule. */
export type StoredScheduleFields = {
  schedule: string;
  weekdays: string | null;
  times: number | null;
  anchorWeek: Date | null;
};

/** The stored columns that make a habit an hours habit. */
export type StoredHoursFields = {
  track: string;
  weeklyMinutes: number | null;
  paceDays: string | null;
  /** "hours" | "minutes" on a time habit, null on checks (mission 127). Optional so a reader that never selected it reads "hours". */
  timeUnit?: string | null;
  hoursSince: Date | null;
};

export type StoredLog = { day: Date; status: string; userId: string };
export type StoredVacation = { startDay: Date; endDay: Date };
export type StoredTimeEntry = { day: Date; minutes: number; userId: string };

export function timeEntryFromRow(row: StoredTimeEntry): TimeEntry {
  return { day: calendarDateFromUtcMidnight(row.day), minutes: row.minutes, userId: row.userId };
}

/** The engine's reading of an hours habit; null for a checks habit or one with no usable target. */
export function hoursFromRow(
  row: StoredHoursFields,
): { targetMinutes: number; paceDays: PaceDays; timeUnit: TimeUnit; since: CalendarDate | null } | null {
  if (toHabitTrack(row.track) !== "hours" || row.weeklyMinutes === null || !(row.weeklyMinutes > 0)) return null;
  return {
    targetMinutes: row.weeklyMinutes,
    paceDays: toPaceDays(row.paceDays),
    timeUnit: toTimeUnit(row.timeUnit),
    since: row.hoursSince ? calendarDateFromUtcMidnight(row.hoursSince) : null,
  };
}

export function logDayFromRow(row: StoredLog): HabitLogDay {
  return { day: calendarDateFromUtcMidnight(row.day), status: toHabitLogStatus(row.status), userId: row.userId };
}

export function vacationFromRow(row: StoredVacation): Vacation {
  return { start: calendarDateFromUtcMidnight(row.startDay), end: calendarDateFromUtcMidnight(row.endDay) };
}

/** The engine's reading of a stored habit; null when it cannot be scheduled (see `scheduleFromRow`). */
export function specFromRow(row: StoredScheduleFields): ScheduleSpec | null {
  return scheduleFromRow({
    schedule: row.schedule,
    weekdays: row.weekdays,
    times: row.times,
    anchorWeek: row.anchorWeek ? calendarDateFromUtcMidnight(row.anchorWeek) : null,
  });
}

/** True when two stored schedules differ, which is when streaks must be rebuilt. */
export function scheduleChanged(
  before: StoredScheduleFields & Partial<Omit<StoredHoursFields, "hoursSince">>,
  after: StoredScheduleFields & Partial<Omit<StoredHoursFields, "hoursSince">>,
): boolean {
  return (
    before.track !== after.track ||
    before.weeklyMinutes !== after.weeklyMinutes ||
    before.paceDays !== after.paceDays ||
    before.schedule !== after.schedule ||
    before.weekdays !== after.weekdays ||
    before.times !== after.times ||
    (before.anchorWeek?.getTime() ?? null) !== (after.anchorWeek?.getTime() ?? null)
  );
}

/**
 * Whose rows a check writes. "together" fans out to every participant; "each"
 * writes only the person it is for. Someone who is not a participant gets
 * nothing, so a stray id can never create a row.
 */
export function checkTargetUserIds(
  sharing: string,
  participantIds: readonly string[],
  forUserId: string,
): string[] {
  if (!participantIds.includes(forUserId)) return [];
  return toHabitSharing(sharing) === "together" ? [...participantIds] : [forUserId];
}

/** One person's checks out of a habit's logs (a Together habit stores one row per participant). */
export function logsForUser(logs: readonly HabitLogDay[], userId: string): HabitLogDay[] {
  return logs.filter((log) => log.userId === userId);
}

/** The editable columns of a habit. `undefined` means "leave as is"; `null` clears. */
export type HabitFields = {
  title?: string;
  kind?: HabitKind;
  mode?: HabitMode;
  icon?: string | null;
  picture?: string | null;
  lifeArea?: string | null;
  timeOfDay?: string | null;
  schedule?: HabitSchedule;
  weekdays?: string | null;
  times?: number | null;
  anchorWeek?: CalendarDate | null;
  carryOver?: boolean;
  sharing?: HabitSharing;
  isPrivate?: boolean;
  createdById?: string | null;
  /** "hours" forces the fixed storage shape (see `habitColumns`). */
  track?: HabitTrack;
  /** Hours habits only: the week's goal in minutes. */
  weeklyMinutes?: number | null;
  paceDays?: PaceDays | null;
  /** Time habits only: how the habit counts. Only read when `track` is given. */
  timeUnit?: TimeUnit | null;
  /** Stars a check pays; null clears. Hours habits never carry stars. */
  stars?: number | null;
};

export type HabitColumns = {
  title?: string;
  kind?: string;
  mode?: string;
  icon?: string | null;
  picture?: string | null;
  lifeArea?: string | null;
  timeOfDay?: string | null;
  schedule?: string;
  weekdays?: string | null;
  times?: number | null;
  anchorWeek?: Date | null;
  carryOver?: boolean;
  sharing?: string;
  isPrivate?: boolean;
  createdById?: string | null;
  track?: string;
  weeklyMinutes?: number | null;
  paceDays?: string | null;
  timeUnit?: string | null;
  stars?: number | null;
};

/**
 * The columns to write for some fields: vocabulary repaired by the `to*`
 * narrowers, the title trimmed, times a whole number, the anchor week at UTC
 * midnight. Only the keys that were given come out, so it serves both create
 * and update. Giving `track` is giving the whole hours shape: "hours" forces
 * schedule weekly, times 1, a build habit that is not a chore, each person's
 * own, no carry-over, with the goal clamped to the target limits (the default
 * when none is given, by the unit) and the pace repaired; "checks" clears the goal, unit and pace.
 */
export function habitColumns(fields: HabitFields): HabitColumns {
  const out: HabitColumns = {};
  if (fields.title !== undefined) out.title = fields.title.trim();
  if (fields.kind !== undefined) out.kind = toHabitKind(fields.kind);
  if (fields.mode !== undefined) out.mode = toHabitMode(fields.mode);
  if (fields.icon !== undefined) out.icon = toHabitIcon(fields.icon);
  if (fields.picture !== undefined) {
    out.picture = toHabitPicture(fields.picture);
  }
  if (fields.lifeArea !== undefined) out.lifeArea = fields.lifeArea;
  if (fields.timeOfDay !== undefined) out.timeOfDay = toTimeOfDay(fields.timeOfDay);
  if (fields.schedule !== undefined) out.schedule = toHabitSchedule(fields.schedule);
  if (fields.weekdays !== undefined) out.weekdays = fields.weekdays;
  if (fields.times !== undefined) out.times = fields.times === null ? null : Math.trunc(fields.times);
  if (fields.anchorWeek !== undefined) {
    out.anchorWeek = fields.anchorWeek === null ? null : utcMidnightInstant(fields.anchorWeek);
  }
  if (fields.carryOver !== undefined) out.carryOver = fields.carryOver;
  if (fields.sharing !== undefined) out.sharing = toHabitSharing(fields.sharing);
  if (fields.isPrivate !== undefined) out.isPrivate = fields.isPrivate;
  if (fields.createdById !== undefined) out.createdById = fields.createdById;
  if (fields.weeklyMinutes !== undefined) out.weeklyMinutes = fields.weeklyMinutes === null ? null : Math.trunc(fields.weeklyMinutes);
  if (fields.paceDays !== undefined) out.paceDays = fields.paceDays === null ? null : toPaceDays(fields.paceDays);
  if (fields.stars !== undefined) out.stars = toStarValue(fields.stars);
  if (fields.track !== undefined) {
    out.track = toHabitTrack(fields.track);
    if (out.track === "hours") {
      const timeUnit = toTimeUnit(fields.timeUnit);
      const { targetMin, targetMax, targetStep, targetDefault } = TIME_LIMITS[timeUnit];
      const given = fields.weeklyMinutes ?? targetDefault;
      const minutes = Number.isFinite(given) ? Math.round(Math.trunc(given) / targetStep) * targetStep : targetDefault;
      Object.assign(out, {
        schedule: "weekly",
        times: 1,
        weekdays: null,
        anchorWeek: null,
        kind: "habit",
        mode: "build",
        sharing: "each",
        carryOver: false,
        stars: null,
        weeklyMinutes: Math.min(Math.max(minutes, targetMin), targetMax),
        timeUnit,
        paceDays: toPaceDays(fields.paceDays),
      });
    } else {
      out.weeklyMinutes = null;
      out.paceDays = null;
      out.timeUnit = null;
    }
  }
  return out;
}

/**
 * The one slot rule for a reorder (mission 89): the items of `order` that are
 * in `wanted` take `wanted`'s order in the slots they held; every other item
 * keeps its slot, so a hidden or archived habit never moves. Ids in `wanted`
 * that are not in `order` are ignored, and a repeat counts once.
 */
export function refillSlots<T>(order: readonly T[], wanted: readonly T[]): T[] {
  const held = new Set(order);
  const sequence = [...new Set(wanted)].filter((item) => held.has(item));
  const taking = new Set(sequence);
  let next = 0;
  return order.map((item) => (taking.has(item) ? sequence[next++] : item));
}
