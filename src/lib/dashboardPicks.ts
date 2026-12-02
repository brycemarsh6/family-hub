import {
  DEFAULT_DASHBOARD_LAYOUT,
  parseDashboardLayout,
  type DashboardLayout,
  type DashboardWidget,
} from "./dashboardLayout";
import { DASHBOARD_WIDGETS, DASHBOARD_WIDGET_KINDS, type DashboardWidgetKind } from "./dashboardWidgets";

// Pure rules for the dashboard's picked items and the wall tablet's layout
// (decisions 132, 136, 137, 138; mission 112). Picks belong to one widget instance, so a
// second Habits widget has its own. The parser keeps `items` as a claim about
// ids (shape only, no db); keepOwnPicks is where the page turns that claim
// into something it may use, and splitPicks and togglePick are what the
// Customize picker does with it. No db, no React.

/** The picked ids one widget instance has, in picked order; empty when none. */
export function picksOf(widget: DashboardWidget): string[] {
  return widget.items ?? [];
}

/**
 * Keep only the picks that are in `allowed` (the viewer's own habits or
 * goals), in picked order. A pick that is gone, archived, completed, someone
 * else's or a private habit they cannot see is dropped without a word.
 */
export function keepOwnPicks(picks: string[], allowed: Iterable<string>): string[] {
  const ok = new Set(allowed);
  return picks.filter((id) => ok.has(id));
}

/**
 * Whose dashboard this is: "everyone" is the wall tablet's shared Everyone view;
 * "person" is a phone login's own and a person's tablet view (a face, mission 114).
 */
export type DashboardView = "everyone" | "person";

/** The one "may this view show this kind" rule: only the tablet's Everyone view leaves out kinds the registry marks `onTablet: false`. */
function showsFor(kind: DashboardWidgetKind, view: DashboardView): boolean {
  return view === "person" || DASHBOARD_WIDGETS[kind].onTablet;
}

/** The tablet's Everyone view drops every kind the registry marks `onTablet: false`, today Habits and Chores (decision 138: Everyone has no habits of its own); a person's view, on a phone or under a face, keeps them. */
export function layoutForViewer(layout: DashboardLayout, view: DashboardView): DashboardLayout {
  if (view === "person") return layout;
  return { version: 2, widgets: layout.widgets.filter((w) => showsFor(w.kind, view)) };
}

/** The key of the one shared "Everyone" row in TabletDashboardLayout (mission 112); a person's row (mission 114) uses their id. */
export const TABLET_EVERYONE_LAYOUT_KEY = "everyone";

/**
 * Both columns of a TabletDashboardLayout row for a view: null is the shared
 * Everyone row (no person), an id is that person's row (viewKey and personId
 * both the id). The only builder of the two, so they never disagree.
 */
export function tabletViewKey(personId: string | null): { viewKey: string; personId: string | null } {
  return personId === null ? { viewKey: TABLET_EVERYONE_LAYOUT_KEY, personId: null } : { viewKey: personId, personId };
}

/**
 * The layout to show from a stored one (a person's UserPreferences text, or
 * a tablet row): the stored text run through the parser, or the default when
 * nothing is stored, then cut down for the view. The tablet's Everyone view
 * never gets Habits or Chores, whatever is stored.
 */
export function layoutFromStore(stored: string | null | undefined, view: DashboardView): DashboardLayout {
  return layoutForViewer(stored ? parseDashboardLayout(stored) : DEFAULT_DASHBOARD_LAYOUT, view);
}

/** The widget kinds this view may add (and reset to): every kind, minus the ones the tablet's Everyone view cannot show, in registry order. */
export function kindsForViewer(view: DashboardView): DashboardWidgetKind[] {
  return DASHBOARD_WIDGET_KINDS.filter((kind) => showsFor(kind, view));
}

/**
 * Split the pickable items into "Showing" (picked, in picked order) and "Not
 * showing" (the rest, in the order given: Manage order for habits, target date
 * for goals). A pick that is no longer pickable is left out of both lists.
 */
export function splitPicks<T extends { id: string }>(items: T[], picks: string[]): { showing: T[]; notShowing: T[] } {
  const byId = new Map(items.map((item) => [item.id, item]));
  const showing = keepOwnPicks(picks, byId.keys()).map((id) => byId.get(id)!);
  const picked = new Set(showing.map((item) => item.id));
  return { showing, notShowing: items.filter((item) => !picked.has(item.id)) };
}

/**
 * The picks after flipping one item: a picked item is removed, an unpicked one
 * goes to the end. Picks that are no longer pickable are dropped on the way.
 */
export function togglePick(items: { id: string }[], picks: string[], id: string): string[] {
  const kept = keepOwnPicks(picks, items.map((item) => item.id));
  return kept.includes(id) ? kept.filter((pick) => pick !== id) : [...kept, id];
}
