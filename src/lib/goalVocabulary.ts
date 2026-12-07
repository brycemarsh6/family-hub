import { BriefcaseBusiness, Church, HeartHandshake, HeartPulse, Sprout, Tent } from "lucide-react";

// Plans & Goals' one vocabulary: life areas, plan item kinds, habit periods,
// who can see a goal and whose it is. Lives beside navMode.ts rather than in
// constants.ts (which is at its line cap). No React components or db access:
// the lucide icon references are plain values, the same as nav.ts, so this
// file is importable from a Server Action and a client component alike.
// No Prisma enums: the database stores these as plain strings and the
// `to*` narrowers below repair anything unexpected.

/** The six life areas, in the order the Goals list groups them. */
export const LIFE_AREAS = [
  { key: "spiritual", label: "Spiritual", short: "Spiritual", icon: Church },
  { key: "health", label: "Health & Wellness", short: "Health", icon: HeartPulse },
  { key: "growth", label: "Personal Growth", short: "Growth", icon: Sprout },
  {
    key: "relationships",
    label: "Relationships & Connections",
    short: "Relationships",
    icon: HeartHandshake,
  },
  // `financial` is Work & Money now; the key stays so saved goals keep their area.
  { key: "financial", label: "Work & Money", short: "Work & Money", icon: BriefcaseBusiness },
  { key: "fun", label: "Fun & Adventure", short: "Fun", icon: Tent },
] as const;

export type LifeArea = (typeof LIFE_AREAS)[number]["key"];

/** Narrows a stored or submitted value to a LifeArea; null for anything unknown. */
export function toLifeArea(raw: unknown): LifeArea | null {
  return LIFE_AREAS.find((area) => area.key === raw)?.key ?? null;
}

export function lifeAreaInfo(key: LifeArea) {
  return LIFE_AREAS.find((area) => area.key === key) ?? LIFE_AREAS[0];
}

/** What a goal with no end date is called, on the form chip, the card tag and the goal page. */
export const ONGOING_LABEL = "Ongoing";

export const PLAN_KINDS = ["habit", "step", "reminder"] as const;

export type PlanKind = (typeof PLAN_KINDS)[number];

export const PLAN_KIND_LABELS: Record<PlanKind, { label: string; hint: string }> = {
  habit: { label: "Habit", hint: "repeats" },
  step: { label: "Step", hint: "do it once" },
  reminder: { label: "Reminder", hint: "just keep in mind" },
};

export function toPlanKind(raw: unknown): PlanKind | null {
  return PLAN_KINDS.find((kind) => kind === raw) ?? null;
}

export const HABIT_PERIODS = ["day", "week", "month"] as const;

export type HabitPeriod = (typeof HABIT_PERIODS)[number];

export function toHabitPeriod(raw: unknown): HabitPeriod | null {
  return HABIT_PERIODS.find((period) => period === raw) ?? null;
}

export const GOAL_VISIBILITIES = ["shared", "private"] as const;

export type GoalVisibility = (typeof GOAL_VISIBILITIES)[number];

/** Anything unknown is "private": a goal fails closed, hidden from everyone but its owner. */
export function toGoalVisibility(raw: unknown): GoalVisibility {
  return GOAL_VISIBILITIES.find((option) => option === raw) ?? "private";
}

/** The Goals board's line under a life area that has no goals (wide board only). */
export const GOAL_BOARD_EMPTY_AREA = "No goals here yet";

export const GOAL_OWNERSHIPS = ["mine", "together"] as const;

export type GoalOwnership = (typeof GOAL_OWNERSHIPS)[number];

export const GOAL_OWNERSHIP_LABELS: Record<GoalOwnership, string> = {
  mine: "Mine",
  together: "Together",
};

export const PERIOD_LABELS: Record<HabitPeriod, string> = { day: "Every day", week: "a week", month: "a month" };

/** How far ahead a vision statement looks, in years. */
export const VISION_HORIZONS = [5, 10, 15] as const;

export type VisionHorizon = (typeof VISION_HORIZONS)[number];

export const DEFAULT_VISION_HORIZON: VisionHorizon = 10;

/** The horizon a goal's page quotes its area's vision at. */
export const GOAL_PAGE_VISION_HORIZON: VisionHorizon = 10;

/** The Together vision board's key; a person's board is keyed by their user id. */
export const TOGETHER_BOARD = "together";

/** `TOGETHER_BOARD`, or a user id for a person's board. */
export type VisionBoardKey = string;

/** Narrows a number or its string ("5", "10", "15") to a VisionHorizon; null for anything else. */
export function toVisionHorizon(raw: unknown): VisionHorizon | null {
  if (typeof raw === "string") return VISION_HORIZONS.find((years) => String(years) === raw) ?? null;
  return VISION_HORIZONS.find((years) => years === raw) ?? null;
}

/** The Goals tile's list heading when goals are picked (decision 149). */
export const GOALS_TILE_PICKED_HEADING = "Still to do in the goals you picked:";
/** The Goals tile's "Still to do" line when goals are picked and none of their habits has taps left (decision 136). */
export const GOALS_TILE_PICKED_EMPTY = "Nothing left in the goals you picked";

/** The words the Small and Large Goals widgets add (mission 126, decisions 304, 305). */
export const GOALS_WIDGET_WORDS = {
  /** The header of the Small and Large widgets (decision 308); Medium keeps "Goals this week". */
  title: "Goals",
  /** Under a week ring: what the count is of. */
  thisWeek: "this week",
  /** Under a ring, and in a Large row, for a goal with no number and no habits this week. */
  noHabits: "No habits this week",
  noHabitsShort: "No habits",
  /** A Large row's right-hand label for a week count: "3 of 5 this wk". */
  weekShort: "this wk",
  behind: "behind",
  /** Small's empty state, linking to Plans. */
  empty: "No goals yet",
  /** "62 lb of 165 lb": a number goal's current and target, already formatted. */
  measure: (current: string, target: string) => `${current} of ${target}`,
  /** "3 of 5": a week's check-offs. */
  count: (done: number, total: number) => `${done} of ${total}`,
  /** "of 5": under the done count inside a week ring. */
  ofTotal: (total: number) => `of ${total}`,
  /** The tile's screen-reader name for a goal's bar. */
  barLabel: (title: string) => `${title} progress`,
} as const;

export const GOALS_PICKER_TITLE = "Goals on your dashboard";
/** Shown when nothing is picked (decision 137). */
export const GOALS_PICKER_NOTHING_PICKED = "Nothing picked yet. The tile shows up to three habits left this week.";
/** The person has no open goals to pick from. */
export const GOALS_PICKER_NONE = "No goals yet.";
