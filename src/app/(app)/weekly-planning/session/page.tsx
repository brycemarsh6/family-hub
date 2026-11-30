import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { WeeklyPlanSession } from "@/components/WeeklyPlanSession";
import type { WeeklyPlanMealsStepData } from "@/components/WeeklyPlanSessionStep";
import { loadWeeklyPlanSession } from "@/lib/weeklyPlanSessionRead";
import { householdToday } from "@/lib/assistant/today";
import { isOwnerCopy } from "@/lib/copyConfig";
import { requireVerifiedUser } from "@/lib/dal";
import { formatWeekTitle } from "@/lib/householdDate";
import { loadWeeklyPlanLinks, loadWeeklyPlanPickables } from "@/lib/weeklyPlanLinkRead";
import { loadSyncTargets } from "@/lib/linkedCalendarsRead";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";
import { loadWeeklyPlanStepFeedback } from "@/lib/weeklyPlanFeedbackRead";
import { loadWeeklyPlanMeals } from "@/lib/weeklyPlanMealsRead";
import { defaultWeekChoice, parseSessionWeek, weekForChoice, weekKey } from "@/lib/weeklyPlanWeek";

export const dynamic = "force-dynamic";

/** `?week=` is this week or next (anything else falls back to the default); `?topic=` opens that step; `?again=1` opens step 1. */
export default async function WeeklyPlanSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[]; topic?: string | string[]; again?: string | string[] }>;
}) {
  const user = await requireVerifiedUser();
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) redirect("/");

  const params = await searchParams;
  const today = householdToday(new Date())!;
  const week = parseSessionWeek(params.week, today) ?? weekForChoice(today, defaultWeekChoice(today));
  const [session, pickables] = await Promise.all([loadWeeklyPlanSession(user.userId, week), loadWeeklyPlanPickables(user, today)]);
  if (session.steps.length === 0) redirect(`/weekly-planning?week=${weekKey(week)}`);

  const topicIndex = typeof params.topic === "string" ? session.steps.findIndex((step) => step.topicId === params.topic) : -1;
  // The links need the step ids, so they follow the session read (their queries run together inside).
  const links = await loadWeeklyPlanLinks(user, session.steps.map((step) => step.topicId), week, today);
  const startIndex = params.again === "1" ? 0 : topicIndex >= 0 ? topicIndex : session.resumeIndex;

  // A meals step brings the week's meals, the household roster and the sync targets (the prep's event form); nothing extra loads otherwise.
  const mealsByTopic: Record<string, WeeklyPlanMealsStepData> = {};
  const mealsSteps = session.steps.filter((step) => step.kind === "meals");
  if (mealsSteps.length > 0) {
    // The full roster, kids included (an event can be for a kid), same narrow select as the New event page.
    const [people, syncTargets, loaded] = await Promise.all([
      db.user.findMany({ where: { deactivatedAt: null }, select: { id: true, displayName: true, avatarColor: true }, orderBy: { createdAt: "asc" } }),
      loadSyncTargets(user.userId),
      Promise.all(mealsSteps.map((step) => loadWeeklyPlanMeals(user.userId, step.topicId, week))),
    ]);
    const eventForm = {
      syncTargets,
      people: people.map((person) => ({ userId: person.id, displayName: person.displayName, avatarColor: person.avatarColor })),
      currentUserId: user.userId,
    };
    mealsSteps.forEach((step, at) => {
      mealsByTopic[step.topicId] = { meals: loaded[at], eventForm };
    });
  }

  // Feedback loads only when a step is feedback; the reader hands back the spouse's words only inside a revealed view.
  const feedbackByTopic = session.steps.some((step) => step.kind === "feedback") ? await loadWeeklyPlanStepFeedback(user.userId, session.steps, week) : {};

  return (
    <div className="py-2" data-page-width="wide">
      <WeeklyPlanSession
        steps={session.steps}
        weekKey={session.weekKey}
        weekTitle={formatWeekTitle(week, today.year)}
        startIndex={startIndex}
        mealsByTopic={mealsByTopic}
        feedbackByTopic={feedbackByTopic}
        links={links}
        pickables={pickables}
      />
    </div>
  );
}
