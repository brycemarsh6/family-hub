import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { WeeklyPlanTopics } from "@/components/WeeklyPlanTopics";
import { isOwnerCopy } from "@/lib/copyConfig";
import { requireVerifiedUser } from "@/lib/dal";
import { loadHouseholdAdults } from "@/lib/householdPeople";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";
import { loadWeeklyPlanTopics } from "@/lib/weeklyPlanRead";
import { WEEKLY_PLAN_WORDS } from "@/lib/weeklyPlanVocabulary";

export const dynamic = "force-dynamic";

export default async function WeeklyPlanningTopicsPage() {
  const user = await requireVerifiedUser();
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) redirect("/");

  const [data, adults] = await Promise.all([loadWeeklyPlanTopics(), loadHouseholdAdults()]);

  return (
    <div className="py-2" data-page-width="wide">
      <BackLink href="/weekly-planning" label={WEEKLY_PLAN_WORDS.pageTitle} />
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">{WEEKLY_PLAN_WORDS.topicsTitle}</h1>
      <WeeklyPlanTopics data={data} adults={adults.map((adult) => ({ id: adult.id, displayName: adult.displayName }))} viewerId={user.userId} />
    </div>
  );
}
