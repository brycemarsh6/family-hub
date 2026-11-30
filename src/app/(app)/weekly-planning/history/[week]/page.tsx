import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { WeeklyPlanHistoryFeedback } from "@/components/WeeklyPlanHistoryFeedback";
import { WeeklyPlanHistoryWeekTopics } from "@/components/WeeklyPlanHistoryWeekTopics";
import { householdToday } from "@/lib/assistant/today";
import { isOwnerCopy } from "@/lib/copyConfig";
import { requireVerifiedUser } from "@/lib/dal";
import { formatWeekTitle } from "@/lib/householdDate";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";
import { loadWeeklyPlanHistoryFeedback } from "@/lib/weeklyPlanFeedbackRead";
import { loadWeeklyPlanHistoryWeek } from "@/lib/weeklyPlanSessionRead";
import { WEEKLY_PLAN_SESSION_WORDS } from "@/lib/weeklyPlanSessionVocabulary";
import { parseHistoryWeek } from "@/lib/weeklyPlanWeek";

export const dynamic = "force-dynamic";

export default async function WeeklyPlanHistoryWeekPage({ params }: { params: Promise<{ week: string }> }) {
  const user = await requireVerifiedUser();
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) redirect("/");

  const today = householdToday(new Date())!;
  const week = parseHistoryWeek((await params).week, today);
  if (!week) notFound();
  const [view, feedback] = await Promise.all([loadWeeklyPlanHistoryWeek(user.userId, week), loadWeeklyPlanHistoryFeedback(user.userId, week)]);

  return (
    <div className="py-2" data-page-width="wide">
      <BackLink href="/weekly-planning/history" label={WEEKLY_PLAN_SESSION_WORDS.historyTitle} />
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">{formatWeekTitle(week, today.year)}</h1>
      {view.areas.length === 0 && feedback.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-4 text-base text-muted">{WEEKLY_PLAN_SESSION_WORDS.nothingWritten}</p>
      ) : (
        <div className="flex flex-col gap-4">
          {view.areas.length > 0 && <WeeklyPlanHistoryWeekTopics areas={view.areas} />}
          <WeeklyPlanHistoryFeedback entries={feedback} />
        </div>
      )}
    </div>
  );
}
