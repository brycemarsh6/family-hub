import type { WeeklyPlanTopicInput } from "./weeklyPlanAccess";
import type { WeeklyPlanStep } from "./weeklyPlanSessionRead";
import { weeklyPlanAreaLabel } from "./weeklyPlanVocabulary";

// Pure helpers for the session's per-topic switches (mission 103, C1):
// the recommit count, the Finish open list, and how a step changes after the
// topic is edited from the step's pencil. No db, no React.

type RecommitStep = Pick<WeeklyPlanStep, "recommitted" | "showRecommit">;

/** "N of M recommitted": only topics with Recommit on count, in M and in N. */
export function recommitProgress(steps: readonly RecommitStep[]): { done: number; total: number } {
  const counted = steps.filter((step) => step.showRecommit);
  return { done: counted.filter((step) => step.recommitted).length, total: counted.length };
}

/** How many topics count toward "N of M recommitted" (Recommit on): the `topicCount` History saves, so session, overview and History agree. */
export function recommitTopicCount(topics: readonly { showRecommit: boolean }[]): number {
  return topics.filter((topic) => topic.showRecommit).length;
}

/**
 * Whether a pencil save must reload the session page: a change of sharing,
 * kind or the people on the topic changes which notes row, feedback boxes or
 * meal plan the step reads, and those come from the server with the page.
 * Title, area and the part switches update the step in place.
 */
export function topicEditNeedsReload(
  before: { sharing: string; kind: string; people: readonly { id: string }[] },
  value: Pick<WeeklyPlanTopicInput, "sharing" | "kind" | "personIds">,
): boolean {
  const same = before.people.length === value.personIds.length && before.people.every((person) => value.personIds.includes(person.id));
  return before.sharing !== value.sharing || before.kind !== value.kind || !same;
}

/** Whether the session may save a topic edit now: only when no notes box and no feedback is left unsaved, or a retry would land under the new sharing. */
export function mayEditTopicNow(unsaved: { notes: boolean; feedback: boolean }): boolean {
  return !unsaved.notes && !unsaved.feedback;
}

/** Whether a tick belongs in History's "N of M": its topic is known and has Recommit on (M counts only those). */
export function countsForHistory(topic: { showRecommit: boolean } | undefined): boolean {
  return topic?.showRecommit === true;
}

/** N never exceeds M when the week's M is known (a topic switched off later can leave older ticks behind). */
export function cappedTicks(ticks: number, topicCount: number | null): number {
  return topicCount === null ? ticks : Math.min(ticks, topicCount);
}

/** The steps Finish lists as not recommitted yet: Recommit on and not ticked. */
export function openRecommitSteps<T extends RecommitStep>(steps: readonly T[]): T[] {
  return steps.filter((step) => step.showRecommit && !step.recommitted);
}

/**
 * A step after its topic was saved from the pencil: the edited fields change,
 * everything else (notes, tick, last week) stays. `adults` names the people;
 * `others` is everyone on the topic but the viewer. A topic moved to another
 * area leaves its old group heading behind (the server does the same).
 */
export function applyTopicEditToStep(
  step: WeeklyPlanStep,
  value: WeeklyPlanTopicInput,
  adults: readonly { id: string; displayName: string }[],
  viewerId: string,
): WeeklyPlanStep {
  return {
    ...step,
    title: value.title.trim(),
    area: value.area,
    areaLabel: weeklyPlanAreaLabel(value.area),
    group: value.area === step.area ? step.group : null,
    kind: value.kind,
    sharing: value.sharing,
    reviewPlan: value.reviewPlan,
    showGoal: value.showGoal,
    showPlan: value.showPlan,
    showLastWeek: value.showLastWeek,
    showRecommit: value.showRecommit,
    others: adults.filter((adult) => adult.id !== viewerId && value.personIds.includes(adult.id)).map(({ id, displayName }) => ({ id, displayName })),
  };
}
