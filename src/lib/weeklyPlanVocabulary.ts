import { lifeAreaInfo, type LifeArea } from "./goalVocabulary";

// Weekly Planning's one vocabulary (mission 95): the area order, the
// Together/Separate words, the suggested topic list in Bryce's order and
// wording, and every string the topic pages show. Pure: no db, no React, so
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

export const WEEKLY_PLAN_SHARING_HINTS: Record<WeeklyPlanSharing, string> = {
  together: "Together: one set of notes you both see and edit.",
  each: "Separate: each person's notes are private.",
};

/** Anything unknown is "each": the private reading, so a bad value never shares notes. */
export function toWeeklyPlanSharing(raw: unknown): WeeklyPlanSharing {
  return WEEKLY_PLAN_SHARINGS.find((sharing) => sharing === raw) ?? "each";
}

/** Only "notes" for now. The session step switches on it; builds 6 and 7 add the kinds that have their own screens. */
export const WEEKLY_PLAN_TOPIC_KINDS = ["notes"] as const;

export type WeeklyPlanTopicKind = (typeof WEEKLY_PLAN_TOPIC_KINDS)[number];

/** The stored kind as a known one; null for anything unknown (the step skips a kind it can't draw). */
export function toWeeklyPlanTopicKind(raw: unknown): WeeklyPlanTopicKind | null {
  return WEEKLY_PLAN_TOPIC_KINDS.find((kind) => kind === raw) ?? null;
}

export const WEEKLY_PLAN_TITLE_MAX = 60;

/** The most characters one note box (review or plan) holds, the feedback limit. */
export const WEEKLY_PLAN_NOTE_MAX = 2000;

/** One suggested topic. `who`: "everyone" goes to every active adult at setup; "one" starts with nobody. */
export type WeeklyPlanTemplateTopic = {
  key: string;
  title: string;
  area: LifeArea;
  group?: "Work" | "Money";
  sharing: WeeklyPlanSharing;
  who: "everyone" | "one";
};

type Entry = [key: string, title: string, sharing: WeeklyPlanSharing, who: "everyone" | "one"];

function inArea(areaKey: LifeArea, entries: Entry[], group?: "Work" | "Money"): WeeklyPlanTemplateTopic[] {
  return entries.map(([key, title, sharing, who]) => ({ key, title, area: areaKey, ...(group ? { group } : {}), sharing, who }));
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
      ["meal-plan", "Meal Plan", "each", "one"],
      ["kids-activities-for-the-week", "Kids activities for the week", "each", "one"],
      ["kids-development-and-parenting-actions", "Kids development and parenting actions", "each", "one"],
      ["follow-ups", "Follow ups", "each", "one"],
      ["schedule-prospecting", "Schedule prospecting", "each", "one"],
      ["schedule-follow-up", "Schedule follow up", "each", "one"],
      ["key-indicators", "Key indicators", "each", "one"],
      ["referrals", "Referrals", "each", "one"],
      ["meta-project-hours", "Meta project hours", "each", "one"],
    ],
    "Work",
  ),
  ...inArea(
    "financial",
    [
      ["review-budget", "Review budget", "together", "everyone"],
      ["review-savings-and-investing-goals", "Review savings and investing goals", "together", "everyone"],
      ["returns", "Returns", "each", "one"],
      ["alternative-income-sources", "Alternative income sources", "each", "everyone"],
    ],
    "Money",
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
    ["marriage-improvement", "Marriage improvement", "together", "everyone"],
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
  notesLabel: "Notes",
  reviewPlanLabel: "Review and plan boxes",
  topicsHint: "Tap a topic to edit. Drag to reorder inside its area. Swipe left to archive.",
  sheetEditHeading: "Edit topic",
  sheetNewHeading: "New topic",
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

// The session's words (mission 96): the main page's week switch and card, the
// step, Finish, the plan list and History. Every screen reads them from here.
// Functions where a number or a name goes in. No pronouns anywhere: a name
// stands in, so the words fit any person.

export const WEEKLY_PLAN_SESSION_WORDS = {
  thisWeek: "This week",
  nextWeek: "Next week",
  cardTitle: "Plan your week",
  startButton: "Start",
  goAgainButton: "Go through it again",
  noTopics: "No topics are yours yet.",
  historyButton: "History",
  jumpGroupLabel: "Jump to an area",
  lastWeekHeading: "Last week's plan",
  noPlanLastWeek: "No plan last week.",
  recommittedPill: "Recommitted",
  notRecommittedPill: "Not recommitted",
  reviewLabel: "Review: how last week went",
  reviewHint: "What went well, what didn't",
  planLabel: "Plan to do better",
  planHintSeparate: "My plan this week",
  planHintTogether: "Our plan this week",
  recommitLabel: "Recommit",
  recommitHint: "I'm in for this week.",
  backButton: "Back",
  nextButton: "Next",
  finishButton: "Finish",
  tickSaveError: "Couldn't save your tick. Check your connection and try again.",
  finishedTitle: "Week planned",
  notRecommittedYet: "Not recommitted yet",
  openButton: "Open",
  everyTopicRecommitted: "Every topic recommitted.",
  seePlanButton: "See the week's plan",
  noPlanWritten: "No plan written.",
  workHeading: "Work",
  moneyHeading: "Money",
  historyTitle: "History",
  notFinishedPrefix: "Not finished. ",
  historyEmptyTitle: "No past weeks yet.",
  historyEmptyHint: "Weeks show here once you've planned one.",
} as const;

/** The short names on the step's area sections. Financial shows "Work"; its headings elsewhere stay "Work & Money". */
export const WEEKLY_PLAN_AREA_SHORT_LABELS: Record<LifeArea, string> = {
  spiritual: "Spiritual",
  health: "Health",
  financial: "Work",
  growth: "Growth",
  fun: "Fun",
  relationships: "Relationships",
};

/** "Spiritual", "Work" ... for an area section. */
export function weeklyPlanAreaShortLabel(area: LifeArea): string {
  return WEEKLY_PLAN_AREA_SHORT_LABELS[area];
}

/** "Emily", "Emily and Sam", "Emily, Sam and Alex". */
export function weeklyPlanJoinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The card's count line: "3 topics are yours this week." / "1 topic is yours this week." */
export function weeklyPlanTopicsLine(count: number): string {
  return count === 1 ? "1 topic is yours this week." : `${count} topics are yours this week.`;
}

/** "20 of 22 recommitted". */
export function weeklyPlanRecommittedLine(done: number, total: number): string {
  return `${done} of ${total} recommitted`;
}

/** The started card's resume button: "Continue at Prayers". */
export function weeklyPlanContinueLabel(title: string): string {
  return `Continue at ${title}`;
}

/** The finished card's heading, by the week switch. */
export function weeklyPlanFinishedHeading(choice: "this" | "next"): string {
  return choice === "next" ? "Next week's plan" : "This week's plan";
}

/** The finished card's second line: "Planned Sun, Nov 29. 20 of 22 recommitted." (`day` is already formatted). */
export function weeklyPlanPlannedLine(day: string, done: number, total: number): string {
  return `Planned ${day}. ${weeklyPlanRecommittedLine(done, total)}.`;
}

/** The line under the area sections: "Health: topic 2 of 4. Tap any area to jump there." */
export function weeklyPlanStepLine(areaLabel: string, index: number, total: number): string {
  return `${areaLabel}: topic ${index} of ${total}. Tap any area to jump there.`;
}

/** An area section's screen-reader name: "Health, 2 of 4 recommitted". */
export function weeklyPlanAreaButtonLabel(areaLabel: string, done: number, total: number): string {
  return `${areaLabel}, ${weeklyPlanRecommittedLine(done, total)}`;
}

/** The tag on a Together topic: "With Emily and Sam". */
export function weeklyPlanWithTag(names: readonly string[]): string {
  return `With ${weeklyPlanJoinNames(names)}`;
}

/** The Recommit row's hint: "I'm in for this week." and, on a Together topic, who ticks separately. */
export function weeklyPlanRecommitHint(otherNames: readonly string[], together: boolean): string {
  const base = WEEKLY_PLAN_SESSION_WORDS.recommitHint;
  if (!together || otherNames.length === 0) return base;
  const verb = otherNames.length === 1 ? "ticks" : "tick";
  return `${base} (Your tick only. ${weeklyPlanJoinNames(otherNames)} ${verb} separately.)`;
}

/** The plan box's hint: Together topics say "Our". */
export function weeklyPlanPlanHint(together: boolean): string {
  return together ? WEEKLY_PLAN_SESSION_WORDS.planHintTogether : WEEKLY_PLAN_SESSION_WORDS.planHintSeparate;
}

/** A failed save of the notes: names the button tapped, or says "try again" for a save from leaving a box. */
export function weeklyPlanNoteSaveError(button: "Next" | "Back" | "Finish" | null): string {
  const end = button ? `tap ${button} again.` : "try again.";
  return `Couldn't save your notes. Your words are still here. Check your connection and ${end}`;
}

/** Finish's summary: "You recommitted to 20 of 22 topics." */
export function weeklyPlanFinishSummary(done: number, total: number): string {
  return `You recommitted to ${done} of ${total} topics.`;
}

/** A History row's count line: "20 of 22 recommitted", or "20 recommitted" with no count; "Not finished. " first when unfinished. */
export function weeklyPlanHistoryLine(done: number, total: number | null, finished: boolean): string {
  const line = total === null ? `${done} recommitted` : weeklyPlanRecommittedLine(done, total);
  return finished ? line : `${WEEKLY_PLAN_SESSION_WORDS.notFinishedPrefix}${line}`;
}

/** History's "Review: ..." and "Plan: ..." lines. */
export function weeklyPlanHistoryReviewLine(text: string): string {
  return `Review: ${text}`;
}

export function weeklyPlanHistoryPlanLine(text: string): string {
  return `Plan: ${text}`;
}
