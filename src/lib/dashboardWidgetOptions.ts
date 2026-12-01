import {
  CALENDAR_WIDGET_WORDS,
  DASHBOARD_WIDGETS,
  WIDGET_SIZE_LABELS,
  WIDGET_STYLE_LABELS,
  defaultStyle,
  stylesFor,
  type DashboardWidgetKind,
  type WidgetSize,
  type WidgetStyle,
} from "@/lib/dashboardWidgets";

// Per-widget options (W2, decision 236): the small settings a widget keeps
// in the saved layout beside its size. Only the Calendar widget has any so
// far. Pure, no React: dashboardLayout.ts imports this file, never the other
// way, so the widget parameters below are typed structurally.

export type CalendarWidgetOptions = {
  /** Show only tasks, hiding events and planned habits. */
  tasksOnly: boolean;
  /** Show the whole day, ended events included, instead of hiding what is over. */
  wholeDay: boolean;
  /** How many day columns a wide Calendar widget shows. */
  days: 3 | 7;
};

export const CALENDAR_WIDGET_DEFAULTS: CalendarWidgetOptions = { tasksOnly: false, wholeDay: false, days: 3 };

export type ListsWidgetOptions = {
  /** What the Lists tile shows: "todo" or the id of one list. */
  list: string;
};

/** The Lists tile's choice for To-do; any other choice is a list id. */
export const LISTS_TODO_CHOICE = "todo";

export const LISTS_WIDGET_DEFAULTS: ListsWidgetOptions = { list: LISTS_TODO_CHOICE };

/** A list id is a short run of letters, digits, "_" and "-"; the cleaner checks the shape only, never that the list exists. */
const LIST_CHOICE_SHAPE = /^[A-Za-z0-9_-]{1,40}$/;

/** What is stored: any subset of either kind's options, with the defaults filled in on read. */
export type DashboardWidgetOptions = Partial<CalendarWidgetOptions & ListsWidgetOptions>;

/**
 * Any stored value to safe options for `kind`, or undefined when nothing
 * valid is left. Calendar keeps `tasksOnly` and `wholeDay` only when they are
 * booleans and `days` only when it is 3 or 7; Lists keeps `list` only when it
 * is "todo" or an id-shaped string; every other key is dropped. A kind with no
 * options always gives undefined.
 */
export function cleanWidgetOptions(kind: DashboardWidgetKind, raw: unknown): DashboardWidgetOptions | undefined {
  if ((kind !== "calendar" && kind !== "lists") || typeof raw !== "object" || raw === null) return undefined;
  if (kind === "lists") {
    const { list } = raw as Record<string, unknown>;
    return typeof list === "string" && LIST_CHOICE_SHAPE.test(list) ? { list } : undefined;
  }
  const { tasksOnly, wholeDay, days } = raw as Record<string, unknown>;
  const out: DashboardWidgetOptions = {};
  if (typeof tasksOnly === "boolean") out.tasksOnly = tasksOnly;
  if (typeof wholeDay === "boolean") out.wholeDay = wholeDay;
  if (days === 3 || days === 7) out.days = days;
  return Object.keys(out).length === 0 ? undefined : out;
}

/** A Calendar widget's options with the defaults filled in. */
export function calendarOptionsOf(widget: { options?: DashboardWidgetOptions }): CalendarWidgetOptions {
  const { tasksOnly, wholeDay, days } = widget.options ?? {};
  return {
    tasksOnly: tasksOnly ?? CALENDAR_WIDGET_DEFAULTS.tasksOnly,
    wholeDay: wholeDay ?? CALENDAR_WIDGET_DEFAULTS.wholeDay,
    days: days ?? CALENDAR_WIDGET_DEFAULTS.days,
  };
}

/** A Lists widget's options with the defaults filled in. */
export function listsOptionsOf(widget: { options?: DashboardWidgetOptions }): ListsWidgetOptions {
  return { ...LISTS_WIDGET_DEFAULTS, ...(widget.options?.list === undefined ? {} : { list: widget.options.list }) };
}

type RowWidget = { kind: DashboardWidgetKind; size: WidgetSize; style?: WidgetStyle; options?: DashboardWidgetOptions };

/** "Large, Week": the size, then the style for a kind with styles; the size alone for a kind without. A style the size does not allow reads as the size's default. */
export function widgetLookLabel(kind: DashboardWidgetKind, size: WidgetSize, style?: WidgetStyle): string {
  const allowed = style !== undefined && stylesFor(kind, size).includes(style);
  const shown = allowed ? style : defaultStyle(kind, size);
  return shown === undefined ? WIDGET_SIZE_LABELS[size] : `${WIDGET_SIZE_LABELS[size]}, ${WIDGET_STYLE_LABELS[shown]}`;
}

/** The second line of a widget's Customize row: its look ("Large, Week"), plus "Tasks only" on a Calendar that has it on, or the list's name on a Lists tile ("Large, Hardware store"). */
export function widgetRowDetail(widget: RowWidget, listName?: string): string {
  const look = widgetLookLabel(widget.kind, widget.size, widget.style);
  if (widget.kind === "lists") return listName === undefined ? look : `${look}, ${listName}`;
  return widget.kind === "calendar" && calendarOptionsOf(widget).tasksOnly ? `${look}, ${CALENDAR_WIDGET_WORDS.tasksOnly}` : look;
}

/**
 * Each widget's name in Customize, by uid: the kind's label, and for a widget
 * whose label and detail match an earlier one in list order, the label plus
 * " 2", " 3" by how many matched before it (decision 212, "Habits 2").
 * `listNames` (by uid) gives each Lists tile's list name, so two Lists tiles
 * showing different lists are not numbered.
 */
export function widgetRowNames(
  widgets: readonly (RowWidget & { uid: string })[],
  listNames?: Record<string, string>,
): Record<string, string> {
  const seen = new Map<string, number>();
  const names: Record<string, string> = {};
  for (const w of widgets) {
    const label = DASHBOARD_WIDGETS[w.kind].label;
    const key = `${label}|${widgetRowDetail(w, listNames?.[w.uid])}`;
    const before = seen.get(key) ?? 0;
    seen.set(key, before + 1);
    names[w.uid] = before === 0 ? label : `${label} ${before + 1}`;
  }
  return names;
}
