import { HABIT_TIMES_LIMITS, timesRangeMessage } from "./habitVocabulary";
import { HABIT_TRACKS, checkTimeTarget, type HabitTrack, type PaceDays, type TimeUnit } from "./habitHoursVocabulary";
import {
  GOAL_OWNERSHIPS,
  GOAL_OWNERSHIP_LABELS,
  TOGETHER_BOARD,
  toGoalVisibility,
  toHabitPeriod,
  toLifeArea,
  toPlanKind,
  type GoalOwnership,
  type GoalVisibility,
  type HabitPeriod,
  type LifeArea,
  type PlanKind,
  type VisionBoardKey,
} from "./goalVocabulary";
import {
  buildPlanItemView,
  paceStatus,
  progressFraction,
  type PaceStatus,
  type PlanItemRow,
  type PlanHabit,
  type PlanItemView,
} from "./goalsProgress";
import type { HabitFields } from "./habits/habitRows";
import { calendarDaysBetween, parseDateParam, type CalendarDate } from "./householdDate";

// Plans & Goals' pure rules: who a goal belongs to and who may see, change or
// log it, what the goal and plan forms may submit, and how a goal is built
// into a view. No db, no React. The progress math (windows, counts, pace,
// formatting) is in goalsProgress.ts, whose row and view types are
// re-exported here so callers keep one import path.

export type { PaceStatus, PlanHabit, PlanItemRow, PlanItemView } from "./goalsProgress";

/**
 * `throughTablet` is the wall tablet's "who's viewing" lens (mission 114): the
 * viewer is a person's id, but the screen is the shared tablet. It sees no
 * private goal (not even that person's own) and has the Tablet's real rights
 * (never edits, logs only on Together), so a tile never offers a button the
 * server would refuse.
 */
export type Viewer = { userId: string; isDevice: boolean; throughTablet?: true };

export type GoalRow = {
  id: string;
  title: string;
  area: LifeArea;
  why: string | null;
  /** null = an ongoing goal, with no end date. */
  targetDate: Date | null;
  ownerId: string | null;
  owner: { id: string; displayName: string; avatarColor: string } | null;
  visibility: GoalVisibility;
  measureUnit: string | null;
  startValue: number | null;
  targetValue: number | null;
  currentValue: number | null;
  checkedInAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
};

export type GoalView = GoalRow & {
  items: PlanItemView[];
  /** Newest first. Empty unless the reader loaded them (only a single goal's page does). */
  checkIns: { id: string; value: number; at: Date }[];
  progress: number;
  pace: PaceStatus;
  canEdit: boolean;
  canLog: boolean;
};

export type PlansPageData = { today: CalendarDate; weekStart: CalendarDate; goals: GoalView[] };

// ---- Policy: a goal with no owner is "Together" ----
// Every place that asks whose a goal is, or whether it is private, asks here.

type Owned = Pick<GoalRow, "ownerId" | "visibility">;

/** Mine (it has an owner) or Together (it has none). */
export function goalOwnership(goal: Pick<GoalRow, "ownerId">): GoalOwnership {
  return goal.ownerId === null ? "together" : "mine";
}

/** Whose a goal is to this viewer: theirs, nobody's in particular, or someone else's. */
export function whoseGoal(goal: Pick<GoalRow, "ownerId">, viewerId: string): "mine" | "together" | "theirs" {
  if (goal.ownerId === null) return "together";
  return goal.ownerId === viewerId ? "mine" : "theirs";
}

export function isPrivateGoal(goal: Pick<GoalRow, "visibility">): boolean {
  return goal.visibility === "private";
}

/** A goal with no target date: it has no deadline and no pace line. */
export function isOngoingGoal(goal: { targetDate: Date | null }): boolean {
  return goal.targetDate === null;
}

/** Whether a goal sits on a vision board: the Together board holds Together goals, a person's holds theirs. */
export function goalOnBoard(goal: Pick<GoalRow, "ownerId">, board: VisionBoardKey): boolean {
  return board === TOGETHER_BOARD ? goal.ownerId === null : goal.ownerId === board;
}

/** A private goal is seen by its owner only (a private goal with no owner by nobody), and never through the tablet lens. */
export function canSee(goal: Owned, viewer: Viewer): boolean {
  if (!isPrivateGoal(goal)) return true;
  if (viewer.throughTablet) return false;
  return goal.ownerId !== null && goal.ownerId === viewer.userId;
}

/** Shared devices (and the tablet lens) never change goals; Together is anyone's; Mine is its owner's. */
export function canEdit(goal: Owned, viewer: Viewer): boolean {
  if (viewer.isDevice || viewer.throughTablet) return false;
  return goal.ownerId === null || goal.ownerId === viewer.userId;
}

/** Like canEdit, except a shared device may log on a Together goal. Through the tablet lens only Together, never the person's own. */
export function canLog(goal: Owned, viewer: Viewer): boolean {
  if (viewer.throughTablet) return goal.ownerId === null;
  return goal.ownerId === null || goal.ownerId === viewer.userId;
}

/**
 * Whether a viewer counts a goal in a scope. A shared device, or the
 * "everyone" scope, keeps all of them; otherwise the viewer's own and Together
 * ones (not someone else's). Completed or not is a separate question.
 */
export function countsInScope(goal: Pick<GoalRow, "ownerId">, viewer: Viewer, scope: "mine" | "everyone"): boolean {
  return viewer.isDevice || scope === "everyone" || whoseGoal(goal, viewer.userId) !== "theirs";
}

/** The active goals (not completed) a viewer counts on This week and the dashboard tile. */
export function goalsInScope<G extends Pick<GoalRow, "ownerId" | "completedAt">>(
  goals: G[],
  viewer: Viewer,
  scope: "mine" | "everyone",
): G[] {
  return goals.filter((goal) => goal.completedAt === null && countsInScope(goal, viewer, scope));
}

// ---- Validation ----

export type GoalInput = {
  title: string;
  area: LifeArea;
  why: string | null;
  /** null = Ongoing. */
  targetDate: CalendarDate | null;
  ownership: GoalOwnership;
  visibility: GoalVisibility;
  measure: { unit: string; start: number; target: number } | null;
};

/**
 * `track` is left out when the form was not asked about it (an edit keeps the
 * habit's Track). "hours" carries the whole hours shape and is always stored as
 * one time a week.
 */
export type PlanItemInput = {
  title: string;
  kind: PlanKind;
  timesPerPeriod: number | null;
  period: HabitPeriod | null;
  track?: HabitTrack;
  weeklyMinutes?: number;
  timeUnit?: TimeUnit;
  paceDays?: PaceDays;
};

// The form limits, shared by these checks and the inputs' maxLength.
export const GOAL_TITLE_MAX = 120;
export const GOAL_WHY_MAX = 500;
export const MEASURE_UNIT_MAX = 12;
/** The most checks a period holds with one check a day: a day has one, a week seven, a month 31. */
export const HABIT_TIMES_MAX: Record<HabitPeriod, number> = { day: 1, week: HABIT_TIMES_LIMITS.weekly, month: HABIT_TIMES_LIMITS.monthly };
const PAST_DATE = "Pick a target date that isn't in the past.";

function isRecord(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}

function validateMeasure(raw: unknown): { ok: GoalInput["measure"] } | { error: string } {
  if (raw === null || raw === undefined) return { ok: null };
  if (!isRecord(raw)) return { error: "Fill in the number to track, or turn it off." };
  const unit = typeof raw.unit === "string" ? raw.unit.trim() : "";
  if (unit.length < 1 || unit.length > MEASURE_UNIT_MAX) return { error: `Name the unit in 1 to ${MEASURE_UNIT_MAX} characters.` };
  const { start, target } = raw;
  if (typeof start !== "number" || !Number.isFinite(start)) return { error: "Enter a starting number." };
  if (typeof target !== "number" || !Number.isFinite(target)) return { error: "Enter a target number." };
  if (start === target) return { error: "The target needs to be different from the starting number." };
  return { ok: { unit, start, target } };
}

function validTitle(raw: unknown, what: string): { title: string } | { error: string } {
  const title = typeof raw === "string" ? raw.trim() : "";
  if (title.length < 1) return { error: `Give the ${what} a name.` };
  if (title.length > GOAL_TITLE_MAX) return { error: `Keep the name to ${GOAL_TITLE_MAX} characters or fewer.` };
  return { title };
}

/** The earlier of two days (ties give the first). */
export function earlierDate(a: CalendarDate, b: CalendarDate) {
  return calendarDaysBetween(a, b) >= 0 ? a : b;
}

/** `options.earliest` (default today) is the earliest date allowed, so an overdue goal can keep its own. */
export function validateGoalInput(
  raw: unknown, today: CalendarDate, options?: { earliest?: CalendarDate },
): { ok: GoalInput } | { error: string } {
  if (!isRecord(raw)) return { error: "That goal didn't come through. Try again." };
  const named = validTitle(raw.title, "goal");
  if ("error" in named) return named;
  const area = toLifeArea(raw.area);
  if (!area) return { error: "Pick a life area." };
  const ownership = GOAL_OWNERSHIPS.find((o) => o === raw.ownership);
  if (!ownership) {
    return { error: `Pick whether the goal is ${GOAL_OWNERSHIP_LABELS.mine} or ${GOAL_OWNERSHIP_LABELS.together}.` };
  }
  const visibility = toGoalVisibility(raw.visibility);
  if (visibility === "private" && ownership !== "mine") return { error: "Only a goal that's yours can be private." };
  if (raw.why != null && typeof raw.why !== "string") return { error: "The why needs to be words." };
  const why = typeof raw.why === "string" ? raw.why.trim() : "";
  if (why.length > GOAL_WHY_MAX) return { error: `Keep the why to ${GOAL_WHY_MAX} characters or fewer.` };
  // Ongoing is only ever the form's explicit `ongoing: true`; a blank date alone is still an error.
  const ongoing = raw.ongoing === true;
  const targetDate = ongoing ? null : typeof raw.targetDate === "string" ? parseDateParam(raw.targetDate) : null;
  if (!ongoing && !targetDate) return { error: "Pick a target date." };
  if (targetDate && calendarDaysBetween(options?.earliest ?? today, targetDate) < 0) return { error: PAST_DATE };
  const measure = validateMeasure(raw.measure);
  if ("error" in measure) return measure;
  return { ok: { title: named.title, area, why: why || null, targetDate, ownership, visibility, measure: measure.ok } };
}

export function validatePlanItemInput(raw: unknown): { ok: PlanItemInput } | { error: string } {
  if (!isRecord(raw)) return { error: "That plan didn't come through. Try again." };
  const named = validTitle(raw.title, "plan");
  if ("error" in named) return named;
  const { title } = named;
  const kind = toPlanKind(raw.kind);
  if (!kind) return { error: "Pick habit, step, or reminder." };
  const times = raw.timesPerPeriod ?? null;
  const period = raw.period ?? null;
  const track = raw.track ?? undefined;
  if (kind !== "habit") {
    if (times !== null || period !== null || track !== undefined) return { error: "Only a habit repeats." };
    return { ok: { title, kind, timesPerPeriod: null, period: null } };
  }
  if (track !== undefined && !(HABIT_TRACKS as readonly unknown[]).includes(track)) return { error: "Pick checks or time." };
  if (track === "hours") {
    const target = checkTimeTarget(raw.weeklyMinutes, raw.timeUnit, raw.paceDays);
    if ("error" in target) return target;
    return { ok: { title, kind, timesPerPeriod: 1, period: "week", track, weeklyMinutes: target.weeklyMinutes, timeUnit: target.timeUnit, paceDays: target.paceDays } };
  }
  const habitPeriod = toHabitPeriod(period);
  if (!habitPeriod) return { error: "Pick every day, a week, or a month." };
  const max = HABIT_TIMES_MAX[habitPeriod];
  if (typeof times !== "number" || !Number.isInteger(times) || times < 1 || times > max) {
    return { error: habitPeriod === "day" ? "A habit gets one check a day." : timesRangeMessage(max) };
  }
  return { ok: { title, kind, timesPerPeriod: times, period: habitPeriod, ...(track === "checks" ? { track } : {}) } };
}

/**
 * The Habit fields a habit plan item stands for: every day, N a week or N a
 * month; "build" mode, the goal's life area, one shared check for a Together
 * goal and one each for a Mine goal (private when the goal is). A time item
 * carries its Track, unit and the whole hours shape (one time a week, each person's
 * own, even under a Together goal); an item with no Track says nothing about it.
 */
export function habitInputFromPlan(
  input: PlanItemInput,
  goal: { ownerId: string | null; visibility: string; area: string },
): HabitFields & { title: string; schedule: string } {
  const hours = input.track === "hours";
  const schedule = hours ? "weekly" : input.period === "day" ? "daily" : input.period === "month" ? "monthly" : "weekly";
  return {
    title: input.title,
    kind: "habit",
    mode: "build",
    schedule,
    times: hours ? 1 : schedule === "daily" ? null : input.timesPerPeriod,
    lifeArea: goal.area,
    sharing: goal.ownerId === null && !hours ? "together" : "each",
    isPrivate: toGoalVisibility(goal.visibility) === "private",
    ...(input.track === undefined ? {} : { track: input.track }),
    ...(hours ? { weeklyMinutes: input.weeklyMinutes, timeUnit: input.timeUnit, paceDays: input.paceDays } : {}),
  };
}

/** A plan item's repeat for an existing habit, the inverse of `habitInputFromPlan`: daily is "day", monthly "month", anything else "week"; no count is 1. */
export function planRepeatForHabit(schedule: string, times: number | null): { timesPerPeriod: number; period: "day" | "week" | "month" } {
  const period = schedule === "daily" ? "day" : schedule === "monthly" ? "month" : "week";
  return { timesPerPeriod: period === "day" ? 1 : (times ?? 1), period };
}

/**
 * Whose row a tap writes. A Mine goal's habit is its owner's. A Together
 * habit checks for everyone, so any participant will do: the tapper when they
 * are one, otherwise (the wall tablet, someone who joined later) the first.
 */
export function habitCheckTarget(
  goal: { ownerId: string | null },
  viewerId: string,
  participantIds: readonly string[],
): string {
  if (goal.ownerId !== null) return goal.ownerId;
  return participantIds.includes(viewerId) ? viewerId : (participantIds[0] ?? viewerId);
}

/**
 * Whose hours a goal screen shows and logs for (decision 198): the person
 * `habitCheckTarget` names, when they are on the habit; otherwise nobody.
 */
export function hoursSubject(goal: { ownerId: string | null }, viewerId: string, participantIds: readonly string[]): string | null {
  const target = habitCheckTarget(goal, viewerId, participantIds);
  return participantIds.includes(target) ? target : null;
}

/** The habit as a goal's plan reads it: an hours habit gets its subject (`hoursSubject`) written on; anything else comes back as it was. */
export function planHabitFor<H extends PlanHabit & { participantIds: readonly string[] }>(habit: H, goal: { ownerId: string | null }, viewerId: string): H {
  return habit.hours ? { ...habit, hours: { ...habit.hours, forUserId: hoursSubject(goal, viewerId, habit.participantIds) } } : habit;
}

/** Who a new habit is for: the owner of a Mine goal, the whole household for a Together one. */
export function habitParticipantsFor(goal: { ownerId: string | null }): string[] | "household" {
  return goal.ownerId !== null ? [goal.ownerId] : "household";
}

/** The first step not yet done, by sortOrder (ties keep the given order). */
export function nextStep(items: PlanItemRow[]): PlanItemRow | null {
  let next: PlanItemRow | null = null;
  for (const item of items) {
    if (item.kind !== "step" || item.doneAt !== null) continue;
    if (next === null || item.sortOrder < next.sortOrder) next = item;
  }
  return next;
}

export function buildGoalView(
  goal: GoalRow,
  items: PlanItemRow[],
  habits: ReadonlyMap<string, PlanHabit>,
  viewer: Viewer,
  today: CalendarDate,
): GoalView {
  return {
    ...goal,
    items: items.map((item) => buildPlanItemView(item, item.habitId ? (habits.get(item.habitId) ?? null) : null, today)),
    checkIns: [],
    progress: progressFraction(goal),
    pace: paceStatus(goal, today),
    canEdit: canEdit(goal, viewer),
    canLog: canLog(goal, viewer),
  };
}
