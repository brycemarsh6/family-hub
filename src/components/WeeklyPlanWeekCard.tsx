import Link from "next/link";
import { ProgressBar } from "./ProgressBar";
import type { WeeklyPlanWeekChoice } from "@/lib/weeklyPlanWeek";
import {
  WEEKLY_PLAN_SESSION_WORDS,
  weeklyPlanContinueLabel,
  weeklyPlanFinishedHeading,
  weeklyPlanPlannedLine,
  weeklyPlanRecommittedLine,
  weeklyPlanTopicsLine,
} from "@/lib/weeklyPlanSessionVocabulary";

const BUTTON = "flex min-h-12 items-center justify-center rounded-xl px-4 text-base font-medium transition-colors";
const PRIMARY = `${BUTTON} bg-accent text-accent-fg active:opacity-90`;
const SECONDARY = `${BUTTON} border border-line active:bg-surface-2`;

/**
 * The main page's card for the chosen week: Start (not started), a bar with
 * Continue (started), or the finished line with "Go through it again". All
 * words come in already built; the three states differ only in what shows.
 */
export function WeeklyPlanWeekCard({
  state,
  week,
  choice,
  done,
  total,
  recommitTotal,
  plannedDay,
  resumeTitle,
}: {
  state: "none" | "notStarted" | "started" | "finished";
  /** "2026-11-30": the only shape a week crosses in. */
  week: string;
  choice: WeeklyPlanWeekChoice;
  done: number;
  /** Every topic that is the person's (the not-started line). */
  total: number;
  /** Topics with Recommit on: the "M" of "N of M recommitted". */
  recommitTotal: number;
  /** "Sun, Nov 29" (finished only). */
  plannedDay: string | null;
  /** The step Continue goes to (started only). */
  resumeTitle: string | null;
}) {
  const session = `/weekly-planning/session?week=${week}`;
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="text-base font-semibold">{state === "finished" ? weeklyPlanFinishedHeading(choice) : WEEKLY_PLAN_SESSION_WORDS.cardTitle}</h2>
      {state === "none" && <p className="mt-1 text-sm text-muted">{WEEKLY_PLAN_SESSION_WORDS.noTopics}</p>}
      {state === "notStarted" && (
        <>
          <p className="mt-1 text-sm text-muted">{weeklyPlanTopicsLine(total)}</p>
          <Link href={session} className={`mt-3 ${PRIMARY}`}>
            {WEEKLY_PLAN_SESSION_WORDS.startButton}
          </Link>
        </>
      )}
      {state === "started" && (
        <>
          {recommitTotal > 0 && (
            <>
              <div className="mt-3">
                <ProgressBar fraction={done / recommitTotal} label={weeklyPlanRecommittedLine(done, recommitTotal)} />
              </div>
              <p className="mt-2 text-sm text-muted">{weeklyPlanRecommittedLine(done, recommitTotal)}</p>
            </>
          )}
          <Link href={session} className={`mt-3 ${PRIMARY}`}>
            {weeklyPlanContinueLabel(resumeTitle ?? "")}
          </Link>
        </>
      )}
      {state === "finished" && (
        <>
          <p className="mt-1 text-sm text-muted">{weeklyPlanPlannedLine(plannedDay ?? "", done, recommitTotal)}</p>
          <Link href={`${session}&again=1`} className={`mt-3 ${SECONDARY}`}>
            {WEEKLY_PLAN_SESSION_WORDS.goAgainButton}
          </Link>
        </>
      )}
    </section>
  );
}

/** "History" and "Edit topics", side by side under the card. */
export function WeeklyPlanWeekButtons({ historyLabel, editLabel }: { historyLabel: string; editLabel: string }) {
  return (
    <div className="mt-3 flex gap-2">
      <Link href="/weekly-planning/history" className={`${SECONDARY} flex-1`}>
        {historyLabel}
      </Link>
      <Link href="/weekly-planning/topics" className={`${SECONDARY} flex-1`}>
        {editLabel}
      </Link>
    </div>
  );
}
