// The dashboard's one widget registry: which kinds of widget exist, what they
// are called, which sizes each can take and which size a new one starts at.
// A person's dashboard is a list of widget instances (see dashboardLayout.ts),
// and a kind may appear in it more than once. No React imports on purpose, so
// this file is importable from a Server Action and from a client component
// alike. DASHBOARD_WIDGET_KINDS is the default order of the dashboard, and a
// test pins the record's key order to it.

export const DASHBOARD_WIDGET_KINDS = [
  "calendar",
  "lists",
  "todayMeals",
  "habits",
  "chores",
  "goals",
  "inventory",
  "grocery",
  "expiring",
  "recipes",
] as const;

export type DashboardWidgetKind = (typeof DASHBOARD_WIDGET_KINDS)[number];

/** Smallest to largest. A size's position here is what "nearest size" means. */
export const WIDGET_SIZES = ["s", "m", "l", "xl"] as const;
export type WidgetSize = (typeof WIDGET_SIZES)[number];

export const WIDGET_SIZE_LABELS: Record<WidgetSize, string> = {
  s: "Small",
  m: "Medium",
  l: "Large",
  xl: "Extra large",
};

/** How a widget draws at a size (W3, decision 289). Only kinds with `styles` have any. */
export const WIDGET_STYLES = ["list", "ring", "rings", "bars", "week", "barsGrid", "weekReport", "today"] as const;
export type WidgetStyle = (typeof WIDGET_STYLES)[number];

export const WIDGET_STYLE_LABELS: Record<WidgetStyle, string> = {
  list: "List",
  ring: "Ring",
  rings: "Rings",
  bars: "Bars",
  week: "Week",
  barsGrid: "Bars grid",
  weekReport: "Week report",
  today: "Today",
};

type DashboardWidgetDef = {
  label: string;
  /** The sizes this kind can take, never empty, in WIDGET_SIZES order (decision 200). */
  sizes: readonly WidgetSize[];
  /** The size a new widget of this kind starts at. Always one of `sizes`. */
  defaultSize: WidgetSize;
  /** False for the kinds the wall tablet does not show (decision 138). */
  onTablet: boolean;
  /** The styles each size can draw, each list non-empty and its first the size's default. A size or kind left out has none. */
  styles?: Partial<Record<WidgetSize, readonly WidgetStyle[]>>;
  /** True when Extra large is one wide, short strip (4 by 1 on the iPad, like Large on a phone) instead of the full width by 2 (W4, decision 299). */
  xlStrip?: boolean;
};

export const DASHBOARD_WIDGETS: Record<DashboardWidgetKind, DashboardWidgetDef> = {
  calendar: { label: "Calendar", sizes: ["s", "m", "l", "xl"], defaultSize: "l", onTablet: true },
  lists: { label: "Lists", sizes: ["s", "m", "l", "xl"], defaultSize: "l", onTablet: true },
  todayMeals: {
    label: "Meal plan",
    sizes: ["s", "m", "l", "xl"],
    defaultSize: "m",
    onTablet: true,
    styles: { l: ["today", "week"] },
    xlStrip: true,
  },
  habits: {
    label: "Habits",
    sizes: ["s", "m", "l", "xl"],
    defaultSize: "l",
    onTablet: false,
    styles: { s: ["ring"], m: ["list", "rings", "bars"], l: ["list", "rings", "bars", "week"], xl: ["barsGrid", "weekReport"] },
  },
  chores: { label: "Chores today", sizes: ["m", "l"], defaultSize: "m", onTablet: false, styles: { m: ["list"], l: ["list"] } },
  goals: { label: "Goals this week", sizes: ["m"], defaultSize: "m", onTablet: true },
  inventory: { label: "Inventory", sizes: ["s", "m"], defaultSize: "s", onTablet: true },
  grocery: { label: "Shopping", sizes: ["s", "m", "l"], defaultSize: "s", onTablet: true },
  expiring: { label: "Expiring", sizes: ["s", "l"], defaultSize: "s", onTablet: true },
  recipes: { label: "Recipes", sizes: ["s", "m"], defaultSize: "m", onTablet: true },
};

/** The styles `kind` can draw at `size`, first = the default; empty when the kind or size has none. */
export function stylesFor(kind: DashboardWidgetKind, size: WidgetSize): readonly WidgetStyle[] {
  return DASHBOARD_WIDGETS[kind].styles?.[size] ?? [];
}

/** The style a widget of `kind` draws at `size` when none is stored; undefined when the kind has none. */
export function defaultStyle(kind: DashboardWidgetKind, size: WidgetSize): WidgetStyle | undefined {
  return stylesFor(kind, size)[0];
}

/** Whether the kind has a style at any size (Habits, Chores): the edit and Add strip's heading then reads "Size and style" (decision 292). */
export function kindHasStyles(kind: DashboardWidgetKind): boolean {
  return DASHBOARD_WIDGETS[kind].sizes.some((size) => stylesFor(kind, size).length > 0);
}

/** The widgets whose rows can be picked in Customize (decisions 44, 49): the layout keeps an `items` list for these only. */
export const PICKABLE_WIDGET_IDS = ["habits", "goals"] as const satisfies readonly DashboardWidgetKind[];
export type PickableWidgetId = (typeof PICKABLE_WIDGET_IDS)[number];

export function isPickableWidget(kind: DashboardWidgetKind): kind is PickableWidgetId {
  return (PICKABLE_WIDGET_IDS as readonly string[]).includes(kind);
}

/** The words both pickers (Habits and Goals) share, inside the Customize sheet (decision 137). */
export const DASHBOARD_PICKER_LABELS = {
  /** The button on the Habits and Goals rows. */
  pick: "Pick",
  showing: "Showing",
  notShowing: "Not showing",
} as const;

/** Most items a widget keeps picked; the parser cuts anything past it. */
export const MAX_WIDGET_ITEMS = 50;

/** Most widgets one dashboard keeps; the parser cuts anything past it and Add stops here. */
export const MAX_DASHBOARD_WIDGETS = 30;

/** The words the Customize sheet and the grid add in W1 (decision 207); sizes and kind names live above. */
export const DASHBOARD_WIDGET_WORDS = {
  addWidget: "Add widget",
  addTitle: "Add a widget",
  removeWidget: "Remove widget",
  size: "Size",
  /** The edit and Add strip heading for a kind with styles (decision 292). */
  sizeAndStyle: "Size and style",
  onDashboard: "On your dashboard",
  emptyTitle: "Your dashboard is empty.",
  emptyHint: "Tap Customize to add widgets.",
  /** The muted line under a Medium Habits or Chores tile that has more rows than it shows. */
  moreRows: (n: number) => `+${n} more`,
  /** The sheet's title and its Reset button (moved here from the sheet, so each phrase lives once). */
  customizeTitle: "Customize dashboard",
  reset: "Reset to default",
  /** Back controls name the view they return to (decision 210). */
  backToCustomize: "Back to Customize",
  backToAdd: "Back to Add a widget",
  backTo: (name: string) => `Back to ${name}`,
  /** The muted line under a disabled Add button at the cap (decision 211). */
  full: "Your dashboard is full. Remove a widget to add another.",
} as const;

/** The words the Calendar widget and its options add in W2 (decision 238). */
export const CALENDAR_WIDGET_WORDS = {
  options: "Options",
  tasksOnly: "Tasks only",
  wholeDay: "Whole day",
  days: "Days",
  days3: "3 days",
  days7: "7 days",
  nextEmpty: "Nothing in the next 7 days",
  nextEmptyTasks: "No tasks in the next 7 days",
  todayEmpty: "Nothing today",
  todayEnded: "Nothing else today",
  todayEmptyTasks: "No tasks today",
  dayEmpty: "Nothing",
  dayEmptyTasks: "No tasks",
  today: "Today",
  tomorrow: "Tomorrow",
  allDay: "All day",
} as const;

/** The words the Kitchen widgets add in W4 (decisions 298 to 302); sizes and kind names live above. */
export const KITCHEN_WIDGET_WORDS = {
  /** Meal plan. */
  mealsNothingPlanned: "Nothing planned",
  mealsNextTitle: "Next meal",
  mealsToday: "Today",
  mealsTomorrow: "Tomorrow",
  mealsDinners: "Dinners",
  mealsThisWeek: "This week",
  /** The Small tile's line over the next meal: "Dinner tonight", "Lunch today", "Breakfast tomorrow". */
  mealsDinnerTonight: "Dinner tonight",
  mealsAfterTodayName: "today",
  mealsAfterTomorrowName: "tomorrow",
  mealsRecipe: "Recipe",
  /** Shopping. */
  toBuy: "to buy",
  nothingToBuy: "Nothing to buy",
  toBuyBadge: (n: number) => `${n} to buy`,
  noStore: "No store",
  /** Inventory. */
  stocked: "stocked",
  lowBadge: (n: number) => `${n} low`,
  statLow: "Low",
  statOut: "Out",
  statExpiring: "Expiring",
  lowNames: "Low:",
  /** Expiring. */
  expiringSoon: "soon",
  expiringNothing: "Nothing needs eating soon",
  eatNowBadge: (n: number) => `${n} eat now`,
  groupNow: "Eat now",
  groupWeek: "This week",
  groupLater: "Coming up",
  pillToday: "Today",
  pillTomorrow: "Tomorrow",
  pillDays: (n: number) => `${n} days`,
  pillOverdue: "Overdue",
} as const;
