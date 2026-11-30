import { lifeAreaInfo, type LifeArea } from "./goalVocabulary";
import { WEEKLY_PLAN_TOPIC_GROUPS, type WeeklyPlanTopicGroup } from "./weeklyPlanVocabulary";
import type { WeeklyPlanWeekChoice } from "./weeklyPlanWeek";

// The session's words (mission 96): the main page's week switch and card, the
// step, Finish, the plan list and History. Every screen reads them from here;
// the topic pages' words are in weeklyPlanVocabulary.ts. Functions where a
// number or a name goes in. No pronouns anywhere: a name stands in, so the
// words fit any person. Pure: no db, no React.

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
  historyTitle: "History",
  notFinishedPrefix: "Not finished. ",
  historyEmptyTitle: "No past weeks yet.",
  historyEmptyHint: "Weeks show here once you've planned one.",
  nothingWritten: "Nothing was written this week.",
  addEventButton: "Event",
  addTaskButton: "Task",
  addEventLabel: "Add an event",
  addTaskLabel: "Add a task",
  scheduleSheetTitle: "Add to this week",
  scheduleCancel: "Cancel",
  scheduleEventTab: "Event",
  scheduleTaskTab: "Task",
  scheduledHeading: "Scheduled this week",
  taskDone: "Done",
  quickAddHeading: "Quick add",
  scheduleSaving: "Saving…",
  scheduleClose: "Close",
  scheduleRecordFailed: "Check your connection.",
} as const;

/** The one area whose short name is not `lifeAreaInfo().short`: financial shows "Work" (its headings elsewhere stay "Work & Money"). */
const SHORT_LABEL_OVERRIDES: Partial<Record<LifeArea, string>> = { financial: "Work" };

/** "Spiritual", "Work" ... for an area section. */
export function weeklyPlanAreaShortLabel(area: LifeArea): string {
  return SHORT_LABEL_OVERRIDES[area] ?? lifeAreaInfo(area).short;
}

/**
 * Each topic's name for a list: the title, or "{title} ({area})" when another
 * of the given topics has the same title (trimmed, any case). Keyed by id.
 */
export function weeklyPlanTopicNames(topics: readonly { id: string; title: string; area: LifeArea }[]): Record<string, string> {
  const seen = new Map<string, number>();
  for (const topic of topics) {
    const key = topic.title.trim().toLowerCase();
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  const names: Record<string, string> = {};
  for (const topic of topics) {
    const repeats = (seen.get(topic.title.trim().toLowerCase()) ?? 0) > 1;
    names[topic.id] = repeats ? `${topic.title} (${weeklyPlanAreaShortLabel(topic.area)})` : topic.title;
  }
  return names;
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
export function weeklyPlanFinishedHeading(choice: WeeklyPlanWeekChoice): string {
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

/** The buttons whose tap saves the notes (null: a save from leaving a box or the screen). */
export type WeeklyPlanSaveButton = "next" | "back" | "finish";

/** A failed save of the notes: names the button tapped, or says "try again" for a save from leaving a box. */
export function weeklyPlanNoteSaveError(button: WeeklyPlanSaveButton | null): string {
  const words = { next: WEEKLY_PLAN_SESSION_WORDS.nextButton, back: WEEKLY_PLAN_SESSION_WORDS.backButton, finish: WEEKLY_PLAN_SESSION_WORDS.finishButton };
  const end = button ? `tap ${words[button]} again.` : "try again.";
  return `Couldn't save your notes. Your words are still here. Check your connection and ${end}`;
}

/** Finish's summary: "You recommitted to 20 of 22 topics." */
export function weeklyPlanFinishSummary(done: number, total: number): string {
  return `You recommitted to ${done} of ${total} topics.`;
}

/** Finish's Open button name: "Open Prayers". */
export function weeklyPlanOpenLabel(title: string): string {
  return `${WEEKLY_PLAN_SESSION_WORDS.openButton} ${title}`;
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

/**
 * How an area's topics sit under sub-headings: in Work & Money the topics with
 * no group come first (no heading), then Work, then Money, empty runs dropped;
 * every other area is one run with no heading. Order inside a run is kept.
 */
export function weeklyPlanGroupRuns<T extends { group: string | null }>(area: LifeArea, topics: readonly T[]): { heading: WeeklyPlanTopicGroup | null; topics: T[] }[] {
  if (area !== "financial") return [{ heading: null, topics: [...topics] }];
  const [work, money] = WEEKLY_PLAN_TOPIC_GROUPS;
  const runs: { heading: WeeklyPlanTopicGroup | null; topics: T[] }[] = [
    { heading: null, topics: topics.filter((topic) => topic.group !== work && topic.group !== money) },
    { heading: work, topics: topics.filter((topic) => topic.group === work) },
    { heading: money, topics: topics.filter((topic) => topic.group === money) },
  ];
  return runs.filter((run) => run.topics.length > 0);
}

/** A scheduled task's when line: "Due Mon, Nov 30" (`dayLabel` is already formatted). */
export function taskDueLabel(dayLabel: string): string {
  return `Due ${dayLabel}`;
}

/** The line under a scheduled item someone else added on a Together topic. */
export function scheduledByLine(name: string): string {
  return `Added by ${name}`;
}

/** This week's plan: what is left after the first few scheduled items of a topic. */
export function scheduledMore(n: number): string {
  return `+ ${n} more`;
}

/** This week's plan: one scheduled line, "Call Mom · Due Mon, Nov 30". */
export function scheduledSummaryLine(title: string, when: string): string {
  return `${title} · ${when}`;
}

/** The sheet's error when Calendar saved the item but the step could not record it. */
export function scheduleRecordError(actionError: string): string {
  return `It's in Calendar, but it was not added to this step. ${actionError}`;
}

/** A scheduled row's screen-reader name: "Open Hangout with Sam". */
export function openScheduledLabel(title: string): string {
  return `Open ${title}`;
}

/** A quick pick in the schedule sheet: a title to start the form with, in the kind it makes. */
export type WeeklyPlanQuickPick = { key: string; label: string; kind: "event" | "task"; title: string };

export const WEEKLY_PLAN_QUICK_PICKS: readonly WeeklyPlanQuickPick[] = [
  { key: "text", label: "Text someone", kind: "task", title: "Text " },
  { key: "call", label: "Call someone", kind: "task", title: "Call " },
  { key: "hangout", label: "Hangout", kind: "event", title: "Hangout with " },
];

/** The quick picks for a topic's area: Fun and Relationships only. */
export function quickPicksFor(area: LifeArea): readonly WeeklyPlanQuickPick[] {
  return area === "fun" || area === "relationships" ? WEEKLY_PLAN_QUICK_PICKS : [];
}
