// The one Notes box (mission 103, C2a). Review and Plan used to be two boxes;
// now one box shows both, review first. Saving writes the whole text to
// `review` and clears `plan`, so the old rows need no migration. Pure.

/**
 * What the Notes box shows for a stored note: the review, then a blank line and
 * the plan when there is one. A blank half is left out, so there are no stray
 * blank lines. With no plan the review is returned as it was saved.
 */
export function mergeNotesText(review: string, plan: string): string {
  const planText = plan.trim();
  if (planText === "") return review;
  const reviewText = review.trim();
  return reviewText === "" ? planText : `${reviewText}\n\n${planText}`;
}
