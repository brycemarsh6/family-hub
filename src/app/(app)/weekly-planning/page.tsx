import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { PageTabs } from "@/components/PageTabs";
import { WeeklyPlanOverview } from "@/components/WeeklyPlanOverview";
import { WeeklyPlanSetup } from "@/components/WeeklyPlanSetup";
import { WeeklyPlanWeekButtons, WeeklyPlanWeekCard } from "@/components/WeeklyPlanWeekCard";
import { WeeklyPlanWeekPlan } from "@/components/WeeklyPlanWeekPlan";
import { WeeklyPlanWhoStep } from "@/components/WeeklyPlanWhoStep";
import { householdToday } from "@/lib/assistant/today";
import { isOwnerCopy } from "@/lib/copyConfig";
import { requireVerifiedUser } from "@/lib/dal";
import { calendarDaysBetween, formatWeekdayShortDate, formatWeekTitle, parseDateParam } from "@/lib/householdDate";
import { loadHouseholdAdults } from "@/lib/householdPeople";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";
import { loadWeeklyPlanScheduled } from "@/lib/weeklyPlanAddsRead";
import { loadWeeklyPlanLinks } from "@/lib/weeklyPlanLinkRead";
import { loadWeeklyPlanTopics } from "@/lib/weeklyPlanRead";
import { mergeNotesText } from "@/lib/weeklyPlanNotesText";
import { loadWeeklyPlanSession } from "@/lib/weeklyPlanSessionRead";
import { liveProgressLines } from "@/lib/weeklyPlanLinkResults";
import { WEEKLY_PLAN_SESSION_WORDS, weeklyPlanTopicNames } from "@/lib/weeklyPlanSessionVocabulary";
import { WEEKLY_PLAN_WORDS } from "@/lib/weeklyPlanVocabulary";
import { choiceForWeek, defaultWeekChoice, mondayOf, parseSessionWeek, weekForChoice, weekKey, type WeeklyPlanWeekChoice } from "@/lib/weeklyPlanWeek";

export const dynamic = "force-dynamic";

export default async function WeeklyPlanningPage({ searchParams }: { searchParams: Promise<{ week?: string | string[] }> }) {
  const user = await requireVerifiedUser();
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) redirect("/");

  const today = householdToday(new Date())!;
  const week = parseSessionWeek((await searchParams).week, today) ?? weekForChoice(today, defaultWeekChoice(today));
  const choice = choiceForWeek(today, week) ?? "this";

  const [data, adults] = await Promise.all([loadWeeklyPlanTopics(), loadHouseholdAdults()]);
  // Setup shows until any topic exists, archived included (the action refuses otherwise).
  const needsSetup = !data.hasAny;
  const session = needsSetup ? null : await loadWeeklyPlanSession(user.userId, week);

  const total = session?.steps.length ?? 0;
  const started = session?.started ?? false;
  const topicNames = weeklyPlanTopicNames((session?.steps ?? []).map((step) => ({ id: step.topicId, title: step.title, area: step.area })));
  // Live progress lines under each plan, only once the week has started and only on the week the live Habits week belongs to (the overview needs none; another week would show the wrong numbers).
  const showProgress = started && session !== null && calendarDaysBetween(week, mondayOf(today)) === 0;
  const topicIds = session?.steps.map((step) => step.topicId) ?? [];
  const [links, scheduled] = await Promise.all([
    showProgress ? loadWeeklyPlanLinks(user, topicIds, week, today) : Promise.resolve<Awaited<ReturnType<typeof loadWeeklyPlanLinks>>>({}),
    started ? loadWeeklyPlanScheduled(user.userId, topicIds, week) : Promise.resolve<Awaited<ReturnType<typeof loadWeeklyPlanScheduled>>>({}),
  ]);
  const resumeStep = session?.steps[session.resumeIndex];
  const finishedDay = session?.finishedDay ? parseDateParam(session.finishedDay) : null;
  const state = total === 0 ? "none" : finishedDay ? "finished" : started ? "started" : "notStarted";
  const keyOfWeek = weekKey(week);
  const tab = (key: WeeklyPlanWeekChoice, label: string) => ({ key, label, href: `/weekly-planning?week=${weekKey(weekForChoice(today, key))}` });

  return (
    <div className="py-2" data-page-width="wide">
      <BackLink href="/plans" label="Plans & Goals" />
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">{WEEKLY_PLAN_WORDS.pageTitle}</h1>
      {needsSetup || session === null ? (
        <WeeklyPlanSetup />
      ) : (
        <>
          <WeeklyPlanWhoStep
            topics={data.areas.flatMap((entry) => entry.topics).map((topic) => ({ id: topic.id, title: topic.title, personIds: topic.people.map((person) => person.id) }))}
            adults={adults.map((adult) => ({ id: adult.id, displayName: adult.displayName }))}
          />
          <div className="max-w-2xl">
            <PageTabs
              label={WEEKLY_PLAN_WORDS.pageTitle}
              value={choice}
              tabs={[tab("this", WEEKLY_PLAN_SESSION_WORDS.thisWeek), tab("next", WEEKLY_PLAN_SESSION_WORDS.nextWeek)]}
            />
            <p className="-mt-2 mb-3 text-center text-sm text-muted">{formatWeekTitle(week, today.year)}</p>
            <WeeklyPlanWeekCard
              state={state}
              week={keyOfWeek}
              choice={choice}
              done={session.recommittedCount}
              total={total}
              recommitTotal={session.recommitTotal}
              plannedDay={finishedDay ? formatWeekdayShortDate(finishedDay) : null}
              resumeTitle={resumeStep ? topicNames[resumeStep.topicId] : null}
            />
            <WeeklyPlanWeekButtons historyLabel={WEEKLY_PLAN_SESSION_WORDS.historyButton} editLabel={WEEKLY_PLAN_WORDS.editTopicsLink} />
          </div>
          {started ? (
            <WeeklyPlanWeekPlan
              week={keyOfWeek}
              topics={session.steps.map((step) => ({
                topicId: step.topicId,
                title: step.title,
                group: step.group,
                notes: mergeNotesText(step.note.review, step.note.plan),
                recommitted: step.recommitted,
                reviewPlan: step.reviewPlan,
                area: step.area,
                areaLabel: step.areaLabel,
                progress: liveProgressLines(links[step.topicId]),
                scheduled: scheduled[step.topicId] ?? [],
              }))}
            />
          ) : (
            <div className="mt-4">
              <WeeklyPlanOverview data={data} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
