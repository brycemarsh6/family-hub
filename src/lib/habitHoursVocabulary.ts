// The words and limits of an hours habit (mission 37): how a habit is
// tracked, which days the daily pace counts, and the entry and target
// limits. No imports, so any lib file may take words from it without risking
// a cycle (the same rule as habitVocabulary.ts).

export const HABIT_TRACKS = ["checks", "hours"] as const;
export type HabitTrack = (typeof HABIT_TRACKS)[number];

/** Anything unknown is "checks", the way every habit worked before hours. */
export function toHabitTrack(raw: unknown): HabitTrack {
  return HABIT_TRACKS.find((track) => track === raw) ?? "checks";
}

/** Which days "about N a day" counts: Monday to Saturday, or every day. */
export const PACE_DAYS = ["monsat", "every"] as const;
export type PaceDays = (typeof PACE_DAYS)[number];

/** Anything unknown is "monsat", the default (Bryce, 2026-11-06). */
export function toPaceDays(raw: unknown): PaceDays {
  return PACE_DAYS.find((days) => days === raw) ?? "monsat";
}

/** How a time habit counts and reads (mission 127). Entries and goals are stored in minutes either way. */
export const TIME_UNITS = ["hours", "minutes"] as const;
export type TimeUnit = (typeof TIME_UNITS)[number];

/** Anything unknown is "hours", the way every time habit worked before minutes. */
export function toTimeUnit(raw: unknown): TimeUnit {
  return TIME_UNITS.find((unit) => unit === raw) ?? "hours";
}

/** The limits of each unit, all in minutes. The one source of truth for entries, goals and pace. */
export const TIME_LIMITS = {
  hours: {
    entryStep: 30,
    /** What the server accepts for an entry: any whole multiple of this, from `entryMin` to `entryMax` (mission 47). The sheet's stepper keeps `entryStep`. */
    entryGrain: 15,
    entryMin: 30,
    entryMax: 720,
    entryDefault: 60,
    targetStep: 60,
    targetMin: 60,
    targetMax: 4800,
    targetDefault: 300,
    /** The pace ("about N a day") rounds up to the next multiple of this many minutes. */
    paceStep: 15,
    /** The amounts the log sheet's chips jump to (decision 182). */
    chips: [30, 60, 120],
  },
  minutes: {
    entryStep: 5,
    entryGrain: 5,
    entryMin: 5,
    entryMax: 720,
    entryDefault: 30,
    targetStep: 15,
    targetMin: 15,
    targetMax: 600,
    targetDefault: 60,
    paceStep: 5,
    chips: [15, 30, 45, 60],
  },
} as const satisfies Record<TimeUnit, {
  entryStep: number; entryGrain: number; entryMin: number; entryMax: number; entryDefault: number;
  targetStep: number; targetMin: number; targetMax: number; targetDefault: number; paceStep: number; chips: readonly number[];
}>;

/** An hours habit's limits (entries in minutes, the target in whole hours), read from `TIME_LIMITS.hours`. */
export const HOURS_LIMITS = {
  entryStep: TIME_LIMITS.hours.entryStep,
  entryGrain: TIME_LIMITS.hours.entryGrain,
  entryMin: TIME_LIMITS.hours.entryMin,
  entryMax: TIME_LIMITS.hours.entryMax,
  entryDefault: TIME_LIMITS.hours.entryDefault,
  targetMinHours: TIME_LIMITS.hours.targetMin / 60,
  targetMaxHours: TIME_LIMITS.hours.targetMax / 60,
  targetDefaultHours: TIME_LIMITS.hours.targetDefault / 60,
  paceStep: TIME_LIMITS.hours.paceStep,
  chips: TIME_LIMITS.hours.chips,
} as const;

/** The words refusing an entry, by unit. */
export function entryRefusal(unit: TimeUnit): string {
  return unit === "minutes" ? "Pick a time from 5 minutes to 12 hours, in 5-minute steps." : "Pick a time from half an hour to 12 hours, in quarter hours.";
}

/** Whether `minutes` is an entry the server accepts for a habit counting in `unit`: a whole number from the unit's smallest entry to its largest, on its grain. The one rule behind the log action and the Assistant API. */
export function checkEntryMinutes(minutes: unknown, unit: TimeUnit): minutes is number {
  const { entryGrain, entryMin, entryMax } = TIME_LIMITS[unit];
  return typeof minutes === "number" && Number.isInteger(minutes) && minutes >= entryMin && minutes <= entryMax && minutes % entryGrain === 0;
}

/** "hour" up to and including one hour ("1 hour", "½ hour"), else "hours". */
export function unitFor(minutes: number): "hour" | "hours" {
  return minutes > 0 && minutes <= 60 ? "hour" : "hours";
}

/** The refusal for a weekly goal outside a unit's range, in words. */
export function targetRefusal(unit: TimeUnit): string {
  const { targetMin, targetMax } = TIME_LIMITS[unit];
  return unit === "minutes" ? `Pick ${targetMin} to ${targetMax} minutes a week.` : `Pick ${targetMin / 60} to ${targetMax / 60} hours a week.`;
}

/** The weekly goal alone, in whole minutes: a multiple of the unit's step inside its range. Answers the stored minutes, or the words to show. */
export function checkWeeklyTarget(weeklyMinutes: unknown, unit: TimeUnit): { weeklyMinutes: number } | { error: string } {
  const { targetMin, targetMax, targetStep } = TIME_LIMITS[unit];
  if (typeof weeklyMinutes !== "number" || !Number.isInteger(weeklyMinutes) || weeklyMinutes < targetMin || weeklyMinutes > targetMax || weeklyMinutes % targetStep !== 0) {
    return { error: targetRefusal(unit) };
  }
  return { weeklyMinutes };
}

/**
 * The one check of a weekly goal, unit and pace choice, for the habit form and
 * the plan sheet alike: a known unit, a goal the unit allows, and a known pace.
 * Answers the stored minutes, or the words to show.
 */
export function checkTimeTarget(weeklyMinutesRaw: unknown, unitRaw: unknown, paceRaw: unknown): { weeklyMinutes: number; timeUnit: TimeUnit; paceDays: PaceDays } | { error: string } {
  if (toTimeUnit(unitRaw) !== unitRaw) return { error: "Pick hours or minutes." };
  const unit = toTimeUnit(unitRaw);
  const target = checkWeeklyTarget(weeklyMinutesRaw, unit);
  if ("error" in target) return target;
  if (toPaceDays(paceRaw) !== paceRaw) return { error: "Pick which days to count." };
  return { weeklyMinutes: target.weeklyMinutes, timeUnit: unit, paceDays: toPaceDays(paceRaw) };
}

/** The phrases that join the numbers on a row (decisions 187 to 190), with their separators. */
export const HOURS_PHRASES = {
  left: "left",
  done: " · done",
  today: " · today",
  hoursHabit: "Hours habit",
  aboutADay: (amount: string) => ` · about ${amount} a day`,
} as const;

/** The words on the form's Track choice (decision 193): the label and the line under "Track" for the lit one. */
export const TRACK_LABELS: Record<HabitTrack, { label: string; hint: string }> = {
  checks: { label: "Checks", hint: "Tap once when done" },
  hours: { label: "Time", hint: "Log time toward a weekly goal" },
};

/** The words on the form's "Count in" choice (mission 127). */
export const TIME_UNIT_LABELS: Record<TimeUnit, string> = { hours: "Hours", minutes: "Minutes" };

/** The words on "Count days left as" (decisions 183, 193). */
export const PACE_LABELS: Record<PaceDays, { label: string; hint: string }> = {
  monsat: { label: "Mon to Sat", hint: "Skip Sundays" },
  every: { label: "Every day", hint: "Sun to Sat" },
};

/**
 * What the editor starts from for a habit's Manage item: a time habit opens
 * as Time with its own goal, unit and pace, anything else as Checks. Takes the
 * item's `hours` as it is (null for a checks habit).
 */
export function hoursInitialOf(hours: { weeklyMinutes: number; paceDays: string; timeUnit?: TimeUnit } | null): { track: HabitTrack; weeklyMinutes: number | null; paceDays: string | null; timeUnit: TimeUnit | null } {
  return hours
    ? { track: "hours", weeklyMinutes: hours.weeklyMinutes, paceDays: hours.paceDays, timeUnit: toTimeUnit(hours.timeUnit) }
    : { track: "checks", weeklyMinutes: null, paceDays: null, timeUnit: null };
}

/** The words of the log sheet (decision 191). */
export const LOG_SHEET_WORDS = {
  title: (habitTitle: string) => `Add time to ${habitTitle}`,
  day: { today: "Today", yesterday: "Yesterday", other: "Other day" },
  button: (amount: string) => `Add ${amount}`,
  saving: "Saving…",
  afterThis: (text: string) => `After this: ${text}`,
} as const;
