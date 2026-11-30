import { lifeAreaInfo, type LifeArea } from "./goalVocabulary";

// Weekly Planning's one vocabulary (mission 95): the area order, the
// Together/Separate words, the suggested topic list in Bryce's order and
// wording, and every string the topic pages show (the session's words are in
// weeklyPlanSessionVocabulary.ts). Pure: no db, no React, so
// an action, a page and a test can all import it. Area labels come from
// `lifeAreaInfo()`, never typed here. No Prisma enums: the database stores
// these as plain strings and the narrowers below repair anything unexpected.

/** Bryce's agenda order (not `LIFE_AREAS` order): the order topics group in. */
export const WEEKLY_PLAN_AREA_ORDER: readonly LifeArea[] = ["spiritual", "health", "financial", "growth", "fun", "relationships"];

/** The `Habit.sharing` words: one shared set of notes, or each person's own. */
export const WEEKLY_PLAN_SHARINGS = ["together", "each"] as const;

export type WeeklyPlanSharing = (typeof WEEKLY_PLAN_SHARINGS)[number];

export const WEEKLY_PLAN_SHARING_LABELS: Record<WeeklyPlanSharing, string> = {
  together: "Together",
  each: "Separate",
};

/** Separate has no hint (Bryce, 2026-11-29); the sheet shows a hint only when it is not empty. */
export const WEEKLY_PLAN_SHARING_HINTS: Record<WeeklyPlanSharing, string> = {
  together: "Together: one set of notes you both see and edit.",
  each: "",
};

/** Anything unknown is "each": the private reading, so a bad value never shares notes. */
export function toWeeklyPlanSharing(raw: unknown): WeeklyPlanSharing {
  return WEEKLY_PLAN_SHARINGS.find((sharing) => sharing === raw) ?? "each";
}

/** "notes" is the plain step; "meals" (mission 98) adds the meal plan week and prep; "feedback" (mission 102) adds spouse feedback. The session step switches on it. */
export const WEEKLY_PLAN_TOPIC_KINDS = ["notes", "meals", "feedback"] as const;

export type WeeklyPlanTopicKind = (typeof WEEKLY_PLAN_TOPIC_KINDS)[number];

/** The stored kind as a known one; null for anything unknown (the step skips a kind it can't draw). */
export function toWeeklyPlanTopicKind(raw: unknown): WeeklyPlanTopicKind | null {
  return WEEKLY_PLAN_TOPIC_KINDS.find((kind) => kind === raw) ?? null;
}

export const WEEKLY_PLAN_TITLE_MAX = 60;

/** The most characters one of the two old note boxes (review, plan) held. */
const WEEKLY_PLAN_OLD_NOTE_MAX = 2000;

/**
 * The most characters the one Notes text holds: both old limits plus the blank
 * line `mergeNotesText` puts between them, so an old long review and plan merged
 * into one box can always be saved.
 */
export const WEEKLY_PLAN_NOTE_MAX = WEEKLY_PLAN_OLD_NOTE_MAX * 2 + "\n\n".length;

/** The most characters one spouse-feedback box holds. */
export const WEEKLY_PLAN_FEEDBACK_MAX = 500;

/** The sub-headings inside Work & Money: `group` on a topic is one of these (or null). */
export const WEEKLY_PLAN_TOPIC_GROUPS = ["Work", "Money"] as const;

export type WeeklyPlanTopicGroup = (typeof WEEKLY_PLAN_TOPIC_GROUPS)[number];

/** One suggested topic. `who`: "everyone" goes to every active adult at setup; "one" starts with nobody. */
export type WeeklyPlanTemplateTopic = {
  key: string;
  title: string;
  area: LifeArea;
  group?: WeeklyPlanTopicGroup;
  sharing: WeeklyPlanSharing;
  who: "everyone" | "one";
  kind: WeeklyPlanTopicKind;
};

type Entry = [key: string, title: string, sharing: WeeklyPlanSharing, who: "everyone" | "one", kind?: WeeklyPlanTopicKind];

function inArea(areaKey: LifeArea, entries: Entry[], group?: WeeklyPlanTopicGroup): WeeklyPlanTemplateTopic[] {
  return entries.map(([key, title, sharing, who, kind]) => ({ key, title, area: areaKey, ...(group ? { group } : {}), sharing, who, kind: kind ?? "notes" }));
}

/** The suggested list, in Bryce's order and wording: 37 topics in 6 areas. */
export const WEEKLY_PLAN_TEMPLATE: readonly WeeklyPlanTemplateTopic[] = [
  ...inArea("spiritual", [
    ["spiritual-goals-habits", "Goals & Habits", "each", "everyone"],
    ["prayers", "Prayers", "each", "everyone"],
    ["study-gods-word", "Study God's Word", "each", "everyone"],
    ["home-centered-learning", "Home Centered Learning", "together", "everyone"],
    ["temple", "Temple", "together", "everyone"],
  ]),
  ...inArea("health", [
    ["health-goals-habits", "Goals & Habits", "each", "everyone"],
    ["workout-time-and-schedule", "Workout time and schedule", "each", "everyone"],
    ["diet", "Diet", "each", "everyone"],
    ["sleep", "Sleep", "each", "everyone"],
  ]),
  ...inArea(
    "financial",
    [
      ["chores", "Chores", "each", "everyone"],
      ["meal-plan", "Meal Plan", "each", "one", "meals"],
      ["kids-activities-for-the-week", "Kids activities for the week", "each", "one"],
      ["kids-development-and-parenting-actions", "Kids development and parenting actions", "each", "one"],
      ["follow-ups", "Follow ups", "each", "one"],
      ["schedule-prospecting", "Schedule prospecting", "each", "one"],
      ["schedule-follow-up", "Schedule follow up", "each", "one"],
      ["key-indicators", "Key indicators", "each", "one"],
      ["referrals", "Referrals", "each", "one"],
      ["meta-project-hours", "Meta project hours", "each", "one"],
    ],
    WEEKLY_PLAN_TOPIC_GROUPS[0],
  ),
  ...inArea(
    "financial",
    [
      ["review-budget", "Review budget", "together", "everyone"],
      ["review-savings-and-investing-goals", "Review savings and investing goals", "together", "everyone"],
      ["returns", "Returns", "each", "one"],
      ["alternative-income-sources", "Alternative income sources", "each", "everyone"],
    ],
    WEEKLY_PLAN_TOPIC_GROUPS[1],
  ),
  ...inArea("growth", [
    ["self-help-book-or-podcast", "Self help book or podcast", "each", "everyone"],
    ["skills", "Skills", "each", "everyone"],
    ["talents", "Talents", "each", "everyone"],
    ["attributes", "Attributes", "each", "everyone"],
  ]),
  ...inArea("fun", [
    ["friend-and-family-hangouts", "Friend and family hangouts", "each", "everyone"],
    ["ward-activities", "Ward activities", "each", "everyone"],
    ["hobbies", "Hobbies", "each", "everyone"],
  ]),
  ...inArea("relationships", [
    ["marriage-improvement", "Marriage improvement", "together", "everyone", "feedback"],
    ["plan-date-night", "Plan date night", "together", "everyone"],
    ["plan-kid-dates", "Plan kid dates", "together", "everyone"],
    ["friendships", "Friendships", "each", "everyone"],
    ["extended-family", "Extended family", "each", "everyone"],
    ["ministering", "Ministering", "each", "everyone"],
    ["networking", "Networking", "each", "everyone"],
  ]),
];

/** The area's name as the pages show it. Work & Money topics sit under one heading. */
export function weeklyPlanAreaLabel(area: LifeArea): string {
  return lifeAreaInfo(area).label;
}

/** The setup card's count line, from the template so it can never drift. */
export function weeklyPlanSetupCount(): string {
  const areas = new Set(WEEKLY_PLAN_TEMPLATE.map((topic) => topic.area)).size;
  return `${WEEKLY_PLAN_TEMPLATE.length} topics in ${areas} areas. You can change any of them after.`;
}

export const WEEKLY_PLAN_WORDS = {
  pageTitle: "Weekly Planning",
  intro: "Each week, go topic by topic: how last week went, your plan, and recommit.",
  setUpButton: "Set up with the suggested list",
  emptyListButton: "Start with an empty list",
  whoStepTitle: "Who's on these?",
  whoStepDone: "Done",
  nobodyYet: "Nobody yet",
  editTopicsLink: "Edit topics",
  topicsTitle: "Topics",
  addButton: "Add",
  archivedHeading: "Archived",
  restoreButton: "Restore",
  archiveButton: "Archive",
  saveButton: "Save",
  topicLabel: "Topic",
  lifeAreaLabel: "Life area",
  whoLabel: "Who",
  sharingLabel: "Shared or separate",
  notesUnsavedError: "Your notes didn't save. Try again before changing this.",
  onThisPageHeading: "On this page",
  goalLabel: "Goal",
  planLabel: "Plan",
  reviewPlanLabel: "Notes",
  lastWeekLabel: "Last week's check-in",
  recommitLabel: "Recommit",
  mealPlanLabel: "Meal plan",
  spouseFeedbackLabel: "Spouse feedback",
  spouseFeedbackHint: "Needs exactly two people on the topic.",
  topicsHint: "Tap a topic to edit. Drag to reorder inside its area. Swipe left to archive.",
  sheetEditHeading: "Edit topic",
  sheetNewHeading: "New topic",
  editTopicLabel: "Edit topic",
  closeLabel: "Close",
  emptyTopicsTitle: "No topics yet",
  emptyTopicsHint: "Tap Add to make your first one.",
  offlineError: "Couldn't reach Marshee. Check your connection and try again.",
} as const;

/** The archived section's heading with its count: "Archived (3)". */
export function weeklyPlanArchivedHeading(count: number): string {
  return `${WEEKLY_PLAN_WORDS.archivedHeading} (${count})`;
}

/** The Restore button's screen-reader name: "Restore Prayers". */
export function weeklyPlanRestoreLabel(title: string): string {
  return `${WEEKLY_PLAN_WORDS.restoreButton} ${title}`;
}
