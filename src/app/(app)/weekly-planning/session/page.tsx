import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { WeeklyPlanSession } from "@/components/WeeklyPlanSession";
import type { WeeklyPlanMealsStepData } from "@/components/WeeklyPlanSessionStep";
import { loadWeeklyPlanSession } from "@/lib/weeklyPlanSessionRead";
import { householdToday } from "@/lib/assistant/today";
import { isOwnerCopy } from "@/lib/copyConfig";
import { requireVerifiedUser } from "@/lib/dal";
import { formatWeekTitle } from "@/lib/householdDate";
import { loadHouseholdAdults } from "@/lib/householdPeople";
import { loadWeeklyPlanTopics, type WeeklyPlanTopicView } from "@/lib/weeklyPlanRead";
import { loadWeeklyPlanLinks, loadWeeklyPlanPickables } from "@/lib/weeklyPlanLinkRead";
import { loadSyncTargets } from "@/lib/linkedCalendarsRead";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";
import { loadWeeklyPlanStepFeedback } from "@/lib/weeklyPlanFeedbackRead";
import { loadWeeklyPlanScheduled } from "@/lib/weeklyPlanAddsRead";
import { scheduleSeed } from "@/lib/weeklyPlanSchedule";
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
  const topicIds = session.steps.map((step) => step.topicId);
  const startIndex = params.again === "1" ? 0 : topicIndex >= 0 ? topicIndex : session.resumeIndex;

  // The links and what the steps scheduled need the step ids, so they follow the session read (their queries run together here).
  // Every step brings the household roster (kids included, an event can be for a kid; the New event page's narrow select) and the sync targets: the schedule sheet's forms.
  const [links, scheduled, people, syncTargets, topicList, adults] = await Promise.all([
    loadWeeklyPlanLinks(user, topicIds, week, today),
    loadWeeklyPlanScheduled(user.userId, topicIds, week),
    db.user.findMany({ where: { deactivatedAt: null }, select: { id: true, displayName: true, avatarColor: true }, orderBy: { createdAt: "asc" } }),
    loadSyncTargets(user.userId),
    loadWeeklyPlanTopics(),
    loadHouseholdAdults(),
  ]);
  // The pencil's settings sheet edits the topic as the Topics list does: every person on it and every switch.
  const topicViews: Record<string, WeeklyPlanTopicView> = {};
  for (const topic of topicList.areas.flatMap((entry) => entry.topics)) topicViews[topic.id] = topic;
  const eventForm = {
    syncTargets,
    people: people.map((person) => ({ userId: person.id, displayName: person.displayName, avatarColor: person.avatarColor })),
    currentUserId: user.userId,
  };

  // A meals step also brings the week's meals; nothing extra loads otherwise.
  const mealsByTopic: Record<string, WeeklyPlanMealsStepData> = {};
  const mealsSteps = session.steps.filter((step) => step.kind === "meals");
  const loadedMeals = await Promise.all(mealsSteps.map((step) => loadWeeklyPlanMeals(user.userId, step.topicId, week)));
  mealsSteps.forEach((step, at) => {
    mealsByTopic[step.topicId] = { meals: loadedMeals[at], eventForm };
  });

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
        scheduled={scheduled}
        eventForm={eventForm}
        seed={scheduleSeed(week, today)}
        topicViews={topicViews}
        adults={adults.map((adult) => ({ id: adult.id, displayName: adult.displayName }))}
      />
    </div>
  );
}
