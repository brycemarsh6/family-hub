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

/** What is stored: any subset, with the defaults filled in on read. */
export type DashboardWidgetOptions = Partial<CalendarWidgetOptions>;

/**
 * Any stored value to safe options for `kind`, or undefined when nothing
 * valid is left. Calendar keeps `tasksOnly` and `wholeDay` only when they are
 * booleans and `days` only when it is 3 or 7; every other key is dropped. A
 * kind with no options always gives undefined.
 */
export function cleanWidgetOptions(kind: DashboardWidgetKind, raw: unknown): DashboardWidgetOptions | undefined {
  if (kind !== "calendar" || typeof raw !== "object" || raw === null) return undefined;
  const { tasksOnly, wholeDay, days } = raw as Record<string, unknown>;
  const out: DashboardWidgetOptions = {};
  if (typeof tasksOnly === "boolean") out.tasksOnly = tasksOnly;
  if (typeof wholeDay === "boolean") out.wholeDay = wholeDay;
  if (days === 3 || days === 7) out.days = days;
  return Object.keys(out).length === 0 ? undefined : out;
}

/** A Calendar widget's options with the defaults filled in. */
export function calendarOptionsOf(widget: { options?: DashboardWidgetOptions }): CalendarWidgetOptions {
  return { ...CALENDAR_WIDGET_DEFAULTS, ...widget.options };
}

type RowWidget = { kind: DashboardWidgetKind; size: WidgetSize; style?: WidgetStyle; options?: DashboardWidgetOptions };

/** The second line of a widget's Customize row: its size, then its style for a kind with styles, plus "Tasks only" on a Calendar that has it on. */
export function widgetRowDetail(widget: RowWidget): string {
  const parts: string[] = [WIDGET_SIZE_LABELS[widget.size]];
  const allowed = widget.style !== undefined && stylesFor(widget.kind, widget.size).includes(widget.style);
  const style = allowed ? widget.style : defaultStyle(widget.kind, widget.size);
  if (style !== undefined) parts.push(WIDGET_STYLE_LABELS[style]);
  if (widget.kind === "calendar" && calendarOptionsOf(widget).tasksOnly) parts.push(CALENDAR_WIDGET_WORDS.tasksOnly);
  return parts.join(", ");
}

/**
 * Each widget's name in Customize, by uid: the kind's label, and for a widget
 * whose label and detail match an earlier one in list order, the label plus
 * " 2", " 3" by how many matched before it (decision 212, "Habits 2").
 */
export function widgetRowNames(widgets: readonly (RowWidget & { uid: string })[]): Record<string, string> {
  const seen = new Map<string, number>();
  const names: Record<string, string> = {};
  for (const w of widgets) {
    const label = DASHBOARD_WIDGETS[w.kind].label;
    const key = `${label}|${widgetRowDetail(w)}`;
    const before = seen.get(key) ?? 0;
    seen.set(key, before + 1);
    names[w.uid] = before === 0 ? label : `${label} ${before + 1}`;
  }
  return names;
}
