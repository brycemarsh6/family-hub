import { redirect } from "next/navigation";
import { WeeklyPlanSession } from "@/components/WeeklyPlanSession";
import { loadWeeklyPlanSession } from "@/lib/weeklyPlanSessionRead";
import { householdToday } from "@/lib/assistant/today";
import { isOwnerCopy } from "@/lib/copyConfig";
import { requireVerifiedUser } from "@/lib/dal";
import { formatWeekTitle } from "@/lib/householdDate";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";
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
  const session = await loadWeeklyPlanSession(user.userId, week);
  if (session.steps.length === 0) redirect(`/weekly-planning?week=${weekKey(week)}`);

  const topicIndex = typeof params.topic === "string" ? session.steps.findIndex((step) => step.topicId === params.topic) : -1;
  const startIndex = params.again === "1" ? 0 : topicIndex >= 0 ? topicIndex : session.resumeIndex;

  return (
    <div className="py-2" data-page-width="wide">
      <WeeklyPlanSession steps={session.steps} weekKey={session.weekKey} weekTitle={formatWeekTitle(week, today.year)} startIndex={startIndex} />
    </div>
  );
}
