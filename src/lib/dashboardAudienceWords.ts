// The Customize words that depend on who is looking (mission 114). A phone
// keeps every word it has today (they stay in their own vocabulary files and
// are only composed here). The wall tablet says "this dashboard", and under a
// face names the person. Pure: no db, safe in a client component.

import { DASHBOARD_WIDGET_WORDS } from "./dashboardWidgets";
import { firstNameOf } from "./personNames";
import { GOALS_PICKER_TITLE } from "./goalVocabulary";
import { HABITS_PICKER_TITLE } from "./habitVocabulary";

export type DashboardAudience = { tablet: false } | { tablet: true; personName: string | null };

export type DashboardWords = {
  customizeTitle: string;
  /** A muted line under the Customize title, or null for none. */
  sheetNote: string | null;
  onDashboard: string;
  emptyTitle: string;
  full: string;
  habitsPickerTitle: string;
  goalsPickerTitle: string;
};

/** The words for one audience: a phone, the tablet's Everyone view (`personName` null) or the tablet under a face. */
export function dashboardWordsFor(audience: DashboardAudience): DashboardWords {
  if (!audience.tablet) {
    return {
      customizeTitle: DASHBOARD_WIDGET_WORDS.customizeTitle,
      sheetNote: null,
      onDashboard: DASHBOARD_WIDGET_WORDS.onDashboard,
      emptyTitle: DASHBOARD_WIDGET_WORDS.emptyTitle,
      full: DASHBOARD_WIDGET_WORDS.full,
      habitsPickerTitle: HABITS_PICKER_TITLE,
      goalsPickerTitle: GOALS_PICKER_TITLE,
    };
  }
  const first = audience.personName === null ? null : firstNameOf(audience.personName);
  return {
    customizeTitle: first === null ? "Customize dashboard" : `Customize ${first}'s dashboard`,
    sheetNote: first === null ? null : `Only the tablet changes. ${first}'s phone stays the same.`,
    onDashboard: "On this dashboard",
    emptyTitle: "This dashboard is empty.",
    full: "This dashboard is full. Remove a widget to add another.",
    habitsPickerTitle: "Habits on this dashboard",
    goalsPickerTitle: "Goals on this dashboard",
  };
}
