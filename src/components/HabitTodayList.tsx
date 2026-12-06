"use client";

import { useOptimistic, useState, type ReactNode } from "react";
import Link from "next/link";
import { Clock, Flame, Plane } from "lucide-react";
import { ChoreShoutOutCard } from "./ChoreShoutOutCard";
import { EmptyState } from "./EmptyState";
import { HabitConfetti } from "./HabitConfetti";
import { TIME_ICONS } from "./HabitFilterChips";
import { HabitLookItem } from "./HabitLookItem";
import { HabitRow } from "./HabitRow";
import { habitSkipActions } from "./habitSkipActions";
import { HoursLogSheet } from "./HoursLogSheet";
import { habitRowTaps } from "./HabitsTile";
import { NudgeCards } from "./NudgeCard";
import { PlanDayCard } from "./PlanDayCard";
import { StarBank } from "./StarBank";
import { SwipeActions } from "./SwipeActions";
import { useStarFlight } from "./StarFlightLayer";
import { applyHabitChange, type HabitChange } from "@/lib/habitChanges";
import type { TodayNudge, TodayPrompt } from "@/lib/habitsRead";
import type { HabitRowView } from "@/lib/habitsToday";
import { doneCountLabel } from "@/lib/habitsFamily";
import { groupRowsByTime } from "@/lib/habitsFamilyColumns";
import { allRequiredDoneToday } from "@/lib/habitsToday";
import { HABITS_DAY_GRID_BIG_CLASSES, HABITS_DAY_GRID_CLASSES, HABITS_DAY_GRID_TILES_CLASSES, HABIT_BIG_LIST_CLASSES, HABIT_TILES_TODAY_CLASSES } from "@/lib/gridClasses";
import type { HabitLook } from "@/lib/habits/habitLook";
import { formatShortCalendarDate, parseDateParam } from "@/lib/householdDate";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import { isExcused } from "@/lib/habits/weekOverrides";
import type { LateStars } from "@/lib/rewardVocabulary";
import { shownBanks, starDiff } from "@/lib/rewards/starDiff";
import {
  ANYTIME_LABEL,
  CHORE_STREAK_SR,
  NOTHING_HERE_TODAY,
  PAST_DAY_NOTHING_DUE_HINT,
  PAST_DAY_NOTHING_DUE_TITLE,
  TIME_OF_DAY_LABELS,
  VACATION_TODAY_LABEL,
  nothingInColumnLabel,
  streakLabel,
  vacationThroughLabel,
} from "@/lib/habitVocabulary";

/** Finished means checked or excused (skipped, on vacation, skipped this week): those sink to the bottom when the page loads. */
function isFinished(row: HabitRowView) {
  return row.doneToday || isExcused(row);
}

export function HabitTodayList({
  rows,
  canManage,
  nudges,
  confetti,
  showStreaks,
  todayKey,
  choreStreak,
  shoutOut,
  vacationThrough,
  prompts = [],
  keep,
  readOnly = false,
  viewerId,
  bank,
  lateStars,
  look,
  bar,
}: {
  rows: HabitRowView[];
  /** False on a shared device: it can tick things off but not add or edit. */
  canManage: boolean;
  /** The viewer's unseen nudges (decision 96). */
  nudges: TodayNudge[];
  /** The server's answer to "is everything required done?" on load (decision 76). */
  confetti: boolean;
  /** The viewer's "Show streaks" switch; true on the shared tablet (decision 98). */
  showStreaks: boolean;
  /** Today as "YYYY-MM-DD": the key for the once-a-day confetti marker. */
  todayKey: string;
  /** The viewer's chore streak, shown after the "Chores" title from 2 days (decision 120). */
  choreStreak: number;
  /** Sunday after a clean chore week (decision 122). */
  shoutOut: boolean;
  /** The last day of the vacation covering today, "YYYY-MM-DD", else null (decision 115). */
  vacationThrough: string | null;
  /** The "Pick a day" cards for habits asking for a day today (decision 39), at the top. */
  prompts?: TodayPrompt[];
  /** The Filter sheet's test (time of day, Together only): whether a row shows. */
  keep: (row: HabitRowView) => boolean;
  /** A past day: markers instead of buttons, no swipe, no hours log, no confetti (mission 53). */
  readOnly?: boolean;
  /** The signed-in person, whose bank the count line shows. */
  viewerId: string;
  /** The viewer's star bank as the server has it; the count line adds what the taps since have paid. */
  bank: number;
  /** The Late checks setting, so a tap on a carried row moves the bank by what the server will pay. */
  lateStars: LateStars;
  /** The signed-in person's Habits look (mission 119): List, Big list or Tiles, and the picture size. */
  look: HabitLook;
  /** Draws the page's bar with this list's subtitle, so its count follows the live rows. */
  bar: (subtitle: ReactNode) => ReactNode;
}) {
  // A copy of the rows that is updated the instant a button is tapped, then
  // replaced by the server's real answer (the same idea as ThisWeekList).
  const [live, applyOptimistic] = useOptimistic<HabitRowView[], HabitChange>(rows, applyHabitChange);
  const { run, error, setError, pending } = useOptimisticRun(applyOptimistic);
  const fly = useStarFlight();
  // The hours row whose log sheet is open, by id, so the sheet reads the row's live week.
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const logging = live.find((row) => row.id === loggingId && row.hours);
  // Done rows move to the bottom once, when the page loads. A tap must not
  // make a row jump away from under the finger, so the order is fixed here
  // and later rows (none expected) simply go last.
  const [order] = useState(() => [...rows].sort((a, b) => Number(isFinished(a)) - Number(isFinished(b))).map((row) => row.id));
  const rank = (row: HabitRowView) => {
    const at = order.indexOf(row.id);
    return at === -1 ? order.length : at;
  };
  const ordered = [...live].sort((a, b) => rank(a) - rank(b));

  const shown = ordered.filter(keep);
  const columns = groupRowsByTime(ordered, keep);
  // Which columns had rows before the Filter: an emptied one says "Nothing here today." (decision 262).
  const hadRows = new Set(groupRowsByTime(ordered).filter((group) => group.items.length > 0).map((group) => group.key));

  const throughDay = vacationThrough ? parseDateParam(vacationThrough) : null;
  // How many cards the top strip holds, so two or more can sit side by side.
  const stripCards = Number(nudges.length > 0) + Number(throughDay !== null) + Number(shoutOut) + Number(prompts.length > 0);
  // "2 of 7 done · 5 days" with the chore streak's flame from 2 days (decisions 120, 259); none on a past day (the cached streak is as of a later day). "Mine" is not on this line (Bryce, 2026-11-24); the star bank sits at its right end.
  const streak = showStreaks && !readOnly ? streakLabel(choreStreak, "days") : null;
  const shownBank = shownBanks({ [viewerId]: bank }, starDiff(rows, live, lateStars))[viewerId];
  const subtitle = (
    <>
      {live.length > 0 && doneCountLabel(live)}
      {streak && (
        <>
          {live.length > 0 && " · "}
          <span className="inline-flex items-center gap-0.5 font-semibold text-streak">
            <Flame aria-hidden="true" size={14} />
            <span className="sr-only">{CHORE_STREAK_SR}</span>
            {streak}
          </span>
        </>
      )}
      <StarBank userId={viewerId} stars={shownBank} className="ml-auto pl-3 md:ml-3 md:pl-0" />
    </>
  );

  return (
    <div>
      {bar(subtitle)}
      {/* The flag is the server's on load; after a tap it is worked out again from the tapped rows, by the same rule. */}
      {!readOnly && <HabitConfetti fire={confetti || allRequiredDoneToday(live)} today={todayKey} personId={viewerId} />}
      {/* The top strip: its cards sit two across from 45rem of its own width (decision 224's pattern). */}
      {stripCards > 0 && (
        <div className="@container">
          <div className={`grid grid-cols-1 items-start gap-x-3 ${stripCards >= 2 ? "@min-[45rem]:grid-cols-2" : ""}`}>
            <NudgeCards nudges={nudges} />
            {throughDay && (
              <div className="mb-3 flex items-center gap-2.5 rounded-2xl border border-line bg-surface py-2 pl-3 pr-1">
                <Plane aria-hidden="true" size={20} className="shrink-0 text-muted" />
                <p className="min-w-0 flex-1 text-sm font-semibold">
                  {vacationThrough === todayKey ? VACATION_TODAY_LABEL : vacationThroughLabel(formatShortCalendarDate(throughDay))}
                </p>
                <Link href="/settings" className="flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold text-accent">
                  Change
                </Link>
              </div>
            )}
            {shoutOut && <ChoreShoutOutCard />}
            <PlanDayCard prompts={prompts} />
          </div>
        </div>
      )}
      {error && !logging && (
        <p role="alert" className="mb-3 text-sm text-warn">
          {error}
        </p>
      )}

      {live.length === 0 ? (
        <div>
          <EmptyState
            emoji="🌱"
            title={readOnly ? PAST_DAY_NOTHING_DUE_TITLE : "Nothing to do today"}
            hint={readOnly ? PAST_DAY_NOTHING_DUE_HINT : canManage ? "Add a habit or a chore to see it here" : "Nothing is due right now"}
          />
          {canManage && !readOnly && (
            <Link
              href="/habits/new"
              className="mt-3 flex min-h-12 items-center justify-center rounded-full bg-accent px-5 text-base font-semibold text-accent-fg"
            >
              Add a habit or chore
            </Link>
          )}
        </div>
      ) : (
        <div className="@container">
          {/* Tiles stack at every width and hide empty sections, so its line shows at every width too (mission 124). */}
          {shown.length === 0 && <p className={`text-sm text-muted ${look.layout === "tiles" ? "" : "@min-[40rem]:hidden"}`}>{NOTHING_HERE_TODAY}</p>}
          <div className={look.layout === "list" ? HABITS_DAY_GRID_CLASSES : look.layout === "tiles" ? HABITS_DAY_GRID_TILES_CLASSES : HABITS_DAY_GRID_BIG_CLASSES}>
            {columns.map((column) => {
              const empty = column.items.length === 0;
              const Icon = column.key === "anytime" ? Clock : TIME_ICONS[column.key];
              return (
                // A phone drops empty columns; from 40rem all four stay so the day reads as a whole. Tiles drops them at every width (mission 124).
                <section key={column.key} data-time-column={column.key} className={`rounded-2xl bg-surface-2 p-3 ${empty ? (look.layout === "tiles" ? "hidden" : "hidden @min-[40rem]:block") : ""}`}>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-muted-strong">
                      <Icon aria-hidden="true" size={22} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold">{column.key === "anytime" ? ANYTIME_LABEL : TIME_OF_DAY_LABELS[column.key]}</h2>
                      {!empty && <p className="text-sm text-muted">{doneCountLabel(column.items.map((item) => item.row))}</p>}
                    </div>
                  </div>
                  {empty ? (
                    <p className="text-sm text-muted">{hadRows.has(column.key) ? NOTHING_HERE_TODAY : nothingInColumnLabel(column.key)}</p>
                  ) : (
                    <ul className={look.layout === "tiles" ? HABIT_TILES_TODAY_CLASSES : look.layout === "bigList" ? HABIT_BIG_LIST_CLASSES : "flex flex-col gap-2"}>
                      {column.items.map(({ row, tag }) => {
                        const taps = habitRowTaps(row, run, (hoursRow) => {
                          setError(null);
                          setLoggingId(hoursRow.id);
                        }, { fly, lateStars });
                        if (look.layout === "list") {
                          return (
                            <li key={row.id}>
                              <HabitRow row={row} showStreaks={showStreaks} readOnly={readOnly} layout="list" tag={tag} pictureSize={look.pictureSize} lateStars={lateStars} {...taps} />
                            </li>
                          );
                        }
                        const item = (
                          <HabitLookItem row={row} layout={look.layout} pictureSize={look.pictureSize} showStreaks={showStreaks} lateStars={lateStars} canTap={!readOnly} onTap={taps.onToggle} />
                        );
                        // Big list keeps the skip swipe; tiles have none (point 6).
                        const actions = look.layout === "bigList" ? habitSkipActions(row, { readOnly, onSkip: taps.onSkip, onUnskip: taps.onUnskip }) : [];
                        return <li key={row.id}>{actions.length > 0 ? <SwipeActions actions={actions} radiusClass="rounded-3xl">{item}</SwipeActions> : item}</li>;
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {live.length > 0 && !readOnly && look.layout !== "tiles" && <p className="mt-4 text-center text-sm text-muted">Swipe a row left to skip it for today.</p>}

      {logging?.hours && (
        <HoursLogSheet
          habitId={logging.id}
          title={logging.title}
          hours={logging.hours}
          forUserId={logging.viewerId}
          run={run}
          pending={pending}
          error={error}
          onEdit={() => setError(null)}
          onClose={() => setLoggingId(null)}
        />
      )}
    </div>
  );
}
