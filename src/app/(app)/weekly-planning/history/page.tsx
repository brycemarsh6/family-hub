import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { householdToday } from "@/lib/assistant/today";
import { isOwnerCopy } from "@/lib/copyConfig";
import { requireVerifiedUser } from "@/lib/dal";
import { formatWeekTitle, parseDateParam } from "@/lib/householdDate";
import { canUseWeeklyPlanning } from "@/lib/weeklyPlanAccess";
import { loadWeeklyPlanHistory } from "@/lib/weeklyPlanSessionRead";
import { WEEKLY_PLAN_SESSION_WORDS, weeklyPlanHistoryLine } from "@/lib/weeklyPlanSessionVocabulary";
import { WEEKLY_PLAN_WORDS } from "@/lib/weeklyPlanVocabulary";

export const dynamic = "force-dynamic";

export default async function WeeklyPlanHistoryPage() {
  const user = await requireVerifiedUser();
  if (!canUseWeeklyPlanning(user, isOwnerCopy())) redirect("/");

  const today = householdToday(new Date())!;
  const weeks = await loadWeeklyPlanHistory(user.userId, today);

  return (
    <div className="py-2" data-page-width="wide">
      <BackLink href="/weekly-planning" label={WEEKLY_PLAN_WORDS.pageTitle} />
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">{WEEKLY_PLAN_SESSION_WORDS.historyTitle}</h1>
      {weeks.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-base font-semibold">{WEEKLY_PLAN_SESSION_WORDS.historyEmptyTitle}</p>
          <p className="mt-1 text-sm text-muted">{WEEKLY_PLAN_SESSION_WORDS.historyEmptyHint}</p>
        </div>
      ) : (
        <ul className="rounded-2xl border border-line bg-surface px-4">
          {weeks.map((week) => (
            <li key={week.weekKey} className="border-b border-line last:border-b-0">
              <Link href={`/weekly-planning/history/${week.weekKey}`} className="flex min-h-12 items-center gap-2 py-2 transition-colors active:bg-surface-2">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-base">{formatWeekTitle(parseDateParam(week.weekKey)!, today.year)}</span>
                  <span className="text-sm text-muted">{weeklyPlanHistoryLine(week.recommittedCount, week.topicCount, week.finished)}</span>
                </span>
                <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
