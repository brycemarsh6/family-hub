import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { WeeklyPlanOverview } from "@/components/WeeklyPlanOverview";
import { WeeklyPlanSetup } from "@/components/WeeklyPlanSetup";
import { WeeklyPlanWhoStep } from "@/components/WeeklyPlanWhoStep";
import { isOwnerCopy } from "@/lib/copyConfig";
import { requireVerifiedUser } from "@/lib/dal";
import { loadHouseholdAdults } from "@/lib/householdPeople";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";
import { loadWeeklyPlanTopics } from "@/lib/weeklyPlanRead";
import { WEEKLY_PLAN_WORDS } from "@/lib/weeklyPlanVocabulary";

export const dynamic = "force-dynamic";

export default async function WeeklyPlanningPage() {
  const user = await requireVerifiedUser();
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) redirect("/");

  const [data, adults] = await Promise.all([loadWeeklyPlanTopics(), loadHouseholdAdults()]);
  // Setup shows until any topic exists, archived included (the action refuses otherwise).
  const needsSetup = !data.hasAny;

  return (
    <div className="py-2" data-page-width="wide">
      <BackLink href="/plans" label="Plans & Goals" />
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">{WEEKLY_PLAN_WORDS.pageTitle}</h1>
      {needsSetup ? (
        <WeeklyPlanSetup />
      ) : (
        <>
          <WeeklyPlanWhoStep
            topics={data.areas.flatMap((entry) => entry.topics).map((topic) => ({ id: topic.id, title: topic.title, personIds: topic.people.map((person) => person.id) }))}
            adults={adults.map((adult) => ({ id: adult.id, displayName: adult.displayName }))}
          />
          <WeeklyPlanOverview data={data} />
        </>
      )}
    </div>
  );
}
