// Quick Lists' one vocabulary (L1): every word the feature shows, so a page,
// a sheet and a Server Action never carry their own copy. Lives beside
// habitVocabulary.ts. No React, no db, no lucide imports: colors and icons are
// plain keys (src/lib/lists/listLook.ts) with their labels here.

import {
  ITEM_NOTE_MAX,
  ITEM_TEXT_MAX,
  LIST_NAME_MAX,
  MAX_ITEMS_PER_LIST,
  MAX_LISTS,
} from "./lists/listRules";
import type { ListColor, ListIcon } from "./lists/listLook";
import { TASK_ANYTIME_LABEL } from "./taskVocabulary";
import { weeklyPlanJoinNames } from "./weeklyPlanSessionVocabulary";

export const LISTS_PAGE_TITLE = "Lists";
export const LISTS_SECTION_TITLE = "My lists";
export const ADD_LIST = "Add list";
export const NEW_LIST_TITLE = "New list";
export const EDIT_LIST_TITLE = "Edit list";
export const EDIT_ITEM_TITLE = "Edit item";
export const DONE = "Done";
export const CANCEL = "Cancel";
export const SAVE = "Save";
export const NAME_LABEL = "Name";
export const ITEM_LABEL = "Item";
export const NOTE_LABEL = "Note";
export const COLOR_LABEL = "Color";
export const ICON_LABEL = "Icon";
export const PRIVATE_LABEL = "Private";
export const PRIVATE_HINT_OFF = "Off: the whole family sees it";
export const PRIVATE_HINT_ON = "On: only you see it";
export const SHOW = "Show";
export const HIDE = "Hide";
export const CLEAR = "Clear";
export const EDIT = "Edit";
export const DELETE = "Delete";
export const DELETE_LIST = "Delete list";

export function doneCount(count: number): string {
  return `${count} done`;
}

export const EMPTY_LISTS_TITLE = "No lists yet";
export const EMPTY_LISTS_BODY = "Make a list for the honey-do jobs, a trip or anything you want to tick off.";
export const EMPTY_ITEMS_TITLE = "Nothing on this list";
export const EMPTY_ITEMS_BODY = "Add the first thing above.";

export const LIST_DELETED_MESSAGE = "List deleted";
export const ITEM_DELETED_MESSAGE = "Item deleted";
export const DONE_CLEARED_MESSAGE = "Done items cleared";
export const UNDO = "Undo";

export const LIST_COLOR_LABELS: Record<ListColor, string> = {
  sage: "Sage",
  blue: "Blue",
  brick: "Brick",
  rust: "Rust",
  gold: "Gold",
  plum: "Plum",
};

export const LIST_ICON_LABELS: Record<ListIcon, string> = {
  list: "List",
  wrench: "Tools",
  bag: "Shopping",
  gift: "Gifts",
  home: "Home",
  star: "Favorites",
  luggage: "Trips",
};

/** The one refusal for a list that is hidden, missing or not the person's to change. */
export const LIST_NOT_ALLOWED = "You can't change that list.";
export const NOT_SIGNED_IN = "Not signed in.";

export const LIST_NAME_EMPTY = "Give the list a name.";
export const LIST_NAME_TOO_LONG = `A list name can be up to ${LIST_NAME_MAX} characters.`;
export const ITEM_TEXT_EMPTY = "Type what to add.";
export const ITEM_TEXT_TOO_LONG = `An item can be up to ${ITEM_TEXT_MAX} characters.`;
export const ITEM_NOTE_TOO_LONG = `A note can be up to ${ITEM_NOTE_MAX} characters.`;
export const TOO_MANY_LISTS = `You can have up to ${MAX_LISTS} lists.`;
export const TOO_MANY_ITEMS = `A list can hold up to ${MAX_ITEMS_PER_LIST} items.`;
export const NOTHING_TO_RESTORE = "There is nothing to restore.";

// Added in C2 (the phone screens).
export const LIST_OPTIONS_LABEL = "List options";
export const NEW_ITEM_PLACEHOLDER = "New item";
export const SAVING = "Saving…";
export const CLOSE = "Close";
export const PRIVATE_ICON_LABEL = "Private";
export const LEFT_SUFFIX = "left";

export function editListLabel(name: string): string {
  return `Edit ${name}`;
}

export function deleteListLabel(name: string): string {
  return `Delete ${name}`;
}

export function deleteItemLabel(text: string): string {
  return `Delete ${text}`;
}

export function editItemLabel(text: string): string {
  return `Edit ${text}`;
}

// Added in L3 (To-do).
export const TODO_TITLE = "To-do";
export const TODAY_AND_OVERDUE = "Today and overdue";
export type TodoGroupKey = "overdue" | "today" | "week" | "later" | "anytime";
export const TODO_GROUP_ORDER: TodoGroupKey[] = ["overdue", "today", "week", "later", "anytime"];
export const TODO_GROUP_LABELS: Record<TodoGroupKey, string> = {
  overdue: "Overdue",
  today: "Today",
  week: "This week",
  later: "Later",
  anytime: TASK_ANYTIME_LABEL,
};
/** The day words on a To-do row: the day itself and its "Due" tag. */
export const TODO_DAY_WORDS = {
  today: "Today",
  tomorrow: "Tomorrow",
  dueToday: "Due today",
  dueTomorrow: "Due tomorrow",
} as const;
export const NEW_TASK = "New task";
export const EMPTY_TODO_TITLE = "Nothing to do";
export const EMPTY_TODO_BODY = "Tasks from the Calendar show up here.";

/** For screen readers: "7 open". */
export function openCountLabel(n: number): string {
  return `${n} open`;
}

/** For screen readers on a To-do card: "To-do, 7 open". */
export function todoCardLabel(label: string, n: number): string {
  return `${label}, ${openCountLabel(n)}`;
}

// Added in L4 (the dashboard tile).
export const LISTS_WIDGET_WORDS = {
  /** The Customize section that picks what a Lists tile shows. */
  shows: "Shows",
  overdue: (n: number) => `${n} overdue`,
  /** "3 left", the Small list tile's count. */
  left: (n: number) => `${n} ${LEFT_SUFFIX}`,
  listEmpty: "Nothing left",
  todoEmpty: EMPTY_TODO_TITLE,
} as const;

// Added in mission 117 (To-do by person): the line under the title when the People filter is narrowed.
export const SHOWING = "Showing";
export const SHOW_EVERYONE = "Show everyone";
export const SHOWING_NOBODY = "nobody";
export const EMPTY_TODO_FILTERED_BODY = "Nothing for the people you picked.";

/** "Emily", "Emily and Sam", "Emily, Sam and Alex", or "nobody" when none. */
export function todoShowingNames(names: readonly string[]): string {
  return names.length === 0 ? SHOWING_NOBODY : weeklyPlanJoinNames(names);
}
