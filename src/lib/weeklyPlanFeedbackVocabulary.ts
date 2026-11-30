// The words on a Weekly Planning feedback step (mission 102): the two forms
// and the "wrote about you" card. No pronouns: a name goes in through a
// function. Pure, no imports, so the tests pin every line.

export const WEEKLY_PLAN_FEEDBACK_WORDS = {
  improveHint: "One thing, said kindly.",
  aboutYouWins: "5 things you did well",
  aboutYouImprove: "1 thing you can improve",
  notShownTitle: "Not shown yet",
  saveError: "Couldn't save your feedback. Check your connection and try again.",
} as const;

export function weeklyPlanFeedbackHeading(name: string): string {
  return `Feedback for ${name}`;
}

export function weeklyPlanFeedbackWinsLabel(name: string): string {
  return `5 things ${name} did well this week`;
}

export function weeklyPlanFeedbackImproveLabel(name: string): string {
  return `1 thing ${name} can improve this week`;
}

/** A past week's label, about what the viewer wrote (no "this week"). */
export function weeklyPlanFeedbackWinsLabelPast(name: string): string {
  return `5 things ${name} did well`;
}

export function weeklyPlanFeedbackImproveLabelPast(name: string): string {
  return `1 thing ${name} can improve`;
}

/** The screen-reader label of win box `n` (1 to 5). */
export function weeklyPlanFeedbackWinBoxLabel(name: string, n: number): string {
  return `Thing ${name} did well, ${n}`;
}

export function weeklyPlanFeedbackImproveBoxLabel(name: string): string {
  return `One thing ${name} can improve`;
}

/** The count under the boxes: "2 of 6 filled in", "All 6 filled in" at six. */
export function weeklyPlanFeedbackFilledLine(filled: number): string {
  return filled >= 6 ? "All 6 filled in" : `${filled} of 6 filled in`;
}

export function weeklyPlanFeedbackAboutYouHeading(name: string): string {
  return `${name} wrote about you`;
}

export function weeklyPlanFeedbackNotShownHint(name: string): string {
  return `It shows once you have both filled in all six boxes. ${name} sees yours at the same moment.`;
}

export function weeklyPlanFeedbackWaitingTitle(name: string): string {
  return `Waiting for ${name}`;
}

export function weeklyPlanFeedbackWaitingHint(name: string): string {
  return `It shows here as soon as ${name} fills in all six.`;
}
